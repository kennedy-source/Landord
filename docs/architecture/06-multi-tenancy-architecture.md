# Multi-Tenancy Architecture
## Rental Property Management SaaS Platform

**Version:** 1.0  
**Date:** June 25, 2026  
**Status:** Draft  
**Document ID:** MT-ARCH-001

---

## 1. Multi-Tenancy Overview

### 1.1 Multi-Tenancy Strategy

**Approach:** Shared Database, Shared Schema with Row-Level Security (RLS)

**Rationale:**
- **Cost-Effective:** Single database instance for all tenants
- **Easier Maintenance:** Single schema to manage
- **Good Performance:** PostgreSQL handles 100K+ tenants efficiently
- **Strong Isolation:** RLS provides database-level tenant isolation
- **Cross-Tenant Analytics:** Easier to aggregate data across tenants

### 1.2 Tenant Isolation Requirements

- **Data Isolation:** One landlord must never access another landlord's data
- **Resource Isolation:** Per-tenant resource limits (API rate, storage, etc.)
- **Security Isolation:** Tenant-specific encryption keys (optional for enterprise)
- **Performance Isolation:** Prevent noisy neighbor problems

---

## 2. Tenant Context

### 2.1 Tenant Identification

**Tenant Identification Methods:**
1. **Organization ID:** From JWT token claims
2. **Subdomain:** `org1.rentalplatform.com`
3. **Header:** `X-Organization-ID` header
4. **Path:** `/api/org1/...`

**Primary Method:** Organization ID from JWT token

### 2.2 Tenant Context Injection

```typescript
// common/middlewares/tenant-context.middleware.ts
import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { AsyncLocalStorage } from 'async_hooks';

export interface TenantContext {
  organizationId: string;
  userId: string;
  userRole: string;
  permissions: string[];
}

export const tenantContext = new AsyncLocalStorage<TenantContext>();

@Injectable()
export class TenantContextMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    const organizationId = req.user?.organizationId;
    const userId = req.user?.id;
    const userRole = req.user?.role;
    const permissions = req.user?.permissions || [];

    if (!organizationId) {
      return res.status(400).json({ error: 'Organization ID required' });
    }

    // Set tenant context
    tenantContext.run({ organizationId, userId, userRole, permissions }, () => {
      // Set database tenant context
      this.setDatabaseContext(organizationId);
      
      next();
    });
  }

  private setDatabaseContext(organizationId: string): void {
    // This will be used by Prisma to automatically filter queries
    AsyncLocalStorage.getStore()?.set('organizationId', organizationId);
  }
}
```

### 2.3 Tenant Context Usage

```typescript
// Example service using tenant context
@Injectable()
export class PropertiesService {
  constructor(private prisma: PrismaService) {}

  async findAll(query: PropertyQueryDto) {
    const context = tenantContext.getStore();
    const organizationId = context?.organizationId;

    // Prisma automatically filters by organizationId
    return this.prisma.property.findMany({
      where: {
        organizationId, // Automatically injected
        ...this.buildWhereClause(query),
      },
    });
  }
}
```

---

## 3. Database-Level Isolation

### 3.1 Row-Level Security (RLS)

**RLS Policies:**

```sql
-- Enable RLS on all tables
ALTER TABLE properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;

-- Create RLS policy for properties
CREATE POLICY tenant_isolation_properties ON properties
  FOR ALL
  USING (organization_id = current_setting('app.current_tenant_id')::uuid);

-- Create RLS policy for tenants
CREATE POLICY tenant_isolation_tenants ON tenants
  FOR ALL
  USING (organization_id = current_setting('app.current_tenant_id')::uuid);

-- Create RLS policy for payments
CREATE POLICY tenant_isolation_payments ON payments
  FOR ALL
  USING (organization_id = current_setting('app.current_tenant_id')::uuid);

-- Super admin bypass
CREATE POLICY super_admin_bypass ON properties
  FOR ALL
  TO super_admin_role
  USING (true);
```

### 3.2 Tenant Context Function

```sql
-- Function to set tenant context
CREATE OR REPLACE FUNCTION set_tenant_context(org_id uuid)
RETURNS void AS $$
BEGIN
  PERFORM set_config('app.current_tenant_id', org_id::text, false);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get tenant context
CREATE OR REPLACE FUNCTION get_tenant_context()
RETURNS uuid AS $$
BEGIN
  RETURN current_setting('app.current_tenant_id', true)::uuid;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

### 3.3 Prisma Middleware for RLS

```typescript
// database/prisma.middleware.ts
import { Prisma } from '@prisma/client';

export const tenantMiddleware: Prisma.Middleware = async (params, next) => {
  const context = tenantContext.getStore();
  const organizationId = context?.organizationId;

  if (organizationId) {
    // Set tenant context before query execution
    await prisma.$executeRaw`SELECT set_tenant_context(${organizationId}::uuid)`;
  }

  const result = await next(params);

  return result;
};
```

---

## 4. Application-Level Isolation

### 4.1 Organization Guard

```typescript
// common/guards/organization.guard.ts
import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';

@Injectable()
export class OrganizationGuard implements CanActivate {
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

    return true;
  }
}
```

### 4.2 Prisma Query Interceptor

```typescript
// common/interceptors/tenant-query.interceptor.ts
import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

@Injectable()
export class TenantQueryInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const organizationId = request.user?.organizationId;

    // Automatically add organizationId to query parameters
    if (organizationId && request.query) {
      request.query.organizationId = organizationId;
    }

    return next.handle();
  }
}
```

---

## 5. Resource Isolation

### 5.1 Per-Tenant Resource Limits

**Resource Types:**
- **API Rate Limits:** Per-tenant rate limiting
- **Storage Quotas:** Per-tenant storage limits
- **Feature Limits:** Per-tenant feature access
- **Unit Limits:** Per-tenant unit limits (based on subscription)

### 5.2 Rate Limiting per Tenant

```typescript
// common/guards/tenant-rate-limit.guard.ts
import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { InjectRedis } from '@nestjs-modules/ioredis';
import Redis from 'ioredis';

@Injectable()
export class TenantRateLimitGuard implements CanActivate {
  constructor(@InjectRedis() private redis: Redis) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const organizationId = request.user?.organizationId;
    const userId = request.user?.id;

    // Get tenant subscription plan
    const subscription = await this.getSubscription(organizationId);
    const limit = this.getRateLimit(subscription.plan);

    // Check rate limit
    const key = `rate_limit:${organizationId}:${userId}`;
    const current = await this.redis.incr(key);
    
    if (current === 1) {
      await this.redis.expire(key, 60); // 1 minute window
    }

    return current <= limit;
  }

  private getRateLimit(plan: SubscriptionPlan): number {
    const limits = {
      FREE: 100,
      STARTER: 1000,
      PROFESSIONAL: 5000,
      ENTERPRISE: 10000,
    };
    return limits[plan] || 100;
  }
}
```

### 5.3 Storage Quotas

```typescript
// files/services/quota.service.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class QuotaService {
  constructor(private prisma: PrismaService) {}

  async checkStorageQuota(organizationId: string, fileSize: number): Promise<boolean> {
    const subscription = await this.prisma.subscription.findUnique({
      where: { organizationId },
      select: { plan: true },
    });

    const currentUsage = await this.getCurrentStorageUsage(organizationId);
    const limit = this.getStorageLimit(subscription.plan);

    return (currentUsage + fileSize) <= limit;
  }

  private getStorageLimit(plan: SubscriptionPlan): number {
    const limits = {
      FREE: 5 * 1024 * 1024 * 1024, // 5 GB
      STARTER: 50 * 1024 * 1024 * 1024, // 50 GB
      PROFESSIONAL: 500 * 1024 * 1024 * 1024, // 500 GB
      ENTERPRISE: 5 * 1024 * 1024 * 1024 * 1024, // 5 TB
    };
    return limits[plan] || 5 * 1024 * 1024 * 1024;
  }

  private async getCurrentStorageUsage(organizationId: string): Promise<number> {
    const documents = await this.prisma.document.findMany({
      where: { organizationId },
      select: { fileSize: true },
    });

    return documents.reduce((sum, doc) => sum + doc.fileSize, 0);
  }
}
```

---

## 6. Cache Isolation

### 6.1 Cache Key Prefixing

```typescript
// cache/cache.service.ts
import { Injectable } from '@nestjs/common';
import { Redis } from 'ioredis';

@Injectable()
export class CacheService {
  private redis: Redis;

  async get(organizationId: string, key: string): Promise<any> {
    const cacheKey = `${organizationId}:${key}`;
    const value = await this.redis.get(cacheKey);
    return value ? JSON.parse(value) : null;
  }

  async set(organizationId: string, key: string, value: any, ttl?: number): Promise<void> {
    const cacheKey = `${organizationId}:${key}`;
    const serialized = JSON.stringify(value);
    
    if (ttl) {
      await this.redis.setex(cacheKey, ttl, serialized);
    } else {
      await this.redis.set(cacheKey, serialized);
    }
  }

  async delete(organizationId: string, key: string): Promise<void> {
    const cacheKey = `${organizationId}:${key}`;
    await this.redis.del(cacheKey);
  }

  async invalidateTenant(organizationId: string): Promise<void> {
    const keys = await this.redis.keys(`${organizationId}:*`);
    if (keys.length > 0) {
      await this.redis.del(...keys);
    }
  }
}
```

### 6.2 Queue Isolation

```typescript
// jobs/queue.service.ts
import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bullmq';

@Injectable()
export class QueueService {
  constructor(
    @InjectQueue('notifications') private notificationQueue: Queue,
  ) {}

  async enqueueNotification(data: NotificationJobData) {
    // Add organization ID to job data for isolation
    await this.notificationQueue.add('send-notification', {
      ...data,
      organizationId: data.organizationId,
    });
  }
}
```

---

## 7. Data Ownership Validation

### 7.1 Data Ownership Check

```typescript
// common/services/data-ownership.service.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class DataOwnershipService {
  constructor(private prisma: PrismaService) {}

  async validateOwnership(
    entityType: string,
    entityId: string,
    organizationId: string,
  ): Promise<boolean> {
    switch (entityType) {
      case 'property':
        const property = await this.prisma.property.findUnique({
          where: { id: entityId },
          select: { organizationId: true },
        });
        return property?.organizationId === organizationId;

      case 'tenant':
        const tenant = await this.prisma.tenant.findUnique({
          where: { id: entityId },
          select: { organizationId: true },
        });
        return tenant?.organizationId === organizationId;

      case 'payment':
        const payment = await this.prisma.payment.findUnique({
          where: { id: entityId },
          select: { organizationId: true },
        });
        return payment?.organizationId === organizationId;

      default:
        return false;
    }
  }
}
```

### 7.2 Ownership Guard

```typescript
// common/guards/ownership.guard.ts
import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { DataOwnershipService } from '../services/data-ownership.service';

@Injectable()
export class OwnershipGuard implements CanActivate {
  constructor(private ownershipService: DataOwnershipService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const organizationId = request.user?.organizationId;
    const entityId = request.params.id;
    const entityType = this.getEntityType(request.route.path);

    if (!entityId || !entityType) {
      return true; // No ownership check needed
    }

    return this.ownershipService.validateOwnership(entityType, entityId, organizationId);
  }

  private getEntityType(path: string): string {
    const match = path.match(/\/(\w+)\/\w+/);
    return match ? match[1] : null;
  }
}
```

---

## 8. Tenant Onboarding

### 8.1 Organization Creation

```typescript
// organizations/organizations.service.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class OrganizationsService {
  constructor(private prisma: PrismaService) {}

  async createOrganization(data: CreateOrganizationDto): Promise<Organization> {
    return this.prisma.$transaction(async (tx) => {
      // Create organization
      const organization = await tx.organization.create({
        data: {
          name: data.name,
          slug: this.generateSlug(data.name),
          email: data.email,
          country: data.country,
          subscriptionId: await this.createDefaultSubscription(tx),
        },
      });

      // Create default roles
      await this.createDefaultRoles(tx, organization.id);

      // Create admin user
      await this.createAdminUser(tx, organization.id, data.admin);

      return organization;
    });
  }

  private generateSlug(name: string): string {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }

  private async createDefaultSubscription(tx: PrismaClient): Promise<string> {
    const subscription = await tx.subscription.create({
      data: {
        plan: 'FREE',
        status: 'ACTIVE',
        unitLimit: 5,
        featureLimit: {},
      },
    });
    return subscription.id;
  }

  private async createDefaultRoles(tx: PrismaClient, organizationId: string): Promise<void> {
    const roles = [
      { name: 'Landlord', permissions: LANDLORD_PERMISSIONS },
      { name: 'Property Manager', permissions: PROPERTY_MANAGER_PERMISSIONS },
      { name: 'Accountant', permissions: ACCOUNTANT_PERMISSIONS },
      { name: 'Caretaker', permissions: CARETAKER_PERMISSIONS },
    ];

    for (const role of roles) {
      await tx.role.create({
        data: {
          name: role.name,
          permissions: role.permissions,
          organizationId,
        },
      });
    }
  }

  private async createAdminUser(
    tx: PrismaClient,
    organizationId: string,
    admin: CreateAdminDto,
  ): Promise<void> {
    const passwordHash = await bcrypt.hash(admin.password, 12);

    await tx.user.create({
      data: {
        email: admin.email,
        passwordHash,
        firstName: admin.firstName,
        lastName: admin.lastName,
        organizationId,
        role: 'LANDLORD',
        permissions: LANDLORD_PERMISSIONS,
      },
    });
  }
}
```

---

## 9. Tenant Data Export

### 9.1 Data Export Service

```typescript
// organizations/data-export.service.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class DataExportService {
  constructor(private prisma: PrismaService) {}

  async exportTenantData(organizationId: string): Promise<any> {
    const [
      properties,
      tenants,
      leases,
      payments,
      invoices,
      expenses,
      maintenanceRequests,
    ] = await Promise.all([
      this.prisma.property.findMany({ where: { organizationId } }),
      this.prisma.tenant.findMany({ where: { organizationId } }),
      this.prisma.lease.findMany({ where: { organizationId } }),
      this.prisma.payment.findMany({ where: { organizationId } }),
      this.prisma.invoice.findMany({ where: { organizationId } }),
      this.prisma.expense.findMany({ where: { organizationId } }),
      this.prisma.maintenanceRequest.findMany({ where: { organizationId } }),
    ]);

    return {
      properties,
      tenants,
      leases,
      payments,
      invoices,
      expenses,
      maintenanceRequests,
      exportedAt: new Date(),
    };
  }
}
```

---

## 10. Tenant Data Deletion

### 10.1 Data Deletion Service

```typescript
// organizations/data-deletion.service.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class DataDeletionService {
  constructor(private prisma: PrismaService) {}

  async deleteTenantData(organizationId: string): Promise<void> {
    return this.prisma.$transaction(async (tx) => {
      // Delete in reverse dependency order
      await tx.auditLog.deleteMany({ where: { organizationId } });
      await tx.notification.deleteMany({ where: { organizationId } });
      await tx.document.deleteMany({ where: { organizationId } });
      await tx.maintenanceRequest.deleteMany({ where: { organizationId } });
      await tx.expense.deleteMany({ where: { organizationId } });
      await tx.receipt.deleteMany({ where: { organizationId } });
      await tx.payment.deleteMany({ where: { organizationId } });
      await tx.invoice.deleteMany({ where: { organizationId } });
      await tx.lease.deleteMany({ where: { organizationId } });
      await tx.tenant.deleteMany({ where: { organizationId } });
      await tx.unit.deleteMany({ where: { organizationId } });
      await tx.building.deleteMany({ where: { organizationId } });
      await tx.property.deleteMany({ where: { organizationId } });
      await tx.user.deleteMany({ where: { organizationId } });
      await tx.subscription.deleteMany({ where: { organizationId } });
      await tx.organization.delete({ where: { id: organizationId } });
    });
  }
}
```

---

## 11. Multi-Tenancy Best Practices

### 11.1 Database Best Practices

- **Always include organization_id** in every table
- **Use RLS policies** for database-level isolation
- **Index organization_id** for query performance
- **Use transactions** for cross-table operations
- **Validate ownership** before updates/deletes

### 11.2 Application Best Practices

- **Inject tenant context** on every request
- **Validate tenant access** on every operation
- **Use tenant-specific cache keys**
- **Implement per-tenant rate limiting**
- **Log tenant ID** in all logs

### 11.3 Security Best Practices

- **Never trust client-provided tenant ID**
- **Always validate tenant membership**
- **Use tenant-specific encryption keys** for enterprise
- **Implement audit logging** for cross-tenant access attempts
- **Regular security audits** for tenant isolation

---

## 12. Conclusion

This multi-tenancy architecture provides robust tenant isolation for the Rental Property Management SaaS Platform. The design ensures:

- **Data Isolation:** Complete data separation between tenants
- **Resource Isolation:** Per-tenant resource limits
- **Security:** Database-level and application-level isolation
- **Scalability:** Supports 100,000+ tenants
- **Compliance:** Data residency and privacy controls

The architecture is designed to scale while maintaining strict tenant isolation and security.

---

## Approval

**System Architect:** _________________  
**CTO:** _________________  
**Date:** _________________
