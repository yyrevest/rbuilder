import { Request, Response, NextFunction } from 'express';
import Template from '../models/Template';
import { createError } from '../middleware/error';
import logger from '../utils/logger';
import { CreateTemplateInput, UpdateTemplateInput, QueryParams } from '../validators/templates.schema';

export const saveTemplate = async (
  req: Request<{}, {}, CreateTemplateInput>,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const templateData = req.body;

    // Check if template with same name or ID already exists
    const existingTemplate = await Template.findOne({
      $or: [
        { template_name: templateData.template_name },
        { template_id: templateData.template_id }
      ]
    });

    if (existingTemplate) {
      const field = existingTemplate.template_name === templateData.template_name ? 'name' : 'ID';
      throw createError(
        `Template with ${field} '${existingTemplate.template_name === templateData.template_name ? templateData.template_name : templateData.template_id}' already exists`,
        409
      );
    }

    const template = new Template(templateData);
    const savedTemplate = await template.save();

    logger.info('Template created successfully', { id: savedTemplate._id, template_name: savedTemplate.template_name });

    res.status(201).json({
      success: true,
      data: savedTemplate,
    });
  } catch (error) {
    next(error);
  }
};

export const getAllTemplates = async (
  req: Request<{}, {}, {}, QueryParams>,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { template_name, template_id, search, limit, offset, sort } = req.query;

    logger.info('Processing getAllTemplates request:', {
      template_name, template_id, search, limit, offset, sort,
      queryKeys: Object.keys(req.query)
    });

    // Build query
    const query: any = {};

    if (template_name) {
      query.template_name = { $regex: template_name, $options: 'i' };
    }

    if (template_id) {
      query.template_id = { $regex: template_id, $options: 'i' };
    }

    if (search) {
      query.$or = [
        { template_name: { $regex: search, $options: 'i' } },
        { template_id: { $regex: search, $options: 'i' } },
      ];
    }

    // Build sort object with fallback
    let sortObj: any = {};
    const sortValue = sort || '-updatedAt';

    if (sortValue.startsWith('-')) {
      sortObj[sortValue.slice(1)] = -1;
    } else {
      sortObj[sortValue] = 1;
    }
    
    // Convert string parameters to numbers with validation and fallbacks
    const limitNum = parseInt(limit || '20', 10);
    const offsetNum = parseInt(offset || '0', 10);
    
    // Validate limit and offset
    if (isNaN(limitNum) || limitNum < 1 || limitNum > 100) {
      throw createError('Invalid limit parameter. Must be between 1 and 100.', 400);
    }
    
    if (isNaN(offsetNum) || offsetNum < 0) {
      throw createError('Invalid offset parameter. Must be 0 or greater.', 400);
    }
    
    logger.info('Executing database query:', { 
      query, 
      sortObj, 
      limitNum, 
      offsetNum 
    });
    
    // Execute query with pagination - include data field
    const [templates, total] = await Promise.all([
      Template.find(query)
        .sort(sortObj)
        .limit(limitNum)
        .skip(offsetNum)
        .lean(),
      Template.countDocuments(query),
    ]);
    
    logger.info('Templates retrieved successfully', { count: templates.length, total });
    
    res.json({
      success: true,
      data: {
        items: templates,
        total,
        limit: limitNum,
        offset: offsetNum,
      },
    });
  } catch (error) {
    logger.error('Error in getAllTemplates:', error);
    next(error);
  }
};

export const getTemplateById = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    
    // Validate MongoDB ObjectId
    if (!id.match(/^[0-9a-fA-F]{24}$/)) {
      throw createError('Invalid template ID format', 400);
    }
    
    const template = await Template.findById(id).lean();
    
    if (!template) {
      throw createError('Template not found', 404);
    }
    
    logger.info('Template retrieved successfully', { id, template_name: template.template_name });
    
    res.json({
      success: true,
      data: template,
    });
  } catch (error) {
    next(error);
  }
};

export const getTemplateByTemplateId = async (
  req: Request<{ template_id: string }>,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { template_id } = req.params;
    
    const template = await Template.findOne({ template_id }).lean();
    
    if (!template) {
      throw createError('Template not found', 404);
    }
    
    logger.info('Template retrieved successfully by template_id', { template_id, template_name: template.template_name });
    
    res.json({
      success: true,
      data: template,
    });
  } catch (error) {
    next(error);
  }
};

export const updateTemplateById = async (
  req: Request<{ id: string }, {}, UpdateTemplateInput>,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const updateData = req.body;
    
    // Validate MongoDB ObjectId
    if (!id.match(/^[0-9a-fA-F]{24}$/)) {
      throw createError('Invalid template ID format', 400);
    }
    
    // Check if template exists
    const existingTemplate = await Template.findById(id);
    if (!existingTemplate) {
      throw createError('Template not found', 404);
    }
    
    // Check for unique constraint conflicts
    if (updateData.template_name || updateData.template_id) {
      const template_name = updateData.template_name || existingTemplate.template_name;
      const template_id = updateData.template_id || existingTemplate.template_id;

      // Check template_name uniqueness
      if (updateData.template_name) {
        const conflictName = await Template.findOne({
          template_name,
          _id: { $ne: id },
        });

        if (conflictName) {
          throw createError(
            `Template with name '${template_name}' already exists`,
            409
          );
        }
      }

      // Check template_id uniqueness
      if (updateData.template_id) {
        const conflictId = await Template.findOne({
          template_id,
          _id: { $ne: id },
        });

        if (conflictId) {
          throw createError(
            `Template with ID '${template_id}' already exists`,
            409
          );
        }
      }
    }
    
    // Update template
    const updatedTemplate = await Template.findByIdAndUpdate(
      id,
      { ...updateData, updatedAt: new Date() },
      { new: true, runValidators: true }
    ).lean();
    
    if (!updatedTemplate) {
      throw createError('Template not found', 404);
    }
    
    logger.info('Template updated successfully', { id, template_name: updatedTemplate.template_name });
    
    res.json({
      success: true,
      data: updatedTemplate,
    });
  } catch (error) {
    next(error);
  }
};

export const updateTemplateByTemplateId = async (
  req: Request<{ template_id: string }, {}, UpdateTemplateInput>,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { template_id } = req.params;
    const updateData = req.body;
    
    // Check if template exists
    const existingTemplate = await Template.findOne({ template_id });
    if (!existingTemplate) {
      throw createError('Template not found', 404);
    }
    
    // Check for unique constraint conflicts
    if (updateData.template_name || updateData.template_id) {
      const new_template_name = updateData.template_name || existingTemplate.template_name;
      const new_template_id = updateData.template_id || existingTemplate.template_id;

      // Check template_name uniqueness
      if (updateData.template_name) {
        const conflictName = await Template.findOne({
          template_name: new_template_name,
          _id: { $ne: existingTemplate._id },
        });

        if (conflictName) {
          throw createError(
            `Template with name '${new_template_name}' already exists`,
            409
          );
        }
      }

      // Check template_id uniqueness
      if (updateData.template_id) {
        const conflictId = await Template.findOne({
          template_id: new_template_id,
          _id: { $ne: existingTemplate._id },
        });

        if (conflictId) {
          throw createError(
            `Template with ID '${new_template_id}' already exists`,
            409
          );
        }
      }
    }
    
    // Update template
    const updatedTemplate = await Template.findOneAndUpdate(
      { template_id },
      { ...updateData, updatedAt: new Date() },
      { new: true, runValidators: true }
    ).lean();
    
    if (!updatedTemplate) {
      throw createError('Template not found', 404);
    }
    
    logger.info('Template updated successfully by template_id', { template_id, template_name: updatedTemplate.template_name });
    
    res.json({
      success: true,
      data: updatedTemplate,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteTemplateById = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;

    // Validate MongoDB ObjectId
    if (!id.match(/^[0-9a-fA-F]{24}$/)) {
      throw createError('Invalid template ID format', 400);
    }

    // Find and delete the template
    const deletedTemplate = await Template.findByIdAndDelete(id).lean();

    if (!deletedTemplate) {
      throw createError('Template not found', 404);
    }

    logger.info('Template deleted successfully', { id, template_name: deletedTemplate.template_name });

    res.json({
      success: true,
      message: 'Template deleted successfully',
      data: {
        id: deletedTemplate._id,
        template_name: deletedTemplate.template_name,
        template_id: deletedTemplate.template_id
      }
    });
  } catch (error) {
    next(error);
  }
};

export const deleteTemplateByTemplateId = async (
  req: Request<{ template_id: string }>,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { template_id } = req.params;

    // Find and delete the template by template_id
    const deletedTemplate = await Template.findOneAndDelete({ template_id }).lean();

    if (!deletedTemplate) {
      throw createError('Template not found', 404);
    }

    logger.info('Template deleted successfully by template_id', { template_id, template_name: deletedTemplate.template_name });

    res.json({
      success: true,
      message: 'Template deleted successfully',
      data: {
        id: deletedTemplate._id,
        template_name: deletedTemplate.template_name,
        template_id: deletedTemplate.template_id
      }
    });
  } catch (error) {
    next(error);
  }
};
