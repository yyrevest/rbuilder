# Templates API

A production-ready REST API for storing and retrieving component templates, built with Node.js, TypeScript, Express, and MongoDB.

## Quick Start

### Automated Setup (Recommended)

The easiest way to get started is using the automated setup script:

```bash
# Make sure Docker Desktop is running, then:
python3 setup.py
```

This script will:
- Check if Docker Desktop is running
- Clean up any existing instances
- Install Node.js dependencies
- Build and start Docker containers
- Run comprehensive API tests
- Provide a setup summary

### Manual Setup

If you prefer to set up manually, follow these steps:

#### Prerequisites

- **Node.js**: v18.0.0 or higher (v20+ recommended)
- **npm**: v9.0.0 or higher (comes with Node.js)
- **Docker Desktop**: For running MongoDB
- **Python 3.7+**: (Optional, for API testing)

To check your versions:
```bash
node --version
npm --version
```

#### Installation

1. **Install dependencies:**
   ```bash
   cd revest-canvas-backend
   npm install
   ```
   
   This will install all dependencies including:
   - Express 4.18.2
   - Mongoose 8.0.3
   - TypeScript 5.3.3
   - Zod 3.22.4
   - And other dependencies (see `package.json`)

2. **Start with Docker:**
   ```bash
   docker-compose up -d
   ```

3. **Run tests:**
   ```bash
   python3 test_api.py
   ```

## Features

- **RESTful API** with full CRUD operations
- **MongoDB** database with Mongoose ODM
- **TypeScript** for type safety
- **Zod validation** for request/response validation
- **OpenAPI 3.0** documentation with Swagger UI
- **Docker** containerization
- **Comprehensive testing** with Jest and Supertest
- **Production-ready** with security headers, logging, and health checks

## API Endpoints

- `POST /templates` - Create a new template
- `GET /templates` - List templates with filtering, pagination, and sorting
- `GET /templates/:id` - Get a specific template
- `PUT /templates/:id` - Update a template
- `GET /health` - Health check
- `GET /docs` - API documentation (Swagger UI)

## Data Model

A **Template** consists of:
- `_id` - MongoDB ObjectId
- `name` - Template name (unique per type)
- `description` - Template description
- `type` - Template type (ui, logic, data, other)
- `serialized` - Serialized template data
- `version` - Template version number
- `tags` - Array of tags
- `createdAt` - Creation timestamp
- `updatedAt` - Last update timestamp

## Configuration

Environment variables (see `.env.example`):
- `PORT` - API server port (default: 3050)
- `MONGODB_URI` - MongoDB connection string
- `LOG_LEVEL` - Logging level (default: info)
- `LOG_PRETTY` - Pretty print logs (default: false)

## Testing

### Automated Testing
```bash
# Run the complete test suite
python3 test_api.py
```

### Manual Testing
```bash
# Health check
curl http://localhost:3050/health

# Create a template
curl -X POST http://localhost:3050/templates \
  -H "Content-Type: application/json" \
  -d '{"name":"TestCard","type":"ui","serialized":{"component":"Card"}}'

# List templates
curl http://localhost:3050/templates
```

## Docker

### Services
- **API** - Node.js application (port 3050)
- **MongoDB** - Database (port 27017)

### Commands
```bash
# Start services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down

# Rebuild and start
docker-compose up -d --build
```

## Development

### Scripts
```bash
npm run build      # Build TypeScript
npm run start      # Start production server
npm run dev        # Start development server
npm run test       # Run tests
npm run lint       # Run ESLint
npm run format     # Run Prettier
```

### Project Structure
```
src/
├── app.ts              # Express application setup
├── server.ts           # Server entry point
├── config/             # Configuration
├── controllers/        # Route controllers
├── db/                 # Database connection
├── middleware/         # Express middleware
├── models/             # Mongoose models
├── routes/             # API routes
├── utils/              # Utilities
└── validators/         # Zod validation schemas

tests/                  # Test files
openapi/                # OpenAPI specifications
```

## API Documentation

Once the API is running, visit:
- **Swagger UI**: http://localhost:3050/docs
- **Health Check**: http://localhost:3050/health

## Monitoring

- **Health checks** for both API and MongoDB
- **Structured logging** with Pino
- **Request/response logging**
- **Error tracking** and validation

## Security

- **Helmet.js** for security headers
- **CORS** configuration
- **Input validation** with Zod
- **MongoDB injection protection**

## Production Deployment

The API is production-ready with:
- **Docker** containerization
- **Health checks**
- **Graceful shutdown**
- **Environment-based configuration**
- **Structured logging**
- **Security headers**

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## License

This project is licensed under the MIT License.
