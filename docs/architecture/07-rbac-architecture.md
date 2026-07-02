# RBAC and Permissions Architecture
## Rental Property Management SaaS Platform

**Version:** 1.0  
**Date:** June 25, 2026  
**Status:** Draft  
**Document ID:** RBAC-ARCH-001

---

## 1. RBAC Overview

### 1.1 RBAC Strategy

**Approach:** Role-Based Access Control (RBAC) with Granular Permissions

**Components:**
- **Roles:** Predefined roles (Super Admin, Landlord, Property Manager, etc.)
- **Permissions:** Granular permissions (property:create, payment:read, etc.)
- **Role Assignments:** Users assigned to roles within organizations
- **Permission Checks:** Every operation checks required permissions

### 1.2 User Roles

1. **Super Admin:** Full platform access
2. **Landlord:** Full organization access
3. **Property Manager:** Assigned properties access
4. **Accountant:** Financial access only
5. **Caretaker:** Maintenance access only
6. **Tenant:** Own data access only
7. **Support Agent:** Read-only platform access

---

## 2. Permission Design

### 2.1 Permission Structure

**Permission Format:** `resource:action`

**Examples:**
- `property:create` - Create properties
- `property:read` - View properties
- `property:update` - Edit properties
- `property:delete` - Delete properties
- `payment:create` - Create payments
- `payment:read` - View payments
- `payment:delete` - Delete payments

### 2.2 Permission Categories

**Property Permissions:**
- `property:create`
- `property:read`
- `property:update`
- `property:delete`
- `property:manage_amenities`

**Tenant Permissions:**
- `tenant:create`
- `tenant:read`
- `tenant:update`
- `tenant:delete`
- `tenant:view_balance`

**Lease Permissions:**
- `lease:create`
- `lease:read`
- `lease:update`
- `lease:delete`
- `lease:renew`

**Financial Permissions:**
- `invoice:create`
- `invoice:read`
- `invoice:update`
- `invoice:delete`
- `payment:create`
- `payment:read`
- `payment:delete`
- `payment:refund`
- `receipt:read`
- `expense:create`
- `expense:read`
- `expense:update`
- `expense:delete`

**Maintenance Permissions:**
- `maintenance:create`
- `maintenance:read`
- `maintenance:update`
- `maintenance:delete`
- `maintenance:assign`

**Report Permissions:**
- `report:generate`
- `report:read`
- `report:export`

**User Management Permissions:**
- `user:create`
- `user:read`
- `user:update`
- `user:delete`
- `user:assign_role`

**System Permissions:**
- `system:configure`
- `system:view_analytics`
- `system:manage_subscriptions`

---

## 3. Role Definitions

### 3.1 Super Admin

**Description:** Full platform access

**Permissions:** All permissions

```typescript
const SUPER_ADMIN_PERMISSIONS = [
  // All permissions
];
```

### 3.2 Landlord

**Description:** Full organization access

**Permissions:**
```typescript
const LANDLORD_PERMISSIONS = [
  // Property
  'property:create',
  'property:read',
  'property:update',
  'property:delete',
  
  // Tenant
  'tenant:create',
  'tenant:read',
  'tenant:update',
  'tenant:delete',
  'tenant:view_balance',
  
  // Lease
  'lease:create',
  'lease:read',
  'lease:update',
  'lease:delete',
  'lease:renew',
  
  // Financial
  'invoice:create',
  'invoice:read',
  'invoice:update',
  'invoice:delete',
  'payment:create',
  'payment:read',
  'payment:delete',
  'payment:refund',
  'receipt:read',
  'expense:create',
  'expense:read',
  'expense:update',
  'expense:delete',
  
  // Maintenance
  'maintenance:create',
  'maintenance:read',
  'maintenance:update',
  'maintenance:delete',
  'maintenance:assign',
  
  // Report
  'report:generate',
  'report:read',
  'report:export',
  
  // User Management
  'user:create',
  'user:read',
  'user:update',
  'user:delete',
  'user:assign_role',
];
```

### 3.3 Property Manager

**Description:** Manage assigned properties

**Permissions:**
```typescript
const PROPERTY_MANAGER_PERMISSIONS = [
  // Property (read only for assigned properties)
  'property:read',
  
  // Tenant (for assigned properties)
  'tenant:create',
  'tenant:read',
  'tenant:update',
  'tenant:view_balance',
  
  // Lease (for assigned properties)
  'lease:create',
  'lease:read',
  'lease:update',
  'lease:renew',
  
  // Financial (read only)
  'payment:read',
  'receipt:read',
  'expense:read',
  
  // Maintenance
  'maintenance:create',
  'maintenance:read',
  'maintenance:update',
  'maintenance:assign',
  
  // Report
  'report:generate',
  'report:read',
  'report:export',
];
```

### 3.4 Accountant

**Description:** Financial access only

**Permissions:**
```typescript
const ACCOUNTANT_PERMISSIONS = [
  // Financial
  'invoice:create',
  'invoice:read',
  'invoice:update',
  'payment:read',
  'payment:delete',
  'receipt:read',
  'expense:create',
  'expense:read',
  'expense:update',
  'expense:delete',
  
  // Report
  'report:generate',
  'report:read',
  'report:export',
];
```

### 3.5 Caretaker

**Description:** Maintenance access only

**Permissions:**
```typescript
const CARETAKER_PERMISSIONS = [
  // Property (read only)
  'property:read',
  
  // Tenant (read only)
  'tenant:read',
  
  // Maintenance
  'maintenance:create',
  'maintenance:read',
  'maintenance:update',
  
  // Report
  'report:read',
];
```

### 3.6 Tenant

**Description:** Own data access only

**Permissions:**
```typescript
const TENANT_PERMISSIONS = [
  // Self
  'tenant:update',
  'tenant:view_balance',
  
  // Own payments
  'payment:create',
  'payment:read',
  'receipt:read',
  
  // Own maintenance
  'maintenance:create',
  'maintenance:read',
  'maintenance:update',
  
  // Documents
  'document:read',
];
```

### 3.7 Support Agent

**Description:** Read-only platform access

**Permissions:**
```typescript
const SUPPORT_AGENT_PERMISSIONS = [
  // Read-only access to all data
  'property:read',
  'tenant:read',
  'lease:read',
  'payment:read',
  'maintenance:read',
  'report:read',
];
```

---

## 4. Permission Implementation

### 4.1 Permission Decorator

```typescript
// common/decorators/permissions.decorator.ts
import { SetMetadata } from '@nestjs/common';

export const PERMISSIONS_KEY = 'permissions';
export const RequirePermissions = (...permissions: string[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);
```

### 4.2 Permission Guard

```typescript
// common/guards/permission.guard.ts
import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator';

@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private rbacService: RbacService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredPermissions = this.reflector.get<string[]>(
      PERMISSIONS_KEY,
      context.getHandler(),
    );

    if (!requiredPermissions) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    // Super admin bypass
    if (user.role === 'SUPER_ADMIN') {
      return true;
    }

    // Get user permissions (cached)
    const userPermissions = await this.rbacService.getUserPermissions(user.id, user.organizationId);

    // Check if user has all required permissions
    const hasAllPermissions = requiredPermissions.every(permission =>
      userPermissions.includes(permission),
    );

    if (!hasAllPermissions) {
      // Log permission denial
      await this.rbacService.logPermissionDenial(user.id, requiredPermissions, request.ip);
    }

    return hasAllPermissions;
  }
}
```

### 4.3 RBAC Service

```typescript
// rbac/rbac.service.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CacheService } from '../cache/cache.service';

@Injectable()
export class RbacService {
  constructor(
    private prisma: PrismaService,
    private cache: CacheService,
  ) {}

  async getUserPermissions(userId: string, organizationId: string): Promise<string[]> {
    // Check cache first
    const cacheKey = `permissions:${userId}:${organizationId}`;
    const cached = await this.cache.get(organizationId, cacheKey);
    if (cached) {
      return cached;
    }

    // Get user with role
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { role: true, permissions: true },
    });

    if (!user) {
      return [];
    }

    // Super admin has all permissions
    if (user.role === 'SUPER_ADMIN') {
      return ALL_PERMISSIONS;
    }

    // Get role permissions
    const role = await this.prisma.role.findFirst({
      where: {
        name: user.role,
        organizationId,
      },
      select: { permissions: true },
    });

    const rolePermissions = role?.permissions || [];
    const userPermissions = user.permissions || [];

    // Merge role and user permissions
    const allPermissions = [...new Set([...rolePermissions, ...userPermissions])];

    // Cache for 1 hour
    await this.cache.set(organizationId, cacheKey, allPermissions, 3600);

    return allPermissions;
  }

  async assignRole(userId: string, roleName: string, organizationId: string): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { role: roleName },
    });

    // Clear cache
    await this.cache.invalidateTenant(organizationId);
  }

  async grantPermission(userId: string, permission: string, organizationId: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { permissions: true },
    });

    const currentPermissions = user?.permissions || [];
    const updatedPermissions = [...new Set([...currentPermissions, permission])];

    await this.prisma.user.update({
      where: { id: userId },
      data: { permissions: updatedPermissions },
    });

    // Clear cache
    await this.cache.invalidateTenant(organizationId);
  }

  async revokePermission(userId: string, permission: string, organizationId: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { permissions: true },
    });

    const currentPermissions = user?.permissions || [];
    const updatedPermissions = currentPermissions.filter(p => p !== permission);

    await this.prisma.user.update({
      where: { id: userId },
      data: { permissions: updatedPermissions },
    });

    // Clear cache
    await this.cache.invalidateTenant(organizationId);
  }

  async logPermissionDenial(userId: string, permissions: string[], ipAddress: string): Promise<void> {
    await this.prisma.auditLog.create({
      data: {
        userId,
        action: 'PERMISSION_DENIED',
        entityType: 'Permission',
        changes: { requiredPermissions: permissions },
        ipAddress,
      },
    });
  }
}
```

---

## 5. Permission Usage Examples

### 5.1 Controller with Permission Check

```typescript
// properties/properties.controller.ts
import { Controller, Get, Post, Put, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { PermissionGuard } from '../common/guards/permission.guard';

@Controller('properties')
@UseGuards(PermissionGuard)
export class PropertiesController {
  @Post()
  @RequirePermissions('property:create')
  async create(@Body() createPropertyDto: CreatePropertyDto) {
    return this.propertiesService.create(createPropertyDto);
  }

  @Get()
  @RequirePermissions('property:read')
  async findAll() {
    return this.propertiesService.findAll();
  }

  @Put(':id')
  @RequirePermissions('property:update')
  async update(@Param('id') id: string, @Body() updatePropertyDto: UpdatePropertyDto) {
    return this.propertiesService.update(id, updatePropertyDto);
  }

  @Delete(':id')
  @RequirePermissions('property:delete')
  async remove(@Param('id') id: string) {
    return this.propertiesService.remove(id);
  }
}
```

### 5.2 Service-Level Permission Check

```typescript
// payments/payments.service.ts
import { Injectable } from '@nestjs/common';
import { RbacService } from '../rbac/rbac.service';

@Injectable()
export class PaymentsService {
  constructor(private rbacService: RbacService) {}

  async deletePayment(userId: string, organizationId: string, paymentId: string): Promise<void> {
    // Check permission
    const hasPermission = await this.rbacService.checkPermission(
      userId,
      organizationId,
      'payment:delete',
    );

    if (!hasPermission) {
      throw new ForbiddenException('Insufficient permissions');
    }

    // Proceed with deletion
    await this.prisma.payment.delete({ where: { id: paymentId } });
  }

  async checkPermission(userId: string, organizationId: string, permission: string): Promise<boolean> {
    const permissions = await this.getUserPermissions(userId, organizationId);
    return permissions.includes(permission);
  }
}
```

---

## 6. Role Management

### 6.1 Role Service

```typescript
// rbac/role.service.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class RoleService {
  constructor(private prisma: PrismaService) {}

  async createRole(organizationId: string, data: CreateRoleDto): Promise<Role> {
    return this.prisma.role.create({
      data: {
        name: data.name,
        description: data.description,
        permissions: data.permissions,
        organizationId,
      },
    });
  }

  async updateRole(roleId: string, data: UpdateRoleDto): Promise<Role> {
    return this.prisma.role.update({
      where: { id: roleId },
      data,
    });
  }

  async deleteRole(roleId: string): Promise<void> {
    await this.prisma.role.delete({ where: { id: roleId } });
  }

  async getRoles(organizationId: string): Promise<Role[]> {
    return this.prisma.role.findMany({
      where: { organizationId },
    });
  }

  async assignRoleToUser(userId: string, roleId: string): Promise<void> {
    const role = await this.prisma.role.findUnique({
      where: { id: roleId },
      select: { name: true },
    });

    await this.prisma.user.update({
      where: { id: userId },
      data: { role: role.name },
    });
  }
}
```

---

## 7. Permission Matrix

### 7.1 Complete Permission Matrix

| Permission | Super Admin | Landlord | Property Manager | Accountant | Caretaker | Tenant | Support Agent |
|-----------|-------------|----------|------------------|------------|-----------|--------|---------------|
| **Property** |
| property:create | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| property:read | ✅ | ✅ | ✅ | ❌ | ✅ | ❌ | ✅ |
| property:update | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| property:delete | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **Tenant** |
| tenant:create | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| tenant:read | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| tenant:update | ✅ | ✅ | ✅ | ❌ | ❌ | ✅* | ❌ |
| tenant:delete | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| tenant:view_balance | ✅ | ✅ | ✅ | ✅ | ❌ | ✅ | ❌ |
| **Lease** |
| lease:create | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| lease:read | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| lease:update | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| lease:delete | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| lease:renew | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Financial** |
| invoice:create | ✅ | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ |
| invoice:read | ✅ | ✅ | ❌ | ✅ | ❌ | ✅ | ✅ |
| invoice:update | ✅ | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ |
| invoice:delete | ✅ | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ |
| payment:create | ✅ | ✅ | ❌ | ❌ | ❌ | ✅ | ❌ |
| payment:read | ✅ | ✅ | ✅ | ✅ | ❌ | ✅ | ✅ |
| payment:delete | ✅ | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ |
| payment:refund | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| receipt:read | ✅ | ✅ | ✅ | ✅ | ❌ | ✅ | ✅ |
| expense:create | ✅ | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ |
| expense:read | ✅ | ✅ | ❌ | ✅ | ❌ | ❌ | ✅ |
| expense:update | ✅ | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ |
| expense:delete | ✅ | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ |
| **Maintenance** |
| maintenance:create | ✅ | ✅ | ✅ | ❌ | ✅ | ✅ | ❌ |
| maintenance:read | ✅ | ✅ | ✅ | ❌ | ✅ | ✅ | ✅ |
| maintenance:update | ✅ | ✅ | ✅ | ❌ | ✅ | ✅ | ❌ |
| maintenance:delete | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| maintenance:assign | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Report** |
| report:generate | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ | ✅ |
| report:read | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ | ✅ |
| report:export | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ | ✅ |
| **User Management** |
| user:create | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| user:read | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ✅ |
| user:update | ✅ | ✅ | ❌ | ❌ | ❌ | ✅* | ❌ |
| user:delete | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| user:assign_role | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **System** |
| system:configure | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| system:view_analytics | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |
| system:manage_subscriptions | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |

*Self-profile only

---

## 8. Custom Roles

### 8.1 Custom Role Creation

Organizations can create custom roles with specific permissions:

```typescript
// Example: Custom "Regional Manager" role
const REGIONAL_MANAGER_PERMISSIONS = [
  'property:read',
  'tenant:read',
  'tenant:update',
  'lease:read',
  'lease:update',
  'payment:read',
  'maintenance:create',
  'maintenance:read',
  'maintenance:update',
  'maintenance:assign',
  'report:generate',
  'report:read',
  'report:export',
];
```

### 8.2 Custom Role Service

```typescript
// rbac/custom-role.service.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class CustomRoleService {
  constructor(private prisma: PrismaService) {}

  async createCustomRole(organizationId: string, data: CreateCustomRoleDto): Promise<Role> {
    // Validate permissions
    this.validatePermissions(data.permissions);

    return this.prisma.role.create({
      data: {
        name: data.name,
        description: data.description,
        permissions: data.permissions,
        organizationId,
        isSystem: false,
      },
    });
  }

  private validatePermissions(permissions: string[]): void {
    const allPermissions = this.getAllPermissions();
    const invalidPermissions = permissions.filter(p => !allPermissions.includes(p));

    if (invalidPermissions.length > 0) {
      throw new BadRequestException(`Invalid permissions: ${invalidPermissions.join(', ')}`);
    }
  }

  private getAllPermissions(): string[] {
    return [
      'property:create',
      'property:read',
      'property:update',
      'property:delete',
      // ... all permissions
    ];
  }
}
```

---

## 9. Permission Caching

### 9.1 Cache Strategy

**Cache Key:** `permissions:{userId}:{organizationId}`  
**TTL:** 1 hour  
**Invalidation:** On role/permission change

### 9.2 Cache Implementation

```typescript
// rbac/permission-cache.service.ts
import { Injectable } from '@nestjs/common';
import { CacheService } from '../cache/cache.service';

@Injectable()
export class PermissionCacheService {
  constructor(private cache: CacheService) {}

  async getPermissions(userId: string, organizationId: string): Promise<string[] | null> {
    const cacheKey = `permissions:${userId}:${organizationId}`;
    return this.cache.get(organizationId, cacheKey);
  }

  async setPermissions(userId: string, organizationId: string, permissions: string[]): Promise<void> {
    const cacheKey = `permissions:${userId}:${organizationId}`;
    await this.cache.set(organizationId, cacheKey, permissions, 3600); // 1 hour
  }

  async invalidateUser(userId: string, organizationId: string): Promise<void> {
    const cacheKey = `permissions:${userId}:${organizationId}`;
    await this.cache.delete(organizationId, cacheKey);
  }

  async invalidateOrganization(organizationId: string): Promise<void> {
    await this.cache.invalidateTenant(organizationId);
  }
}
```

---

## 10. Audit Logging

### 10.1 Permission Audit

```typescript
// rbac/permission-audit.service.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class PermissionAuditService {
  constructor(private prisma: PrismaService) {}

  async logPermissionCheck(
    userId: string,
    organizationId: string,
    requiredPermissions: string[],
    granted: boolean,
    ipAddress: string,
  ): Promise<void> {
    await this.prisma.auditLog.create({
      data: {
        userId,
        organizationId,
        action: granted ? 'PERMISSION_GRANTED' : 'PERMISSION_DENIED',
        entityType: 'Permission',
        entityId: null,
        changes: {
          requiredPermissions,
          granted,
        },
        ipAddress,
      },
    });
  }

  async getPermissionAuditLog(
    organizationId: string,
    filters: AuditLogFilters,
  ): Promise<AuditLog[]> {
    return this.prisma.auditLog.findMany({
      where: {
        organizationId,
        action: { in: ['PERMISSION_GRANTED', 'PERMISSION_DENIED'] },
        timestamp: {
          gte: filters.startDate,
          lte: filters.endDate,
        },
      },
      orderBy: { timestamp: 'desc' },
      take: filters.limit,
    });
  }
}
```

---

## 11. Conclusion

This RBAC architecture provides comprehensive access control for the Rental Property Management SaaS Platform. The design ensures:

- **Granular Permissions:** Fine-grained control over user actions
- **Role-Based Management:** Easy role assignment and management
- **Custom Roles:** Organizations can create custom roles
- **Performance:** Permission caching for fast checks
- **Auditability:** Complete audit trail of permission checks
- **Security:** Defense-in-depth with multiple validation layers

The architecture is designed to scale while maintaining strict access control and security.

---

## Approval

**Security Architect:** _________________  
**CTO:** _________________  
**Date:** _________________
