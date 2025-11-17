import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app';
import Template from '../src/models/Template';

const API_BASE = '/templates';

describe('Templates API E2E Tests', () => {
  let testTemplateId: string;

  beforeAll(async () => {
    // Connect to test database
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/templates_api_test';
    await mongoose.connect(mongoUri);
  });

  afterAll(async () => {
    // Clean up and disconnect
    await Template.deleteMany({});
    await mongoose.connection.close();
  });

  beforeEach(async () => {
    // Clear test data before each test
    await Template.deleteMany({});
  });

  describe('POST /templates', () => {
    it('should create a new template successfully', async () => {
      const templateData = {
        name: 'TestCard',
        description: 'A test card component',
        type: 'ui',
        serialized: { component: 'Card', props: { elevation: 2 } },
        version: 1,
        tags: ['test', 'card'],
      };

      const response = await request(app)
        .post(API_BASE)
        .send(templateData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.name).toBe(templateData.name);
      expect(response.body.data.type).toBe(templateData.type);
      expect(response.body.data.serialized).toEqual(templateData.serialized);
      expect(response.body.data.id).toBeDefined();

      testTemplateId = response.body.data.id;
    });

    it('should return 409 when creating template with duplicate name and type', async () => {
      const templateData = {
        name: 'DuplicateCard',
        type: 'ui',
        serialized: { component: 'Card' },
      };

      // Create first template
      await request(app).post(API_BASE).send(templateData).expect(201);

      // Try to create duplicate
      const response = await request(app)
        .post(API_BASE)
        .send(templateData)
        .expect(409);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('already exists');
    });

    it('should return 400 for invalid template data', async () => {
      const invalidData = {
        name: '', // Invalid: empty name
        type: 'invalid_type', // Invalid: not in enum
        serialized: null, // Invalid: null serialized
      };

      const response = await request(app)
        .post(API_BASE)
        .send(invalidData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.errors).toBeDefined();
    });
  });

  describe('GET /templates', () => {
    beforeEach(async () => {
      // Create test templates
      const templates = [
        {
          name: 'CardPrimary',
          description: 'Primary card component',
          type: 'ui',
          serialized: { component: 'Card', variant: 'primary' },
          tags: ['card', 'primary'],
        },
        {
          name: 'ButtonSecondary',
          description: 'Secondary button component',
          type: 'ui',
          serialized: { component: 'Button', variant: 'secondary' },
          tags: ['button', 'secondary'],
        },
        {
          name: 'DataTransformer',
          description: 'Data transformation logic',
          type: 'logic',
          serialized: { function: 'transform', params: ['input'] },
          tags: ['data', 'transform'],
        },
      ];

      for (const template of templates) {
        await Template.create(template);
      }
    });

    it('should return all templates with pagination', async () => {
      const response = await request(app)
        .get(API_BASE)
        .query({ limit: 2, offset: 0 })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.items).toHaveLength(2);
      expect(response.body.data.total).toBe(3);
      expect(response.body.data.limit).toBe(2);
      expect(response.body.data.offset).toBe(0);
    });

    it('should filter templates by type', async () => {
      const response = await request(app)
        .get(API_BASE)
        .query({ type: 'ui' })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.items).toHaveLength(2);
      expect(response.body.data.items.every((t: any) => t.type === 'ui')).toBe(true);
    });

    it('should filter templates by tag', async () => {
      const response = await request(app)
        .get(API_BASE)
        .query({ tag: 'card' })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.items).toHaveLength(1);
      expect(response.body.data.items[0].tags).toContain('card');
    });

    it('should search templates by name or description', async () => {
      const response = await request(app)
        .get(API_BASE)
        .query({ search: 'card' })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.items).toHaveLength(1);
      expect(response.body.data.items[0].name).toBe('CardPrimary');
    });

    it('should sort templates correctly', async () => {
      const response = await request(app)
        .get(API_BASE)
        .query({ sort: 'name' })
        .expect(200);

      expect(response.body.success).toBe(true);
      const names = response.body.data.items.map((t: any) => t.name);
      expect(names).toEqual(['ButtonSecondary', 'CardPrimary', 'DataTransformer']);
    });
  });

  describe('GET /templates/:id', () => {
    beforeEach(async () => {
      const template = await Template.create({
        name: 'TestTemplate',
        type: 'ui',
        serialized: { component: 'Test' },
      });
      testTemplateId = template._id.toString();
    });

    it('should return template by ID', async () => {
      const response = await request(app)
        .get(`${API_BASE}/${testTemplateId}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.id).toBe(testTemplateId);
      expect(response.body.data.name).toBe('TestTemplate');
    });

    it('should return 404 for non-existent template', async () => {
      const fakeId = new mongoose.Types.ObjectId().toString();
      const response = await request(app)
        .get(`${API_BASE}/${fakeId}`)
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Template not found');
    });

    it('should return 400 for invalid ID format', async () => {
      const response = await request(app)
        .get(`${API_BASE}/invalid-id`)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Invalid template ID format');
    });
  });

  describe('PUT /templates/:id', () => {
    beforeEach(async () => {
      const template = await Template.create({
        name: 'UpdateTest',
        type: 'ui',
        serialized: { component: 'Test' },
      });
      testTemplateId = template._id.toString();
    });

    it('should update template successfully', async () => {
      const updateData = {
        description: 'Updated description',
        version: 2,
        tags: ['updated', 'test'],
      };

      const response = await request(app)
        .put(`${API_BASE}/${testTemplateId}`)
        .send(updateData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.description).toBe(updateData.description);
      expect(response.body.data.version).toBe(updateData.version);
      expect(response.body.data.tags).toEqual(updateData.tags);
    });

    it('should return 404 for non-existent template', async () => {
      const fakeId = new mongoose.Types.ObjectId().toString();
      const response = await request(app)
        .put(`${API_BASE}/${fakeId}`)
        .send({ description: 'Updated' })
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Template not found');
    });

    it('should return 409 when update creates duplicate name+type', async () => {
      // Create another template
      await Template.create({
        name: 'AnotherTemplate',
        type: 'ui',
        serialized: { component: 'Another' },
      });

      // Try to update first template to have same name+type as second
      const response = await request(app)
        .put(`${API_BASE}/${testTemplateId}`)
        .send({ name: 'AnotherTemplate' })
        .expect(409);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('already exists');
    });
  });

  describe('Health Check', () => {
    it('should return health status', async () => {
      const response = await request(app).get('/health').expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Templates API is running');
      expect(response.body.timestamp).toBeDefined();
      expect(response.body.uptime).toBeDefined();
    });
  });
});
