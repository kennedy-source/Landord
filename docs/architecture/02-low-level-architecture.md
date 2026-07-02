# Low-Level System Architecture
## Rental Property Management SaaS Platform

**Version:** 1.0  
**Date:** June 25, 2026  
**Status:** Draft  
**Document ID:** ARCH-LL-001

---

## 1. Service Architecture

### 1.1 Service Modules

The application is structured as a **modular monolith** using NestJS, with clear module boundaries that can be extracted into microservices in the future.

```
src/
├── main.ts                          # Application entry point
├── app.module.ts                    # Root module
├── common/                          # Shared utilities
│   ├── decorators/
│   ├── filters/
│   ├── guards/
│   ├── interceptors/
│   ├── middlewares/
│   ├── pipes/
│   └── utils/
├── config/                          # Configuration
│   ├── database.config.ts
│   ├── redis.config.ts
│   ├── aws.config.ts
│   └── payment.config.ts
├── modules/
│   ├── auth/                        # Authentication module
│   ├── users/                       # User management
│   ├── organizations/               # Organization management
│   ├── properties/                  # Property management
│   ├── buildings/                   # Building management
│   ├── units/                       # Unit management
│   ├── tenants/                     # Tenant management
│   ├── leases/                      # Lease management
│   ├── invoices/                    # Invoice management
│   ├── payments/                    # Payment processing
│   ├── receipts/                    # Receipt management
│   ├── expenses/                    # Expense management
│   ├── maintenance/                 # Maintenance management
│   ├── notifications/               # Notification management
│   ├── documents/                   # Document management
│   ├── reports/                     # Report generation
│   ├── subscriptions/               # Subscription management
│   ├── roles/                       # Role management
│   ├── permissions/                # Permission management
│   └── audit/                       # Audit logging
├── jobs/                            # Background jobs
│   ├── payment.processor.ts
│   ├── notification.sender.ts
│   ├── report.generator.ts
│   └── invoice.scheduler.ts
└── database/                        # Database
    ├── prisma.schema.prisma
    └── migrations/
```

---

## 2. Module Design

### 2.1 Auth Module

**Responsibilities:**
- User registration
- Login/logout
- JWT token generation
- Refresh token management
- Password reset
- MFA support
- Social login

**Key Components:**
```typescript
// auth.module.ts
@Module({
  imports: [
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET'),
        signOptions: { expiresIn: '15m' },
      }),
      inject: [ConfigService],
    }),
    UsersModule,
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    JwtStrategy,
    LocalStrategy,
    RefreshTokenStrategy,
  ],
  exports: [AuthService, JwtModule],
})
export class AuthModule {}
```

**Services:**
- `AuthService`: Core authentication logic
- `TokenService`: Token generation and validation
- `MfaService`: Multi-factor authentication
- `SocialAuthService`: Social login integration

**Guards:**
- `JwtAuthGuard`: JWT authentication
- `RefreshAuthGuard`: Refresh token validation
- `MfaAuthGuard`: MFA verification

### 2.2 Users Module

**Responsibilities:**
- User CRUD operations
- Profile management
- Password management
- User search

**Key Components:**
```typescript
// users.module.ts
@Module({
  imports: [PrismaModule],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
```

**Services:**
- `UsersService`: User business logic
- `ProfileService`: Profile management
- `PasswordService`: Password hashing and validation

### 2.3 Organizations Module

**Responsibilities:**
- Organization CRUD
- Organization settings
- Branding
- Subscription management

**Key Components:**
```typescript
// organizations.module.ts
@Module({
  imports: [PrismaModule, SubscriptionsModule],
  controllers: [OrganizationsController],
  providers: [OrganizationsService],
  exports: [OrganizationsService],
})
export class OrganizationsModule {}
```

**Services:**
- `OrganizationsService`: Organization business logic
- `OrganizationSettingsService`: Settings management
- `BrandingService`: Logo and branding

### 2.4 Properties Module

**Responsibilities:**
- Property CRUD
- Building management
- Unit management
- Occupancy tracking
- Property analytics

**Key Components:**
```typescript
// properties.module.ts
@Module({
  imports: [PrismaModule, BuildingsModule, UnitsModule],
  controllers: [PropertiesController],
  providers: [PropertiesService],
  exports: [PropertiesService],
})
export class PropertiesModule {}
```

**Services:**
- `PropertiesService`: Property business logic
- `PropertyAnalyticsService`: Analytics and reporting
- `OccupancyService`: Occupancy tracking

### 2.5 Tenants Module

**Responsibilities:**
- Tenant CRUD
- Tenant assignment
- Move-in/move-out
- Tenant communication
- Tenant history

**Key Components:**
```typescript
// tenants.module.ts
@Module({
  imports: [PrismaModule, LeasesModule, UnitsModule],
  controllers: [TenantsController],
  providers: [TenantsService],
  exports: [TenantsService],
})
export class TenantsModule {}
```

**Services:**
- `TenantsService`: Tenant business logic
- `TenantAssignmentService`: Assignment logic
- `TenantHistoryService`: History tracking

### 2.6 Leases Module

**Responsibilities:**
- Lease CRUD
- Lease templates
- Lease renewal
- Lease termination
- Lease expiry alerts

**Key Components:**
```typescript
// leases.module.ts
@Module({
  imports: [PrismaModule, TenantsModule, UnitsModule, NotificationsModule],
  controllers: [LeasesController],
  providers: [LeasesService],
  exports: [LeasesService],
})
export class LeasesModule {}
```

**Services:**
- `LeasesService`: Lease business logic
- `LeaseTemplateService`: Template management
- `LeaseSchedulerService`: Expiry alerts and renewals

### 2.7 Financial Module

**Responsibilities:**
- Invoice generation
- Payment processing
- Receipt generation
- Expense tracking
- Balance calculation

**Key Components:**
```typescript
// financial.module.ts
@Module({
  imports: [
    PrismaModule,
    InvoicesModule,
    PaymentsModule,
    ReceiptsModule,
    ExpensesModule,
  ],
  controllers: [FinancialController],
  providers: [FinancialService],
  exports: [FinancialService],
})
export class FinancialModule {}
```

**Services:**
- `FinancialService`: Core financial logic
- `BalanceService`: Balance calculation
- `ReconciliationService`: Payment reconciliation

### 2.8 Payments Module

**Responsibilities:**
- Payment processing
- Payment provider integration
- M-Pesa integration
- Payment verification
- Refund processing

**Key Components:**
```typescript
// payments.module.ts
@Module({
  imports: [
    PrismaModule,
    BullModule.registerQueue({ name: 'payments' }),
    MpesaModule,
  ],
  controllers: [PaymentsController],
  providers: [
    PaymentsService,
    PaymentProcessor,
    PaymentVerifier,
  ],
  exports: [PaymentsService],
})
export class PaymentsModule {}
```

**Services:**
- `PaymentsService`: Payment business logic
- `PaymentProviderService`: Provider abstraction
- `MpesaService`: M-Pesa integration
- `PaymentProcessor`: Queue processor
- `PaymentVerifier`: Transaction verification

### 2.9 Maintenance Module

**Responsibilities:**
- Work order CRUD
- Technician assignment
- Status tracking
- Cost estimation
- Maintenance scheduling

**Key Components:**
```typescript
// maintenance.module.ts
@Module({
  imports: [
    PrismaModule,
    BullModule.registerQueue({ name: 'maintenance' }),
    NotificationsModule,
  ],
  controllers: [MaintenanceController],
  providers: [
    MaintenanceService,
    WorkOrderService,
    TechnicianService,
  ],
  exports: [MaintenanceService],
})
export class MaintenanceModule {}
```

**Services:**
- `MaintenanceService`: Maintenance business logic
- `WorkOrderService`: Work order management
- `TechnicianService`: Technician management

### 2.10 Notifications Module

**Responsibilities:**
- Notification queue management
- Multi-channel delivery
- Template management
- Delivery tracking
- User preferences

**Key Components:**
```typescript
// notifications.module.ts
@Module({
  imports: [
    PrismaModule,
    BullModule.registerQueue({ name: 'notifications' }),
    SmsModule,
    EmailModule,
    WhatsAppModule,
  ],
  controllers: [NotificationsController],
  providers: [
    NotificationsService,
    NotificationSender,
    TemplateService,
  ],
  exports: [NotificationsService],
})
export class NotificationsModule {}
```

**Services:**
- `NotificationsService`: Notification business logic
- `NotificationSender`: Queue processor
- `TemplateService`: Template management
- `DeliveryService`: Delivery tracking

### 2.11 Reports Module

**Responsibilities:**
- Report generation
- Data aggregation
- Export functionality
- Scheduled reports
- Custom report builder

**Key Components:**
```typescript
// reports.module.ts
@Module({
  imports: [
    PrismaModule,
    BullModule.registerQueue({ name: 'reports' }),
  ],
  controllers: [ReportsController],
  providers: [
    ReportsService,
    ReportGenerator,
    ReportExporter,
  ],
  exports: [ReportsService],
})
export class ReportsModule {}
```

**Services:**
- `ReportsService`: Report business logic
- `ReportGenerator`: Queue processor
- `ReportExporter`: Export functionality (PDF, Excel, CSV)

### 2.12 Subscriptions Module

**Responsibilities:**
- Subscription plan management
- Billing processing
- Plan upgrades/downgrades
- Payment failure handling
- Usage tracking

**Key Components:**
```typescript
// subscriptions.module.ts
@Module({
  imports: [
    PrismaModule,
    PaymentsModule,
  ],
  controllers: [SubscriptionsController],
  providers: [
    SubscriptionsService,
    BillingService,
    UsageService,
  ],
  exports: [SubscriptionsService],
})
export class SubscriptionsModule {}
```

**Services:**
- `SubscriptionsService`: Subscription business logic
- `BillingService`: Billing logic
- `UsageService`: Usage tracking

### 2.13 Roles & Permissions Module

**Responsibilities:**
- Role management
- Permission management
- Role assignment
- Permission checks
- RBAC enforcement

**Key Components:**
```typescript
// rbac.module.ts
@Module({
  imports: [PrismaModule],
  controllers: [RolesController, PermissionsController],
  providers: [
    RolesService,
    PermissionsService,
    RbacService,
  ],
  exports: [RbacService],
})
export class RbacModule {}
```

**Services:**
- `RolesService`: Role management
- `PermissionsService`: Permission management
- `RbacService`: RBAC enforcement

### 2.14 Audit Module

**Responsibilities:**
- Audit logging
- Audit log retrieval
- Audit log export
- Audit log retention

**Key Components:**
```typescript
// audit.module.ts
@Module({
  imports: [PrismaModule],
  controllers: [AuditController],
  providers: [AuditService],
  exports: [AuditService],
})
export class AuditModule {}
```

**Services:**
- `AuditService`: Audit logging and retrieval

---

## 3. Database Layer Design

### 3.1 Prisma ORM Configuration

```typescript
// prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// Row-Level Security Policy
// All queries automatically filtered by organization_id
```

### 3.2 Database Connection Management

```typescript
// database/prisma.service.ts
import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor() {
    super({
      datasources: {
        db: {
          url: process.env.DATABASE_URL,
        },
      },
      log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
    });
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }

  // Enable soft deletes
  async softDelete(model: string, where: any) {
    return this[model].update({
      where,
      data: { deletedAt: new Date() },
    });
  }
}
```

### 3.3 Transaction Management

```typescript
// common/decorators/transaction.decorator.ts
import { setTransaction } from './transaction.interceptor';

export function Transaction() {
  return function (
    target: any,
    propertyKey: string,
    descriptor: PropertyDescriptor,
  ) {
    setTransaction(target, propertyKey);
  };
}

// common/interceptors/transaction.interceptor.ts
export class TransactionInterceptor implements NestInterceptor {
  constructor(private prisma: PrismaService) {}

  async intercept(context: ExecutionContext, next: CallHandler): Promise<Observable<any>> {
    const isTransactional = getTransaction(context.getClass(), context.getHandler());
    
    if (!isTransactional) {
      return next.handle();
    }

    return this.prisma.$transaction(async (tx) => {
      // Set transaction context
      AsyncLocalStorage.getStore()?.set('transaction', tx);
      
      try {
        const result = await next.handle();
        return result;
      } catch (error) {
        throw error; // Transaction will rollback
      }
    });
  }
}
```

### 3.4 Query Optimization

**Indexing Strategy:**
```typescript
// Indexes defined in Prisma schema
model User {
  id            String    @id @default(cuid())
  email         String    @unique
  organizationId String
  // ... other fields

  @@index([organizationId])
  @@index([email])
  @@index([organizationId, email])
}

model Payment {
  id            String    @id @default(cuid())
  organizationId String
  tenantId      String
  status        PaymentStatus
  createdAt     DateTime  @default(now())
  // ... other fields

  @@index([organizationId])
  @@index([tenantId])
  @@index([status])
  @@index([organizationId, status])
  @@index([createdAt])
  @@index([organizationId, createdAt])
}
```

**Query Optimization Patterns:**
```typescript
// Use select to limit fields
const users = await this.prisma.user.findMany({
  select: {
    id: true,
    name: true,
    email: true,
  },
});

// Use include for relations (optimized with Prisma)
const userWithOrg = await this.prisma.user.findUnique({
  where: { id },
  include: {
    organization: true,
  },
});

// Use cursor-based pagination for large datasets
const users = await this.prisma.user.findMany({
  take: 50,
  cursor: { id: lastId },
  orderBy: { id: 'asc' },
});

// Use raw queries for complex aggregations
const result = await this.prisma.$queryRaw`
  SELECT 
    o.id,
    o.name,
    COUNT(DISTINCT p.id) as property_count,
    COUNT(DISTINCT t.id) as tenant_count
  FROM organizations o
  LEFT JOIN properties p ON p.organization_id = o.id
  LEFT JOIN units u ON u.property_id = p.id
  LEFT JOIN tenants t ON t.unit_id = u.id
  WHERE o.id = ${organizationId}
  GROUP BY o.id
`;
```

---

## 4. Caching Strategy

### 4.1 Cache Architecture

```typescript
// cache/cache.service.ts
import { Injectable } from '@nestjs/common';
import { Redis } from 'ioredis';

@Injectable()
export class CacheService {
  private redis: Redis;

  constructor() {
    this.redis = new Redis({
      host: process.env.REDIS_HOST,
      port: parseInt(process.env.REDIS_PORT),
      password: process.env.REDIS_PASSWORD,
    });
  }

  // Get with tenant prefix
  async get(organizationId: string, key: string): Promise<any> {
    const cacheKey = `${organizationId}:${key}`;
    const value = await this.redis.get(cacheKey);
    return value ? JSON.parse(value) : null;
  }

  // Set with tenant prefix and TTL
  async set(organizationId: string, key: string, value: any, ttl?: number): Promise<void> {
    const cacheKey = `${organizationId}:${key}`;
    const serialized = JSON.stringify(value);
    
    if (ttl) {
      await this.redis.setex(cacheKey, ttl, serialized);
    } else {
      await this.redis.set(cacheKey, serialized);
    }
  }

  // Delete with tenant prefix
  async delete(organizationId: string, key: string): Promise<void> {
    const cacheKey = `${organizationId}:${key}`;
    await this.redis.del(cacheKey);
  }

  // Invalidate all tenant cache
  async invalidateTenant(organizationId: string): Promise<void> {
    const keys = await this.redis.keys(`${organizationId}:*`);
    if (keys.length > 0) {
      await this.redis.del(...keys);
    }
  }
}
```

### 4.2 Cache Decorator

```typescript
// common/decorators/cache.decorator.ts
export function Cache(ttl: number = 3600) {
  return function (target: any, propertyKey: string, descriptor: PropertyDescriptor) {
    const originalMethod = descriptor.value;

    descriptor.value = async function (...args: any[]) {
      const cacheService = this.cacheService;
      const organizationId = this.organizationId;
      const cacheKey = `${target.constructor.name}:${propertyKey}:${JSON.stringify(args)}`;

      // Try cache first
      const cached = await cacheService.get(organizationId, cacheKey);
      if (cached) {
        return cached;
      }

      // Execute original method
      const result = await originalMethod.apply(this, args);

      // Cache result
      await cacheService.set(organizationId, cacheKey, result, ttl);

      return result;
    };

    return descriptor;
  };
}

// Usage
@Cache(300) // 5 minutes TTL
async getProperty(id: string) {
  return this.prisma.property.findUnique({ where: { id } });
}
```

### 4.3 Cache Invalidation

```typescript
// common/decorators/cache-invalidate.decorator.ts
export function CacheInvalidate(pattern: string) {
  return function (target: any, propertyKey: string, descriptor: PropertyDescriptor) {
    const originalMethod = descriptor.value;

    descriptor.value = async function (...args: any[]) {
      const cacheService = this.cacheService;
      const organizationId = this.organizationId;

      // Execute original method
      const result = await originalMethod.apply(this, args);

      // Invalidate matching cache keys
      const keys = await cacheService.redis.keys(`${organizationId}:${pattern}*`);
      if (keys.length > 0) {
        await cacheService.redis.del(...keys);
      }

      return result;
    };

    return descriptor;
  };
}

// Usage
@CacheInvalidate('property:*')
async updateProperty(id: string, data: UpdatePropertyDto) {
  return this.prisma.property.update({ where: { id }, data });
}
```

---

## 5. Queue Architecture

### 5.1 BullMQ Configuration

```typescript
// config/queue.config.ts
import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
import { ConfigService } from '@nestjs/config';

@Module({
  imports: [
    BullModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        redis: {
          host: configService.get<string>('REDIS_HOST'),
          port: configService.get<number>('REDIS_PORT'),
          password: configService.get<string>('REDIS_PASSWORD'),
        },
      }),
      inject: [ConfigService],
    }),
    BullModule.registerQueue(
      { name: 'payments' },
      { name: 'notifications' },
      { name: 'reports' },
      { name: 'maintenance' },
      { name: 'webhooks' },
    ),
  ],
  exports: [BullModule],
})
export class QueueConfigModule {}
```

### 5.2 Payment Queue Processor

```typescript
// jobs/payment.processor.ts
import { Processor, Process, OnQueueActive, OnQueueCompleted, OnQueueFailed } from '@nestjs/bull';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';

@Processor('payments')
export class PaymentProcessor {
  private readonly logger = new Logger(PaymentProcessor.name);

  @Process('process-payment')
  async handlePayment(job: Job<PaymentJobData>) {
    const { paymentId, provider, transactionId } = job.data;

    try {
      // Verify payment with provider
      const verified = await this.paymentService.verifyPayment(provider, transactionId);

      if (!verified) {
        throw new Error('Payment verification failed');
      }

      // Process payment in database transaction
      await this.prisma.$transaction(async (tx) => {
        // Update payment status
        const payment = await tx.payment.update({
          where: { id: paymentId },
          data: { status: 'COMPLETED' },
        });

        // Generate receipt
        const receipt = await tx.receipt.create({
          data: {
            paymentId: payment.id,
            organizationId: payment.organizationId,
            tenantId: payment.tenantId,
            amount: payment.amount,
            receiptNumber: await this.generateReceiptNumber(tx),
          },
        });

        // Update tenant balance
        await tx.tenant.update({
          where: { id: payment.tenantId },
          data: {
            balance: { decrement: payment.amount },
          },
        });

        // Enqueue notification
        await this.notificationService.enqueue({
          type: 'PAYMENT_CONFIRMATION',
          tenantId: payment.tenantId,
          organizationId: payment.organizationId,
          data: { receiptId: receipt.id },
        });
      });

      return { success: true };
    } catch (error) {
      this.logger.error(`Payment processing failed: ${error.message}`);
      throw error;
    }
  }

  @OnQueueActive()
  onActive(job: Job) {
    this.logger.debug(`Processing job ${job.id} of type ${job.name}`);
  }

  @OnQueueCompleted()
  onCompleted(job: Job, result: any) {
    this.logger.debug(`Completed job ${job.id} of type ${job.name}`);
  }

  @OnQueueFailed()
  onFailed(job: Job, error: Error) {
    this.logger.error(`Failed job ${job.id} of type ${job.name}: ${error.message}`);
  }
}
```

### 5.3 Notification Queue Processor

```typescript
// jobs/notification.sender.ts
import { Processor, Process } from '@nestjs/bull';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';

@Processor('notifications')
export class NotificationSender {
  private readonly logger = new Logger(NotificationSender.name);

  @Process('send-notification')
  async sendNotification(job: Job<NotificationJobData>) {
    const { type, channels, recipient, organizationId, data } = job.data;

    const results = [];

    // Send via each channel
    for (const channel of channels) {
      try {
        let result;

        switch (channel) {
          case 'SMS':
            result = await this.smsService.send(recipient.phone, data.message);
            break;
          case 'EMAIL':
            result = await this.emailService.send(recipient.email, data.subject, data.body);
            break;
          case 'WHATSAPP':
            result = await this.whatsappService.send(recipient.phone, data.message);
            break;
          case 'PUSH':
            result = await this.pushService.send(recipient.deviceToken, data);
            break;
        }

        results.push({ channel, success: true, result });
      } catch (error) {
        this.logger.error(`Failed to send ${channel} notification: ${error.message}`);
        results.push({ channel, success: false, error: error.message });
      }
    }

    // Update notification record
    await this.prisma.notification.update({
      where: { id: data.notificationId },
      data: {
        status: results.every(r => r.success) ? 'DELIVERED' : 'PARTIALLY_DELIVERED',
        deliveryResults: results,
      },
    });

    return results;
  }
}
```

### 5.4 Report Queue Processor

```typescript
// jobs/report.generator.ts
import { Processor, Process } from '@nestjs/bull';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';

@Processor('reports')
export class ReportGenerator {
  private readonly logger = new Logger(ReportGenerator.name);

  @Process('generate-report')
  async generateReport(job: Job<ReportJobData>) {
    const { reportId, type, filters, format, organizationId } = job.data;

    try {
      // Generate report data
      const data = await this.reportsService.generateData(type, filters, organizationId);

      // Export to requested format
      let fileUrl;
      switch (format) {
        case 'PDF':
          fileUrl = await this.exportToPdf(data, type, organizationId);
          break;
        case 'EXCEL':
          fileUrl = await this.exportToExcel(data, type, organizationId);
          break;
        case 'CSV':
          fileUrl = await this.exportToCsv(data, type, organizationId);
          break;
      }

      // Update report record
      await this.prisma.report.update({
        where: { id: reportId },
        data: {
          status: 'COMPLETED',
          fileUrl,
          completedAt: new Date(),
        },
      });

      // Notify user
      await this.notificationService.enqueue({
        type: 'REPORT_READY',
        organizationId,
        userId: job.data.userId,
        data: { reportId, fileUrl },
      });

      return { success: true, fileUrl };
    } catch (error) {
      this.logger.error(`Report generation failed: ${error.message}`);
      
      // Update report record
      await this.prisma.report.update({
        where: { id: reportId },
        data: {
          status: 'FAILED',
          error: error.message,
        },
      });

      throw error;
    }
  }
}
```

---

## 6. API Design Patterns

### 6.1 Controller Structure

```typescript
// properties/properties.controller.ts
import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { PropertiesService } from './properties.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { OrganizationGuard } from '../common/guards/organization.guard';
import { PermissionGuard } from '../common/guards/permission.guard';
import { RequirePermissions } from '../common/decorators/permissions.decorator';

@ApiTags('Properties')
@Controller('properties')
@UseGuards(JwtAuthGuard, OrganizationGuard, PermissionGuard)
@ApiBearerAuth()
export class PropertiesController {
  constructor(private readonly propertiesService: PropertiesService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new property' })
  @ApiResponse({ status: 201, description: 'Property created successfully' })
  @RequirePermissions('property:create')
  async create(@Body() createPropertyDto: CreatePropertyDto) {
    return this.propertiesService.create(createPropertyDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all properties' })
  @ApiResponse({ status: 200, description: 'Properties retrieved successfully' })
  @RequirePermissions('property:read')
  async findAll(@Query() query: PropertyQueryDto) {
    return this.propertiesService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a property by ID' })
  @ApiResponse({ status: 200, description: 'Property retrieved successfully' })
  @RequirePermissions('property:read')
  async findOne(@Param('id') id: string) {
    return this.propertiesService.findOne(id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a property' })
  @ApiResponse({ status: 200, description: 'Property updated successfully' })
  @RequirePermissions('property:update')
  async update(@Param('id') id: string, @Body() updatePropertyDto: UpdatePropertyDto) {
    return this.propertiesService.update(id, updatePropertyDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a property' })
  @ApiResponse({ status: 200, description: 'Property deleted successfully' })
  @RequirePermissions('property:delete')
  async remove(@Param('id') id: string) {
    return this.propertiesService.remove(id);
  }
}
```

### 6.2 DTO Validation

```typescript
// properties/dto/create-property.dto.ts
import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsEnum, IsOptional, ValidateNested, IsArray } from 'class-validator';
import { Type } from 'class-transformer';

export class CreatePropertyDto {
  @ApiProperty({ example: 'Sunset Apartments' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: '123 Main Street, Nairobi' })
  @IsString()
  @IsNotEmpty()
  address: string;

  @ApiProperty({ enum: ['RESIDENTIAL', 'COMMERCIAL', 'MIXED'] })
  @IsEnum(['RESIDENTIAL', 'COMMERCIAL', 'MIXED'])
  type: PropertyType;

  @ApiProperty({ example: 'KE' })
  @IsString()
  @IsNotEmpty()
  country: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @ValidateNested()
  @Type(() => CreateBuildingDto)
  buildings?: CreateBuildingDto[];
}

export class CreateBuildingDto {
  @ApiProperty({ example: 'Building A' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 5 })
  @IsOptional()
  floors?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @ValidateNested()
  @Type(() => CreateUnitDto)
  units?: CreateUnitDto[];
}
```

### 6.3 Response Interceptor

```typescript
// common/interceptors/response.interceptor.ts
import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface Response<T> {
  success: boolean;
  data: T;
  message?: string;
  timestamp: string;
}

@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<T, Response<T>> {
  intercept(context: ExecutionContext, next: CallHandler): Observable<Response<T>> {
    return next.handle().pipe(
      map(data => ({
        success: true,
        data,
        timestamp: new Date().toISOString(),
      })),
    );
  }
}
```

### 6.4 Error Handling

```typescript
// common/filters/http-exception.filter.ts
import { ExceptionFilter, Catch, ArgumentsHost, HttpException, HttpStatus } from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let errors: any[] = [];

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();
      
      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
      } else if (typeof exceptionResponse === 'object') {
        message = (exceptionResponse as any).message || message;
        errors = (exceptionResponse as any).errors || [];
      }
    }

    response.status(status).json({
      success: false,
      message,
      errors,
      timestamp: new Date().toISOString(),
      path: request.url,
    });
  }
}
```

---

## 7. Security Implementation

### 7.1 Tenant Context Middleware

```typescript
// common/middlewares/tenant-context.middleware.ts
import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { AsyncLocalStorage } from 'async_hooks';

export interface TenantContext {
  organizationId: string;
  userId: string;
  userRole: string;
}

export const tenantContext = new AsyncLocalStorage<TenantContext>();

@Injectable()
export class TenantContextMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    const organizationId = req.headers['x-organization-id'] as string;
    const userId = req.user?.id;
    const userRole = req.user?.role;

    if (organizationId) {
      tenantContext.run({ organizationId, userId, userRole }, () => {
        next();
      });
    } else {
      next();
    }
  }
}
```

### 7.2 Organization Guard

```typescript
// common/guards/organization.guard.ts
import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { tenantContext } from '../middlewares/tenant-context.middleware';

@Injectable()
export class OrganizationGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;
    const organizationId = request.headers['x-organization-id'];

    // Super admin can access any organization
    if (user.role === 'SUPER_ADMIN') {
      return true;
    }

    // Regular users must belong to the organization
    if (user.organizationId !== organizationId) {
      return false;
    }

    // Store tenant context
    tenantContext.enterWith({
      organizationId,
      userId: user.id,
      userRole: user.role,
    });

    return true;
  }
}
```

### 7.3 Permission Guard

```typescript
// common/guards/permission.guard.ts
import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RequirePermissions } from '../decorators/permissions.decorator';

@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredPermissions = this.reflector.get<string[]>(
      RequirePermissions,
      context.getHandler(),
    );

    if (!requiredPermissions) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    // Check if user has all required permissions
    const userPermissions = await this.getUserPermissions(user.id, user.organizationId);
    
    return requiredPermissions.every(permission => 
      userPermissions.includes(permission)
    );
  }

  private async getUserPermissions(userId: string, organizationId: string): Promise<string[]> {
    // Fetch user permissions from database
    // This should be cached
    return [];
  }
}
```

### 7.4 Rate Limiting

```typescript
// common/guards/throttle.guard.ts
import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { ThrottlerGuard as BaseThrottlerGuard } from '@nestjs/throttler';

@Injectable()
export class ThrottleGuard extends BaseThrottlerGuard {
  protected getTracker(req: Record<string, any>): string {
    // Rate limit per tenant + user combination
    const organizationId = req.headers['x-organization-id'];
    const userId = req.user?.id;
    return `${organizationId}:${userId}:${req.ip}`;
  }
}
```

---

## 8. WebSocket Architecture

### 8.1 WebSocket Gateway

```typescript
// websockets/notifications.gateway.ts
import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
  namespace: '/notifications',
})
export class NotificationsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private userSockets = new Map<string, Set<string>>();

  handleConnection(client: Socket) {
    const userId = client.handshake.auth.userId;
    const organizationId = client.handshake.auth.organizationId;

    if (!userId || !organizationId) {
      client.disconnect();
      return;
    }

    // Join organization room
    client.join(`org:${organizationId}`);

    // Join user room
    client.join(`user:${userId}`);

    // Track socket
    if (!this.userSockets.has(userId)) {
      this.userSockets.set(userId, new Set());
    }
    this.userSockets.get(userId).add(client.id);
  }

  handleDisconnect(client: Socket) {
    const userId = client.handshake.auth.userId;

    if (userId && this.userSockets.has(userId)) {
      this.userSockets.get(userId).delete(client.id);
      
      if (this.userSockets.get(userId).size === 0) {
        this.userSockets.delete(userId);
      }
    }
  }

  // Send notification to specific user
  sendToUser(userId: string, notification: any) {
    this.server.to(`user:${userId}`).emit('notification', notification);
  }

  // Send notification to organization
  sendToOrganization(organizationId: string, notification: any) {
    this.server.to(`org:${organizationId}`).emit('notification', notification);
  }
}
```

---

## 9. File Upload Architecture

### 9.1 File Upload Service

```typescript
// files/file-upload.service.ts
import { Injectable } from '@nestjs/common';
import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

@Injectable()
export class FileUploadService {
  private s3Client: S3Client;

  constructor() {
    this.s3Client = new S3Client({
      region: process.env.AWS_REGION,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      },
    });
  }

  async uploadFile(
    organizationId: string,
    file: Express.Multer.File,
    folder: string,
  ): Promise<string> {
    const key = `${organizationId}/${folder}/${Date.now()}-${file.originalname}`;

    const command = new PutObjectCommand({
      Bucket: process.env.S3_BUCKET,
      Key: key,
      Body: file.buffer,
      ContentType: file.mimetype,
    });

    await this.s3Client.send(command);

    return key;
  }

  async getPresignedUrl(key: string, expiresIn: number = 3600): Promise<string> {
    const command = new GetObjectCommand({
      Bucket: process.env.S3_BUCKET,
      Key: key,
    });

    return getSignedUrl(this.s3Client, command, { expiresIn });
  }

  async deleteFile(key: string): Promise<void> {
    const command = new DeleteObjectCommand({
      Bucket: process.env.S3_BUCKET,
      Key: key,
    });

    await this.s3Client.send(command);
  }
}
```

### 9.2 File Validation

```typescript
// files/pipes/file-validation.pipe.ts
import { PipeTransform, Injectable, BadRequestException } from '@nestjs/common';
import { extname } from 'path';

@Injectable()
export class FileValidationPipe implements PipeTransform {
  constructor(
    private allowedExtensions: string[] = ['.jpg', '.jpeg', '.png', '.pdf'],
    private maxSize: number = 5 * 1024 * 1024, // 5MB
  ) {}

  transform(file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('No file provided');
    }

    const extension = extname(file.originalname).toLowerCase();

    if (!this.allowedExtensions.includes(extension)) {
      throw new BadRequestException(
        `Invalid file extension. Allowed: ${this.allowedExtensions.join(', ')}`,
      );
    }

    if (file.size > this.maxSize) {
      throw new BadRequestException(
        `File size exceeds maximum allowed size of ${this.maxSize / 1024 / 1024}MB`,
      );
    }

    return file;
  }
}
```

---

## 10. Logging Architecture

### 10.1 Structured Logging

```typescript
// common/logger/custom-logger.service.ts
import { Injectable, LoggerService, Scope } from '@nestjs/common/logger';
import { AsyncLocalStorage } from 'async_hooks';

@Injectable({ scope: Scope.TRANSIENT })
export class CustomLogger implements LoggerService {
  private context?: string;

  setContext(context: string) {
    this.context = context;
  }

  log(message: any, ...optionalParams: any[]) {
    this.printMessage(message, 'LOG', optionalParams);
  }

  error(message: any, ...optionalParams: any[]) {
    this.printMessage(message, 'ERROR', optionalParams);
  }

  warn(message: any, ...optionalParams: any[]) {
    this.printMessage(message, 'WARN', optionalParams);
  }

  debug(message: any, ...optionalParams: any[]) {
    this.printMessage(message, 'DEBUG', optionalParams);
  }

  verbose(message: any, ...optionalParams: any[]) {
    this.printMessage(message, 'VERBOSE', optionalParams);
  }

  private printMessage(message: any, level: string, optionalParams: any[]) {
    const tenantContext = tenantContext.getStore();
    const logEntry = {
      timestamp: new Date().toISOString(),
      level,
      context: this.context,
      organizationId: tenantContext?.organizationId,
      userId: tenantContext?.userId,
      message,
      ...optionalParams,
    };

    console.log(JSON.stringify(logEntry));
  }
}
```

---

## 11. Testing Architecture

### 11.1 Unit Testing

```typescript
// properties/properties.service.spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { PropertiesService } from './properties.service';
import { PrismaService } from '../database/prisma.service';
import { CacheService } from '../cache/cache.service';

describe('PropertiesService', () => {
  let service: PropertiesService;
  let prisma: PrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PropertiesService,
        {
          provide: PrismaService,
          useValue: {
            property: {
              create: jest.fn(),
              findMany: jest.fn(),
              findUnique: jest.fn(),
              update: jest.fn(),
              delete: jest.fn(),
            },
          },
        },
        {
          provide: CacheService,
          useValue: {
            get: jest.fn(),
            set: jest.fn(),
            delete: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<PropertiesService>(PropertiesService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should create a property', async () => {
    const createPropertyDto = {
      name: 'Test Property',
      address: '123 Test St',
      type: 'RESIDENTIAL',
      country: 'KE',
      organizationId: 'org-123',
    };

    const expectedResult = {
      id: 'prop-123',
      ...createPropertyDto,
    };

    jest.spyOn(prisma.property, 'create').mockResolvedValue(expectedResult);

    const result = await service.create(createPropertyDto);

    expect(result).toEqual(expectedResult);
    expect(prisma.property.create).toHaveBeenCalledWith({
      data: createPropertyDto,
    });
  });
});
```

### 11.2 Integration Testing

```typescript
// properties/properties.controller.e2e-spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../app.module';

describe('PropertiesController (e2e)', () => {
  let app: INestApplication;
  let authToken: string;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    // Login to get auth token
    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'test@example.com', password: 'password' });

    authToken = loginResponse.body.data.accessToken;
  });

  it('/properties (POST)', () => {
    return request(app.getHttpServer())
      .post('/properties')
      .set('Authorization', `Bearer ${authToken}`)
      .set('x-organization-id', 'org-123')
      .send({
        name: 'Test Property',
        address: '123 Test St',
        type: 'RESIDENTIAL',
        country: 'KE',
      })
      .expect(201);
  });

  it('/properties (GET)', () => {
    return request(app.getHttpServer())
      .get('/properties')
      .set('Authorization', `Bearer ${authToken}`)
      .set('x-organization-id', 'org-123')
      .expect(200);
  });

  afterAll(async () => {
    await app.close();
  });
});
```

---

## 12. Performance Optimization

### 12.1 Database Connection Pooling

```typescript
// database/connection-pool.service.ts
import { Injectable, OnModuleInit } from '@nestjs/common';
import { Pool } from 'pg';

@Injectable()
export class ConnectionPoolService implements OnModuleInit {
  private pool: Pool;

  async onModuleInit() {
    this.pool = new Pool({
      host: process.env.DB_HOST,
      port: parseInt(process.env.DB_PORT),
      database: process.env.DB_NAME,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      max: 20, // Maximum pool size
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    });
  }

  async query(text: string, params?: any[]) {
    const start = Date.now();
    const res = await this.pool.query(text, params);
    const duration = Date.now() - start;
    
    // Log slow queries
    if (duration > 100) {
      console.warn(`Slow query (${duration}ms): ${text}`);
    }

    return res;
  }
}

### 12.2 Query Batching

```typescript
// Use Prisma's batch operations
async createMultipleProperties(data: CreatePropertyDto[]) {
  return this.prisma.$transaction(
    data.map(item => 
      this.prisma.property.create({ data: item })
    )
  );
}
```

### 12.3 Pagination

```typescript
// common/dto/pagination.dto.ts
export class PaginationDto {
  @IsOptional()
  @Type(() => Number)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  limit?: number = 10;

  get skip(): number {
    return (this.page - 1) * this.limit;
  }
}

// Usage in service
async findAll(query: PropertyQueryDto & PaginationDto) {
  const { skip, limit } = query;
  
  const [data, total] = await Promise.all([
    this.prisma.property.findMany({
      skip,
      take: limit,
      where: this.buildWhereClause(query),
    }),
    this.prisma.property.count({ where: this.buildWhereClause(query) }),
  ]);

  return {
    data,
    meta: {
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.ceil(total / limit),
    },
  };
}
```

---

## 13. Conclusion

This low-level architecture provides detailed implementation guidance for the Rental Property Management SaaS Platform. The design emphasizes:

- **Modularity:** Clear module boundaries for maintainability
- **Scalability:** Caching, queuing, and optimization strategies
- **Security:** Multi-tenant isolation, RBAC, and validation
- **Performance:** Connection pooling, query optimization, and pagination
- **Testability:** Comprehensive testing strategies
- **Observability:** Structured logging and monitoring

The architecture is designed to support the platform's growth from 10 landlords to 100,000+ landlords while maintaining code quality and operational excellence.

---

## Approval

**Lead Architect:** _________________  
**Tech Lead:** _________________  
**Date:** _________________
