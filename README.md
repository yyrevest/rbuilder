# Revest Report Builder

A full-stack report builder application with a Next.js frontend and Node.js/Express backend.

## Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js**: v18.0.0 or higher (v20+ recommended)
- **npm**: v9.0.0 or higher (comes with Node.js)
- **Docker Desktop**: For running MongoDB (or MongoDB installed locally)
- **Python 3.7+**: (Optional, for backend API testing)

To check your versions:
```bash
node --version
npm --version
```

## Project Structure

```
revest-canvas-frontend/    # Next.js frontend application
revest-canvas-backend/     # Node.js/Express backend API
```

## Installation

### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd revest-canvas-frontend
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env.local` file (if needed) with your environment variables.

### Backend Setup

1. Navigate to the backend directory:
```bash
cd revest-canvas-backend
```

2. Install dependencies:
```bash
npm install
```

3. Copy the example environment file:
```bash
cp env.example .env
```

4. Update `.env` with your configuration:
```env
PORT=3050
MONGODB_URI=mongodb://localhost:27017/revest-canvas
LOG_LEVEL=info
LOG_PRETTY=false
```

## Running the Application

### Option 1: Automated Setup (Recommended for Backend)

The backend includes an automated setup script:

```bash
cd revest-canvas-backend
python3 setup.py
```

This will:
- Check if Docker Desktop is running
- Install Node.js dependencies
- Start Docker containers (MongoDB)
- Run API tests
- Provide setup summary

### Option 2: Manual Setup

#### Start Backend

1. Start MongoDB using Docker:
```bash
cd revest-canvas-backend
docker-compose up -d
```

2. Start the backend server:
```bash
npm run dev
```

The backend API will be available at `http://localhost:3050`

#### Start Frontend

1. Navigate to frontend directory:
```bash
cd revest-canvas-frontend
```

2. Start the development server:
```bash
npm run dev
```

The frontend will be available at `http://localhost:3003`

## Key Dependencies

### Frontend

- **Next.js**: 16.0.0
- **React**: 18.3.1
- **TypeScript**: 5.x
- **Craft.js**: 0.2.12 (Page builder)
- **HeroUI**: 2.8.5 (UI components)
- **Chart.js**: 4.5.1 (Charts)
- **Tailwind CSS**: 4.x

### Backend

- **Node.js**: 18+ (TypeScript 5.3.3)
- **Express**: 4.18.2
- **MongoDB**: 8.0.3 (Mongoose)
- **Zod**: 3.22.4 (Validation)
- **Pino**: 8.17.2 (Logging)

## Development Scripts

### Frontend

```bash
npm run dev      # Start development server (port 3003)
npm run build    # Build for production
npm run start    # Start production server
npm run lint     # Run ESLint
```

### Backend

```bash
npm run dev      # Start development server with hot reload
npm run build    # Build TypeScript
npm run start    # Start production server
npm run test     # Run tests
npm run lint     # Run ESLint
npm run format   # Format code with Prettier
```

## Environment Variables

### Frontend (.env.local)

Create a `.env.local` file in `revest-canvas-frontend/` if you need to configure:
- API endpoints
- External service keys
- Environment-specific settings

### Backend (.env)

Required environment variables in `revest-canvas-backend/.env`:

```env
PORT=3050
MONGODB_URI=mongodb://localhost:27017/revest-canvas
LOG_LEVEL=info
LOG_PRETTY=false
```

## Docker Commands (Backend)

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

## API Documentation

Once the backend is running, access:
- **Swagger UI**: http://localhost:3050/docs
- **Health Check**: http://localhost:3050/health

## Features

### Frontend
- Drag-and-drop page builder with Craft.js
- Chart components (Bar, Line, Pie)
- Table components with data source integration
- Text components with rich formatting
- Image components
- Template management
- Metabase integration for data sources

### Backend
- RESTful API for template management
- MongoDB database
- OpenAPI/Swagger documentation
- Comprehensive validation with Zod
- Structured logging with Pino
- Docker containerization

## Troubleshooting

### Port Already in Use

If port 3003 (frontend) or 3050 (backend) is already in use:

**Frontend**: Edit `package.json` and change the port in the dev script:
```json
"dev": "next dev --webpack -p 3004"
```

**Backend**: Change `PORT` in `.env` file.

### MongoDB Connection Issues

1. Ensure Docker Desktop is running
2. Check if MongoDB container is running: `docker ps`
3. Verify `MONGODB_URI` in `.env` matches your Docker setup

### Node Version Issues

If you encounter version-related errors:
- Use Node.js v18 or higher
- Consider using `nvm` (Node Version Manager) to manage Node versions:
```bash
nvm install 20
nvm use 20
```

## Testing

### Backend API Tests

```bash
cd revest-canvas-backend
python3 test_api.py
```

Or using npm:
```bash
npm run test
```

## License

Private project - All rights reserved.

