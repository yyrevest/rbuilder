import { Router } from 'express';
import {
  saveTemplate,
  getAllTemplates,
  getTemplateById,
  updateTemplateById,
  deleteTemplateById,
  deleteTemplateByTemplateId,
  getTemplateByTemplateId,
  updateTemplateByTemplateId,
} from '../controllers/templates.controller';
import {
  createTemplateSchema,
  updateTemplateSchema,
  queryParamsSchema,
  idParamSchema,
  templateIdParamSchema,
} from '../validators/templates.schema';
import { validate } from '../middleware/validate';

const router = Router();

// POST /templates - Create a new template
router.post(
  '/',
  validate(createTemplateSchema),
  saveTemplate as any
);

// GET /templates - Get all templates with filtering and pagination
router.get(
  '/',
  validate(queryParamsSchema),
  getAllTemplates as any
);

// GET /templates/:id - Get template by MongoDB ObjectId
router.get(
  '/:id',
  validate(idParamSchema),
  getTemplateById as any
);

// GET /templates/by-id/:template_id - Get template by template_id
router.get(
  '/by-id/:template_id',
  validate(templateIdParamSchema),
  getTemplateByTemplateId as any
);

// PUT /templates/:id - Update template by MongoDB ObjectId
router.put(
  '/:id',
  validate(updateTemplateSchema),
  updateTemplateById as any
);

// PUT /templates/by-id/:template_id - Update template by template_id
router.put(
  '/by-id/:template_id',
  validate(updateTemplateSchema),
  updateTemplateByTemplateId as any
);

// DELETE /templates/:id - Delete template by MongoDB ObjectId
router.delete(
  '/:id',
  validate(idParamSchema),
  deleteTemplateById as any
);

// DELETE /templates/by-id/:template_id - Delete template by template_id
router.delete(
  '/by-id/:template_id',
  validate(templateIdParamSchema),
  deleteTemplateByTemplateId as any
);

export default router;
