# Rental Property Management SaaS Platform

A comprehensive, production-grade multi-tenant rental property management platform built for the East African market.

## Tech Stack

### Backend
- **Framework:** NestJS (TypeScript)
- **Database:** PostgreSQL 15
- **ORM:** Prisma
- **Cache:** Redis (ioredis)
- **Queue:** BullMQ
- **Authentication:** JWT (RS256) with refresh tokens
- **API Documentation:** Swagger/OpenAPI

### Frontend
- **Framework:** Next.js 14 (TypeScript)
- **UI Library:** ShadCN UI
- **Styling:** TailwindCSS
- **State Management:** React Context / Zustand

### Infrastructure
- **Cloud:** AWS
- **Containerization:** Docker
- **CI/CD:** GitHub Actions
- **IaC:** Terraform

## Project Structure

```
landlord/
├── apps/
│   ├── backend/          # NestJS API
│   └── frontend/         # Next.js Web App
├── packages/
│   └── shared/           # Shared utilities/types
├── docker/               # Docker configurations
├── docs/                 # Documentation
│   ├── business/         # Business requirements
│   ├── architecture/     # Architecture docs
│   ├── database/         # Database schema
│   ├── security/         # Security architecture
│   ├── ux/              # Design system
│   ├── development/      # Development guides
│   └── reviews/         # Review reports
├── scripts/              # Utility scripts
└── .github/workflows/    # CI/CD pipelines
```

## Prerequisites

- Node.js >= 20.0.0
- npm >= 10.0.0
- PostgreSQL 15
- Redis 7
- Docker (optional)

## Quick Start

### 1. Clone the Repository

```bash
git clone <repository-url>
cd landlord
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Set Up Environment Variables

Copy the example environment file:

```bash
cp apps/backend/.env.example apps/backend/.env
```

Edit `apps/backend/.env` with your configuration:

```env
# Application
NODE_ENV=development
PORT=3001

# Database
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/rental_platform

# Redis
REDIS_URL=redis://localhost:6379

# JWT
JWT_SECRET=your-jwt-secret-key-change-in-production
JWT_REFRESH_SECRET=your-refresh-secret-key-change-in-production
JWT_EXPIRATION=15m
JWT_REFRESH_EXPIRATION=30d

# Email
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM=noreply@rentalplatform.com

# SMS (Africa's Talking)
AFRICASTALKING_USERNAME=your-username
AFRICASTALKING_API_KEY=your-api-key

# M-Pesa
MPESA_SHORTCODE=174379
MPESA_PASSKEY=your-passkey
MPESA_CONSUMER_KEY=your-consumer-key
MPESA_CONSUMER_SECRET=your-consumer-secret
MPESA_ENVIRONMENT=sandbox

# CORS
CORS_ORIGIN=http://localhost:3000
```

### 4. Start PostgreSQL and Redis

Using Docker:

```bash
docker-compose up -d postgres redis
```

Or start them manually:

```bash
# PostgreSQL
# Start PostgreSQL service on your system

# Redis
redis-server
```

### 5. Run Database Migrations

```bash
cd apps/backend
npx prisma generate
npx prisma migrate dev
```

### 6. Seed the Database (Optional)

```bash
npx prisma db seed
```

### 7. Start the Backend Server

```bash
cd apps/backend
npm run start:dev
```

The API will be available at `http://localhost:3001`

API Documentation: `http://localhost:3001/api/docs`

### 8. Start the Frontend (Optional)

```bash
cd apps/frontend
npm run dev
```

The frontend will be available at `http://localhost:3000`

## Development Workflow

### Running Tests

```bash
# Unit tests
npm run test:unit

# Integration tests
npm run test:integration

# E2E tests
npm run test:e2e

# All tests with coverage
npm run test:cov
```

### Code Quality

```bash
# Lint code
npm run lint

# Format code
npm run format

# Check formatting
npm run format:check
```

### Database Operations

```bash
# Generate Prisma client
npm run db:generate

# Run migrations
npm run db:migrate

# Deploy migrations (production)
npm run db:deploy

# Seed database
npm run db:seed

# Open Prisma Studio
npm run db:studio
```

### Docker Development

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down

# Rebuild services
docker-compose build
```

## API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/login` - Login user
- `POST /api/v1/auth/refresh` - Refresh access token
- `POST /api/v1/auth/logout` - Logout user
- `POST /api/v1/auth/forgot-password` - Request password reset
- `POST /api/v1/auth/reset-password` - Reset password

### Organizations
- `POST /api/v1/organizations` - Create organization
- `GET /api/v1/organizations` - List organizations
- `GET /api/v1/organizations/:id` - Get organization
- `PUT /api/v1/organizations/:id` - Update organization
- `DELETE /api/v1/organizations/:id` - Delete organization

### Users
- `POST /api/v1/users` - Create user
- `GET /api/v1/users` - List users
- `GET /api/v1/users/:id` - Get user
- `PUT /api/v1/users/:id` - Update user
- `DELETE /api/v1/users/:id` - Delete user

### Properties
- `POST /api/v1/properties` - Create property
- `GET /api/v1/properties` - List properties
- `GET /api/v1/properties/:id` - Get property
- `PUT /api/v1/properties/:id` - Update property
- `DELETE /api/v1/properties/:id` - Delete property

### Units
- `POST /api/v1/units` - Create unit
- `GET /api/v1/units` - List units
- `GET /api/v1/units/:id` - Get unit
- `PUT /api/v1/units/:id` - Update unit
- `DELETE /api/v1/units/:id` - Delete unit

### Tenants
- `POST /api/v1/tenants` - Create tenant
- `GET /api/v1/tenants` - List tenants
- `GET /api/v1/tenants/:id` - Get tenant
- `PUT /api/v1/tenants/:id` - Update tenant
- `DELETE /api/v1/tenants/:id` - Delete tenant

## Multi-Tenancy

The platform uses a shared database, shared schema approach with Row-Level Security (RLS) for tenant isolation.

- Each organization is identified by `organizationId`
- All queries automatically filter by tenant context
- Tenant context is injected via JWT token
- Guards ensure tenant isolation at the API level

## Security

### Authentication
- JWT access tokens (15 minute expiry)
- Refresh tokens (30 day expiry)
- Password hashing with bcrypt (cost factor 12)
- Email verification required

### Authorization
- Role-Based Access Control (RBAC)
- Granular permissions (resource:action)
- Custom roles supported
- Permission guards on endpoints

### API Security
- Rate limiting (100 requests/minute)
- Input validation with class-validator
- SQL injection prevention (Prisma ORM)
- XSS prevention
- CSRF protection

## Deployment

### Production Build

```bash
# Build backend
cd apps/backend
npm run build

# Build frontend
cd apps/frontend
npm run build
```

### Docker Deployment

```bash
# Build and start all services
docker-compose -f docker-compose.prod.yml up -d
```

### Manual Deployment

1. Set environment variables
2. Run database migrations: `npm run db:deploy`
3. Build the application: `npm run build`
4. Start the application: `npm run start:prod`

## Monitoring

- **Application Logs:** Structured JSON logs
- **Metrics:** Prometheus metrics
- **Tracing:** Distributed tracing with Jaeger
- **Error Tracking:** Sentry integration
- **Uptime:** Health check endpoint `/health`

## Documentation

- [Product Requirements](docs/business/01-PRD.md)
- [Software Requirements](docs/business/02-SRS.md)
- [High-Level Architecture](docs/architecture/01-high-level-architecture.md)
- [Low-Level Architecture](docs/architecture/02-low-level-architecture.md)
- [Database Schema](docs/database/01-database-schema.md)
- [Security Architecture](docs/security/01-security-architecture.md)
- [Payment Architecture](docs/architecture/04-payment-architecture.md)
- [Development Roadmap](docs/business/03-development-roadmap.md)

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Write tests
5. Ensure all tests pass
6. Submit a pull request

## License

Proprietary - All rights reserved

## Support

For support, email support@rentalplatform.com or create an issue in the repository.
