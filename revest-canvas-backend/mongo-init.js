// MongoDB initialization script
db = db.getSiblingDB('templates_api');

// Create a user for the templates_api database
db.createUser({
  user: 'templates_user',
  pwd: 'templates_password',
  roles: [
    {
      role: 'readWrite',
      db: 'templates_api'
    }
  ]
});

// Create collections with validation
db.createCollection('templates', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['name', 'type', 'serialized'],
      properties: {
        name: {
          bsonType: 'string',
          minLength: 1,
          maxLength: 120
        },
        description: {
          bsonType: 'string',
          maxLength: 500
        },
        type: {
          enum: ['ui', 'logic', 'data', 'other']
        },
        serialized: {
          bsonType: 'object'
        },
        version: {
          bsonType: 'int',
          minimum: 1
        },
        tags: {
          bsonType: 'array',
          items: {
            bsonType: 'string',
            minLength: 1,
            maxLength: 32
          },
          maxItems: 15
        }
      }
    }
  }
});

// Create indexes
db.templates.createIndex({ name: 1, type: 1 }, { unique: true });
db.templates.createIndex({ tags: 1 });
db.templates.createIndex({ updatedAt: -1 });

print('Templates API database initialized successfully');
