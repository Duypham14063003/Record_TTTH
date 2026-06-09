# Teacher Recorder Backend API

NestJS backend for Teacher Desktop Recorder application.

## Features

- 🔐 **OAuth Authentication** - Desktop session management with PKCE
- 📹 **Recording Management** - CRUD for recording metadata
- ☁️ **Upload Service** - Bunny.net integration for video storage
- 📚 **Teacher Catalog** - Proxy API for classes and lectures
- 🏥 **Health Checks** - Database and service monitoring

## Tech Stack

- **NestJS 10** - Node.js framework
- **Prisma** - ORM with PostgreSQL
- **JWT** - Authentication
- **Swagger** - API documentation
- **Docker** - Containerization

## Project Structure

```
src/
├── modules/
│   ├── auth/              # OAuth & JWT authentication
│   ├── recordings/        # Recording metadata CRUD
│   ├── uploads/           # Upload job management
│   ├── bunny/             # Bunny.net integration
│   ├── teacher-catalog/   # Classes & lectures proxy
│   └── health/            # Health checks
├── common/
│   └── prisma/            # Prisma service
├── config/
├── app.module.ts
└── main.ts
```

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Setup Database

**Option A: Docker (Recommended)**

```bash
docker-compose up -d postgres
```

**Option B: Local PostgreSQL**

Install PostgreSQL 15+ and create database:
```sql
CREATE DATABASE teacher_recorder;
```

### 3. Configure Environment

```bash
cp .env.example .env
# Edit .env with your values
```

### 4. Run Migrations

```bash
npm run prisma:generate
npm run prisma:migrate
```

### 5. Start Development Server

```bash
npm run start:dev
```

API will be available at:
- **Server**: http://localhost:3001
- **Swagger Docs**: http://localhost:3001/api/docs

## API Endpoints

### Authentication
- `POST /desktop-auth/start` - Start OAuth flow
- `POST /desktop-auth/exchange` - Exchange code for tokens
- `POST /desktop-auth/refresh` - Refresh access token
- `POST /desktop-auth/logout` - Logout and revoke session

### Recordings
- `POST /recordings` - Create recording metadata
- `GET /recordings` - Get all recordings
- `GET /recordings/:id` - Get recording by ID
- `PATCH /recordings/:id/status` - Update sync status
- `DELETE /recordings/:id` - Delete recording

### Uploads
- `POST /uploads/jobs` - Create upload job
- `POST /uploads/jobs/:id/complete` - Mark upload complete
- `POST /uploads/jobs/:id/fail` - Mark upload failed
- `POST /uploads/jobs/:recordingId/retry` - Retry upload

### Teacher Catalog
- `GET /teacher-catalog/classes` - Get teacher's classes
- `GET /teacher-catalog/classes/:id/lectures` - Get class lectures

### Health
- `GET /health` - Health check with DB status

## Database Schema

See `prisma/schema.prisma` for full schema.

**Main Tables:**
- `desktop_sessions` - OAuth sessions for desktop apps
- `recordings` - Recording metadata
- `upload_attempts` - Upload attempt tracking
- `remote_assets` - Bunny.net asset references

## Scripts

```bash
# Development
npm run start:dev      # Start with watch mode
npm run start:debug    # Start with debugger

# Build
npm run build          # Build for production
npm run start:prod     # Start production build

# Prisma
npm run prisma:generate  # Generate Prisma client
npm run prisma:migrate   # Run migrations
npm run prisma:studio    # Open Prisma Studio
npm run prisma:seed      # Seed database

# Testing
npm run test           # Run unit tests
npm run test:watch     # Run tests in watch mode
npm run test:cov       # Generate coverage report
npm run test:e2e       # Run e2e tests

# Code Quality
npm run lint           # Lint code
npm run format         # Format code with Prettier
```

## Docker Deployment

```bash
# Build and start all services
docker-compose up --build

# Stop services
docker-compose down

# View logs
docker-compose logs -f backend
```

## Environment Variables

See `.env.example` for all required variables:

- `DATABASE_URL` - PostgreSQL connection string
- `JWT_SECRET` - Secret for JWT signing
- `BUNNY_API_KEY` - Bunny.net API key
- `UPSTREAM_API_URL` - Web system API URL
- `UPSTREAM_OAUTH_URL` - OAuth provider URL

## Development Notes

### Mock Data

Teacher catalog service returns mock data when upstream API fails. Update `teacher-catalog.service.ts` with real API integration.

### OAuth Integration

Currently uses placeholder OAuth flow. Integrate with your actual OAuth provider in `auth.service.ts`.

### Security

- All recording endpoints require JWT authentication
- Refresh tokens are hashed with bcrypt
- CORS enabled for desktop app origins
- Input validation with class-validator

## Troubleshooting

**Database connection failed**
```bash
# Check PostgreSQL is running
docker-compose ps postgres

# View database logs
docker-compose logs postgres
```

**Prisma client not generated**
```bash
npm run prisma:generate
```

**Port 3001 already in use**
```bash
# Change PORT in .env
PORT=3002
```

## Next Steps

1. ✅ Install dependencies
2. ✅ Setup database
3. ⏳ Configure environment variables
4. ⏳ Run migrations
5. ⏳ Test API endpoints
6. ⏳ Integrate with desktop app
7. ⏳ Configure real OAuth provider
8. ⏳ Setup Bunny.net

## License

MIT
