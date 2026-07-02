# Project Folder Structure
## Rental Property Management SaaS Platform

**Version:** 1.0  
**Date:** June 25, 2026  
**Status:** Draft  
**Document ID:** FOLDER-001

---

## 1. Monorepo Structure

The project uses a monorepo structure to manage multiple packages (backend, frontend, mobile) in a single repository.

```
rental-platform/
├── apps/
│   ├── backend/              # NestJS API
│   ├── frontend/            # Next.js Web App
│   └── mobile/              # Flutter Mobile App
├── packages/
│   ├── shared/              # Shared TypeScript types
│   ├── ui-components/       # Shared UI components
│   └── config/              # Shared configuration
├── docs/                    # Documentation
├── scripts/                 # Utility scripts
├── .github/                 # GitHub workflows
├── docker/                  # Docker configurations
├── terraform/               # Infrastructure as Code
└── package.json             # Root package.json
```

---

## 2. Backend Structure (NestJS)

```
apps/backend/
├── src/
│   ├── main.ts              # Application entry point
│   ├── app.module.ts        # Root module
│   ├── config/              # Configuration files
│   │   ├── app.config.ts
│   │   ├── database.config.ts
│   │   └── redis.config.ts
│   ├── common/              # Shared utilities
│   │   ├── decorators/
│   │   ├── dto/
│   │   ├── filters/
│   │   ├── guards/
│   │   ├── interceptors/
│   │   ├── middlewares/
│   │   ├── pipes/
│   │   └── utils/
│   ├── database/            # Database layer
│   │   ├── prisma.service.ts
│   │   └── prisma.middleware.ts
│   ├── cache/               # Cache service
│   │   └── cache.service.ts
│   ├── queue/               # Queue service
│   │   └── queue.service.ts
│   ├── auth/                # Authentication module
│   │   ├── auth.controller.ts
│   │   ├── auth.service.ts
│   │   ├── auth.module.ts
│   │   ├── guards/
│   │   ├── strategies/
│   │   └── dto/
│   ├── organizations/       # Organization module
│   │   ├── organizations.controller.ts
│   │   ├── organizations.service.ts
│   │   ├── organizations.module.ts
│   │   └── dto/
│   ├── users/               # User module
│   │   ├── users.controller.ts
│   │   ├── users.service.ts
│   │   ├── users.module.ts
│   │   └── dto/
│   ├── properties/          # Property module
│   │   ├── properties.controller.ts
│   │   ├── properties.service.ts
│   │   ├── properties.module.ts
│   │   ├── dto/
│   │   └── entities/
│   ├── units/               # Unit module
│   │   ├── units.controller.ts
│   │   ├── units.service.ts
│   │   ├── units.module.ts
│   │   └── dto/
│   ├── tenants/             # Tenant module
│   │   ├── tenants.controller.ts
│   │   ├── tenants.service.ts
│   │   ├── tenants.module.ts
│   │   └── dto/
│   ├── leases/              # Lease module
│   │   ├── leases.controller.ts
│   │   ├── leases.service.ts
│   │   ├── leases.module.ts
│   │   └── dto/
│   ├── invoices/            # Invoice module
│   │   ├── invoices.controller.ts
│   │   ├── invoices.service.ts
│   │   ├── invoices.module.ts
│   │   └── dto/
│   ├── payments/            # Payment module
│   │   ├── payments.controller.ts
│   │   ├── payments.service.ts
│   │   ├── payments.module.ts
│   │   ├── mpesa/
│   │   ├── mtn/
│   │   └── dto/
│   ├── maintenance/         # Maintenance module
│   │   ├── maintenance.controller.ts
│   │   ├── maintenance.service.ts
│   │   ├── maintenance.module.ts
│   │   └── dto/
│   ├── notifications/       # Notification module
│   │   ├── notifications.controller.ts
│   │   ├── notifications.service.ts
│   │   ├── notifications.module.ts
│   │   ├── channels/
│   │   ├── workers/
│   │   └── dto/
│   ├── documents/           # Document module
│   │   ├── documents.controller.ts
│   │   ├── documents.service.ts
│   │   ├── documents.module.ts
│   │   └── dto/
│   ├── reports/             # Report module
│   │   ├── reports.controller.ts
│   │   ├── reports.service.ts
│   │   ├── reports.module.ts
│   │   └── dto/
│   ├── subscriptions/       # Subscription module
│   │   ├── subscriptions.controller.ts
│   │   ├── subscriptions.service.ts
│   │   ├── subscriptions.module.ts
│   │   └── dto/
│   ├── rbac/                # RBAC module
│   │   ├── rbac.controller.ts
│   │   ├── rbac.service.ts
│   │   ├── rbac.module.ts
│   │   └── dto/
│   └── audit/               # Audit module
│       ├── audit.controller.ts
│       ├── audit.service.ts
│       ├── audit.module.ts
│       └── dto/
├── prisma/
│   ├── schema.prisma        # Prisma schema
│   ├── seed.ts              # Database seed
│   └── migrations/          # Database migrations
├── test/
│   ├── unit/                # Unit tests
│   ├── integration/         # Integration tests
│   └── e2e/                 # End-to-end tests
├── Dockerfile
├── docker-compose.yml
├── .env.example
├── .eslintrc.js
├── .prettierrc
├── jest.config.js
├── nest-cli.json
├── tsconfig.json
└── package.json
```

---

## 3. Frontend Structure (Next.js)

```
apps/frontend/
├── src/
│   ├── app/                 # Next.js App Router
│   │   ├── (auth)/
│   │   │   ├── login/
│   │   │   ├── register/
│   │   │   └── layout.tsx
│   │   ├── (dashboard)/
│   │   │   ├── dashboard/
│   │   │   ├── properties/
│   │   │   ├── tenants/
│   │   │   ├── leases/
│   │   │   ├── payments/
│   │   │   ├── maintenance/
│   │   │   ├── reports/
│   │   │   └── layout.tsx
│   │   ├── (admin)/
│   │   │   ├── organizations/
│   │   │   ├── users/
│   │   │   └── layout.tsx
│   │   ├── api/             # API routes
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   └── globals.css
│   ├── components/          # React components
│   │   ├── ui/              # ShadCN UI components
│   │   ├── layout/
│   │   ├── dashboard/
│   │   ├── properties/
│   │   ├── tenants/
│   │   ├── payments/
│   │   └── maintenance/
│   ├── lib/                 # Utilities
│   │   ├── api.ts           # API client
│   │   ├── auth.ts          # Auth utilities
│   │   ├── utils.ts         # General utilities
│   │   └── validations.ts   # Zod schemas
│   ├── hooks/               # Custom React hooks
│   │   ├── useAuth.ts
│   │   ├── useProperties.ts
│   │   └── useTenants.ts
│   ├── stores/              # State management (Zustand)
│   │   ├── auth.store.ts
│   │   ├── property.store.ts
│   │   └── tenant.store.ts
│   ├── types/               # TypeScript types
│   │   ├── api.ts
│   │   ├── models.ts
│   │   └── index.ts
│   └── styles/              # Global styles
├── public/                  # Static assets
├── .env.example
├── .eslintrc.js
├── .prettierrc
├── next.config.js
├── tailwind.config.ts
├── tsconfig.json
└── package.json
```

---

## 4. Mobile Structure (Flutter)

```
apps/mobile/
├── lib/
│   ├── main.dart            # App entry point
│   ├── app.dart             # App widget
│   ├── config/              # Configuration
│   │   ├── api_config.dart
│   │   └── app_config.dart
│   ├── core/                # Core utilities
│   │   ├── constants/
│   │   ├── theme/
│   │   ├── utils/
│   │   └── widgets/
│   ├── data/                # Data layer
│   │   ├── models/          # Data models
│   │   ├── repositories/    # Repository implementations
│   │   ├── datasources/     # Data sources
│   │   │   ├── local/
│   │   │   └── remote/
│   │   └── services/       # External services
│   ├── features/            # Feature modules
│   │   ├── auth/
│   │   │   ├── data/
│   │   │   ├── domain/
│   │   │   └── presentation/
│   │   ├── dashboard/
│   │   │   ├── data/
│   │   │   ├── domain/
│   │   │   └── presentation/
│   │   ├── payments/
│   │   │   ├── data/
│   │   │   ├── domain/
│   │   │   └── presentation/
│   │   ├── maintenance/
│   │   │   ├── data/
│   │   │   ├── domain/
│   │   │   └── presentation/
│   │   └── profile/
│   │       ├── data/
│   │       ├── domain/
│   │       └── presentation/
│   ├── l10n/                # Localization
│   │   ├── app_en.arb
│   │   ├── app_sw.arb
│   │   └── app_fr.arb
│   └── routes/              # Navigation routes
├── android/                 # Android-specific files
├── ios/                     # iOS-specific files
├── test/                   # Tests
├── pubspec.yaml
├── analysis_options.yaml
└── .env.example
```

---

## 5. Shared Packages

```
packages/
├── shared/
│   ├── src/
│   │   ├── types/           # Shared TypeScript types
│   │   ├── constants/       # Shared constants
│   │   ├── utils/          # Shared utilities
│   │   └── validators/     # Shared validators
│   ├── package.json
│   └── tsconfig.json
├── ui-components/
│   ├── src/
│   │   ├── Button/
│   │   ├── Input/
│   │   ├── Card/
│   │   ├── Table/
│   │   └── index.ts
│   ├── package.json
│   └── tsconfig.json
└── config/
    ├── src/
    │   ├── eslint.config.js
    │   ├── prettier.config.js
    │   └── tsconfig.json
    └── package.json
```

---

## 6. Documentation Structure

```
docs/
├── business/
│   ├── 01-PRD.md
│   ├── 02-SRS.md
│   ├── 03-development-roadmap.md
│   └── 04-saas-business-model.md
├── architecture/
│   ├── 01-high-level-architecture.md
│   ├── 02-low-level-architecture.md
│   ├── 03-infrastructure-architecture.md
│   ├── 04-payment-architecture.md
│   ├── 05-notification-architecture.md
│   ├── 06-multi-tenancy-architecture.md
│   └── 07-rbac-architecture.md
├── database/
│   └── 01-database-schema.md
├── security/
│   └── 01-security-architecture.md
├── mobile/
│   └── 01-mobile-architecture.md
├── ux/
│   └── 01-design-system.md
└── development/
    ├── 01-folder-structure.md
    ├── 02-coding-standards.md
    ├── 03-testing-strategy.md
    ├── 04-ci-cd-strategy.md
    ├── 05-monitoring-strategy.md
    ├── 06-disaster-recovery-strategy.md
    └── 07-launch-plan.md
```

---

## 7. Scripts Structure

```
scripts/
├── setup.sh                # Initial setup script
├── migrate.sh              # Database migration
├── seed.sh                 # Database seeding
├── build.sh                # Build all apps
├── test.sh                 # Run all tests
├── lint.sh                 # Run linter
├── format.sh               # Run formatter
└── deploy.sh               # Deployment script
```

---

## 8. Docker Structure

```
docker/
├── backend/
│   ├── Dockerfile
│   ├── Dockerfile.prod
│   └── nginx.conf
├── frontend/
│   ├── Dockerfile
│   └── Dockerfile.prod
└── mobile/
    ├── Dockerfile
    └── Dockerfile.prod
```

---

## 9. Terraform Structure

```
terraform/
├── modules/
│   ├── vpc/
│   ├── ec2/
│   ├── rds/
│   ├── s3/
│   └── alb/
├── environments/
│   ├── dev/
│   ├── staging/
│   └── production/
├── main.tf
├── variables.tf
└── outputs.tf
```

---

## 10. GitHub Workflows Structure

```
.github/
└── workflows/
    ├── ci.yml              # Continuous Integration
    ├── cd.yml              # Continuous Deployment
    ├── security.yml         # Security scanning
    ├── test.yml            # Testing
    └── release.yml         # Release management
```

---

## 11. Naming Conventions

### 11.1 File Naming

- **TypeScript files:** `kebab-case.ts` (e.g., `auth-service.ts`)
- **Dart files:** `snake_case.dart` (e.g., `auth_service.dart`)
- **Component files:** `PascalCase.tsx` (e.g., `Button.tsx`)
- **Test files:** `*.spec.ts` (unit), `*.e2e-spec.ts` (e2e)

### 11.2 Directory Naming

- **Directories:** `kebab-case` (e.g., `auth-module`, `data-layer`)

### 11.3 Variable Naming

- **Variables:** `camelCase` (e.g., `userName`, `propertyId`)
- **Constants:** `UPPER_SNAKE_CASE` (e.g., `MAX_RETRY_COUNT`)
- **Classes/Interfaces:** `PascalCase` (e.g., `UserService`, `IRepository`)
- **Private members:** `_camelCase` (e.g., `_privateMethod`)

---

## 12. Conclusion

This folder structure provides a well-organized foundation for the Rental Property Management SaaS Platform. The structure ensures:

- **Separation of Concerns:** Clear separation between layers and modules
- **Scalability:** Easy to add new features and modules
- **Maintainability:** Consistent structure across the codebase
- **Collaboration:** Clear structure for team collaboration
- **Best Practices:** Following industry standards

---

## Approval

**Tech Lead:** _________________  
**CTO:** _________________  
**Date:** _________________
