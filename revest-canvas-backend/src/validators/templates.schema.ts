import { z } from 'zod';

// Component schema - flexible structure
const componentSchema = z.record(z.any());

// Page data schema - components can be either array or object
const pageDataSchema = z.object({
  page: z.number().int().min(1, 'Page number must be at least 1'),
  components: z.union([
    z.array(componentSchema),
    z.record(z.any())
  ]).default([]),
});

// Base template schema
const baseTemplateSchema = z.object({
  template_name: z.string().min(1, 'Template name is required').max(120, 'Template name cannot exceed 120 characters'),
  template_id: z.string().min(1, 'Template ID is required'),
  data: z.array(pageDataSchema).min(1, 'At least one page is required'),
});

// Create template schema
export const createTemplateSchema = baseTemplateSchema;

// Update template schema (all fields optional)
export const updateTemplateSchema = baseTemplateSchema.partial();

// Query parameters schema
export const queryParamsSchema = z.object({
  template_name: z.string().optional(),
  template_id: z.string().optional(),
  search: z.string().optional(),
  limit: z.string().optional().default('20'),
  offset: z.string().optional().default('0'),
  sort: z.enum(['template_name', '-template_name', 'updatedAt', '-updatedAt']).optional().default('-updatedAt'),
});

// ID parameter schema
export const idParamSchema = z.object({
  id: z.string().min(1, 'ID is required'),
});

// Template ID parameter schema
export const templateIdParamSchema = z.object({
  template_id: z.string().min(1, 'Template ID is required'),
});

// Export types
export type CreateTemplateInput = z.infer<typeof createTemplateSchema>;
export type UpdateTemplateInput = z.infer<typeof updateTemplateSchema>;
export type QueryParams = z.infer<typeof queryParamsSchema>;
export type IdParam = z.infer<typeof idParamSchema>;
