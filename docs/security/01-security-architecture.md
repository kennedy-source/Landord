# Security Architecture
## Rental Property Management SaaS Platform

**Version:** 1.0  
**Date:** June 25, 2026  
**Status:** Draft  
**Document ID:** SEC-ARCH-001

---

## 1. Security Overview

### 1.1 Security Principles

The platform follows a **defense-in-depth** approach with multiple layers of security controls:

1. **Zero Trust:** Never trust, always verify
2. **Least Privilege:** Minimum required access
3. **Defense in Depth:** Multiple security layers
4. **Security by Design:** Built-in from the start
5. **Fail Secure:** Default to secure state
6. **Audit Everything:** Complete audit trail

### 1.2 Threat Model

**Attack Surfaces:**
- Web application (XSS, CSRF, injection)
- API endpoints (authentication bypass, rate limiting)
- Database (SQL injection, data exfiltration)
- File uploads (malware, DoS)
- Payment processing (fraud, replay attacks)
- Third-party integrations (API abuse)
- Infrastructure (misconfiguration, unauthorized access)

**Threat Actors:**
- External attackers (opportunistic, targeted)
- Malicious tenants (privilege escalation)
- Compromised accounts (credential theft)
- Insider threats (rogue employees)

---

## 2. Authentication Architecture

### 2.1 Authentication Flow

```
┌─────────┐     ┌──────────────┐     ┌─────────────┐     ┌──────────┐
│ Client  │────▶│ API Gateway  │────▶│ Auth Service│────▶│ Database │
└─────────┘     └──────────────┘     └─────────────┘     └──────────┘
                      │                      │
                      ▼                      ▼
                ┌──────────────┐     ┌─────────────┐
                │ Rate Limiter  │     │ Redis Cache │
                └──────────────┘     └─────────────┘
```

### 2.2 JWT Token Strategy

**Access Token:**
- **Type:** JWT (JSON Web Token)
- **Algorithm:** RS256 (asymmetric)
- **Expiry:** 15 minutes
- **Claims:**
  - `sub`: User ID
  - `org`: Organization ID
  - `role`: User role
  - `perms`: Permission list
  - `iat`: Issued at
  - `exp`: Expiration

**Refresh Token:**
- **Type:** Random UUID
- **Storage:** Database + HttpOnly cookie
- **Expiry:** 30 days
- **Rotation:** On every refresh
- **Revocation:** Database flag

### 2.3 Token Implementation

```typescript
// auth/jwt.strategy.ts
import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private configService: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKeyProvider: async (request, rawJwtToken, done) => {
        // Verify token signature with public key
        const publicKey = await this.getPublicKey();
        done(null, publicKey);
      },
    });
  }

  async validate(payload: JwtPayload) {
    return {
      userId: payload.sub,
      organizationId: payload.org,
      role: payload.role,
      permissions: payload.perms,
    };
  }
}
```

### 2.4 MFA Implementation

**Supported Methods:**
- TOTP (Time-based One-Time Password)
- SMS-based OTP
- Backup codes

**Implementation:**
```typescript
// auth/mfa.service.ts
import { Injectable } from '@nestjs/common';
import * as speakeasy from 'speakeasy';
import * as qrcode from 'qrcode';

@Injectable()
export class MfaService {
  generateSecret(userId: string) {
    const secret = speakeasy.generateSecret({
      name: `Rental Platform (${userId})`,
      issuer: 'Rental Platform',
    });

    return {
      secret: secret.base32,
      qrCode: secret.otpauth_url,
    };
  }

  verifyToken(secret: string, token: string): boolean {
    return speakeasy.totp.verify({
      secret,
      encoding: 'base32',
      token,
      window: 2, // Allow 2 time steps before/after
    });
  }

  generateBackupCodes(): string[] {
    return Array.from({ length: 10 }, () =>
      crypto.randomBytes(4).toString('hex').toUpperCase(),
    );
  }
}
```

---

## 3. Authorization Architecture

### 3.1 RBAC Design

**Roles:**
1. **Super Admin:** Full platform access
2. **Landlord:** Full organization access
3. **Property Manager:** Assigned properties access
4. **Accountant:** Financial access only
5. **Caretaker:** Maintenance access only
6. **Tenant:** Own data access only
7. **Support Agent:** Read-only platform access

### 3.2 Permission Matrix

| Permission | Super Admin | Landlord | Property Manager | Accountant | Caretaker | Tenant | Support Agent |
|-----------|-------------|----------|------------------|------------|-----------|--------|---------------|
| property:create | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| property:read | ✅ | ✅ | ✅ | ❌ | ✅ | ❌ | ✅ |
| property:update | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| property:delete | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| tenant:create | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| tenant:read | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| tenant:update | ✅ | ✅ | ✅ | ❌ | ❌ | ✅* | ❌ |
| tenant:delete | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| payment:create | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| payment:read | ✅ | ✅ | ✅ | ✅ | ❌ | ✅ | ✅ |
| payment:delete | ✅ | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ |
| report:generate | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ | ✅ |

*Self-profile only

### 3.3 Permission Implementation

```typescript
// common/guards/permission.guard.ts
import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RequirePermissions } from '../decorators/permissions.decorator';

@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private rbacService: RbacService,
  ) {}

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

    // Super admin bypass
    if (user.role === 'SUPER_ADMIN') {
      return true;
    }

    // Get user permissions (cached)
    const userPermissions = await this.rbacService.getUserPermissions(user.id);

    // Check if user has all required permissions
    const hasAllPermissions = requiredPermissions.every(permission =>
      userPermissions.includes(permission),
    );

    if (!hasAllPermissions) {
      // Log permission denial
      await this.rbacService.logPermissionDenial(user.id, requiredPermissions);
    }

    return hasAllPermissions;
  }
}
```

---

## 4. Multi-Tenancy Security

### 4.1 Tenant Isolation Strategy

**Database Level:**
- Row-Level Security (RLS) policies
- Every table has `organization_id` column
- All queries filtered by `organization_id`

**Application Level:**
- Tenant context middleware
- Organization guard
- Permission checks

### 4.2 Row-Level Security Implementation

```sql
-- Enable RLS on all tables
ALTER TABLE properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

-- Create RLS policy
CREATE POLICY tenant_isolation_policy ON properties
  FOR ALL
  USING (organization_id = current_setting('app.current_tenant_id')::uuid);

-- Function to set tenant context
CREATE OR REPLACE FUNCTION set_tenant_context(org_id uuid)
RETURNS void AS $$
BEGIN
  PERFORM set_config('app.current_tenant_id', org_id::text, false);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

### 4.3 Tenant Context Middleware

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

    if (!organizationId) {
      return res.status(400).json({ error: 'Organization ID required' });
    }

    // Validate user belongs to organization
    if (userRole !== 'SUPER_ADMIN' && req.user?.organizationId !== organizationId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Set tenant context
    tenantContext.run({ organizationId, userId, userRole }, () => {
      // Set database tenant context
      this.prisma.$executeRaw`SELECT set_tenant_context(${organizationId}::uuid)`;
      
      next();
    });
  }
}
```

---

## 5. API Security

### 5.1 Rate Limiting

**Strategy:**
- Per-tenant rate limiting
- Per-user rate limiting
- Per-endpoint rate limiting
- Burst allowance

**Implementation:**
```typescript
// common/guards/throttle.guard.ts
import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import { Reflector } from '@nestjs/core';
import { ThrottlerGuard } from '@nestjs/throttler';

@Injectable()
export class CustomThrottlerGuard extends ThrottlerGuard {
  protected getTracker(req: Record<string, any>): string {
    // Rate limit per tenant + user + IP
    const organizationId = req.headers['x-organization-id'];
    const userId = req.user?.id;
    const ip = req.ip;
    
    return `${organizationId}:${userId}:${ip}`;
  }

  protected getLimit(req: Record<string, any>): number {
    // Different limits based on endpoint
    const endpoint = req.route?.path;
    
    if (endpoint?.includes('/auth/')) {
      return 5; // Stricter for auth endpoints
    }
    
    if (endpoint?.includes('/payments/')) {
      return 10; // Stricter for payment endpoints
    }
    
    return 100; // Default limit
  }

  protected getTtl(): number {
    return 60; // 60 seconds
  }
}
```

### 5.2 Input Validation

**Strategy:**
- Schema validation with Zod/class-validator
- SQL injection prevention
- XSS prevention
- CSRF protection

**Implementation:**
```typescript
// common/pipes/validation.pipe.ts
import { PipeTransform, Injectable, ArgumentMetadata, BadRequestException } from '@nestjs/common';
import { validate } from 'class-validator';
import { plainToClass } from 'class-transformer';
import { sanitize } from 'sanitize-html';

@Injectable()
export class ValidationPipe implements PipeTransform<any> {
  async transform(value: any, { metatype }: ArgumentMetadata) {
    if (!metatype || !this.toValidate(metatype)) {
      return value;
    }

    const object = plainToClass(metatype, value);
    const errors = await validate(object);

    if (errors.length > 0) {
      throw new BadRequestException({
        message: 'Validation failed',
        errors: this.formatErrors(errors),
      });
    }

    // Sanitize string inputs to prevent XSS
    this.sanitizeInput(object);

    return object;
  }

  private toValidate(metatype: Function): boolean {
    const types: Function[] = [String, Boolean, Number, Array, Object];
    return !types.includes(metatype);
  }

  private sanitizeInput(obj: any) {
    for (const key in obj) {
      if (typeof obj[key] === 'string') {
        obj[key] = sanitize(obj[key], {
          allowedTags: [],
          allowedAttributes: {},
        });
      } else if (typeof obj[key] === 'object') {
        this.sanitizeInput(obj[key]);
      }
    }
  }

  private formatErrors(errors: any[]) {
    return errors.map(error => ({
      field: error.property,
      constraints: error.constraints,
    }));
  }
}
```

### 5.3 SQL Injection Prevention

**Strategy:**
- Use parameterized queries (Prisma ORM)
- Never concatenate SQL strings
- Input validation
- Least privilege database user

**Prisma automatically prevents SQL injection:**
```typescript
// Safe - Prisma uses parameterized queries
const users = await this.prisma.user.findMany({
  where: {
    email: userInput, // Automatically parameterized
  },
});

// Never do this
const users = await this.prisma.$queryRaw`
  SELECT * FROM users WHERE email = '${userInput}'  // DANGEROUS!
`;
```

### 5.4 XSS Prevention

**Strategy:**
- Input sanitization
- Output encoding
- Content Security Policy (CSP)
- HttpOnly cookies

**CSP Header:**
```typescript
// common/middlewares/csp.middleware.ts
import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

@Injectable()
export class CspMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; " +
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'; " +
      "style-src 'self' 'unsafe-inline'; " +
      "img-src 'self' data: https:; " +
      "font-src 'self' data:; " +
      "connect-src 'self'; " +
      "frame-ancestors 'none';"
    );
    
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    
    next();
  }
}
```

### 5.5 CSRF Protection

**Strategy:**
- CSRF tokens for state-changing requests
- SameSite cookie attribute
- Origin header validation

**Implementation:**
```typescript
// common/guards/csrf.guard.ts
import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';

@Injectable()
export class CsrfGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    
    // Skip for GET, HEAD, OPTIONS
    if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) {
      return true;
    }

    const csrfToken = request.headers['x-csrf-token'];
    const sessionToken = request.session?.csrfToken;

    if (!csrfToken || !sessionToken || csrfToken !== sessionToken) {
      return false;
    }

    return true;
  }
}
```

---

## 6. Data Security

### 6.1 Encryption at Rest

**Strategy:**
- AES-256 encryption for sensitive data
- Tenant-specific encryption keys (optional for enterprise)
- Key management with AWS KMS or HashiCorp Vault

**Implementation:**
```typescript
// common/services/encryption.service.ts
import { Injectable } from '@nestjs/common';
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'crypto';

@Injectable()
export class EncryptionService {
  private algorithm = 'aes-256-gcm';
  private keyLength = 32;
  private ivLength = 16;
  private saltLength = 64;
  private tagLength = 16;

  private getKey(password: string, salt: Buffer): Buffer {
    return scryptSync(password, salt, this.keyLength);
  }

  encrypt(text: string, password: string): { encrypted: string; salt: string; tag: string } {
    const salt = randomBytes(this.saltLength);
    const key = this.getKey(password, salt);
    const iv = randomBytes(this.ivLength);

    const cipher = createCipheriv(this.algorithm, key, iv);
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    const tag = cipher.getAuthTag();

    return {
      encrypted,
      salt: salt.toString('hex'),
      tag: tag.toString('hex'),
      iv: iv.toString('hex'),
    };
  }

  decrypt(encrypted: string, password: string, salt: string, tag: string, iv: string): string {
    const saltBuffer = Buffer.from(salt, 'hex');
    const key = this.getKey(password, saltBuffer);
    const ivBuffer = Buffer.from(iv, 'hex');
    const tagBuffer = Buffer.from(tag, 'hex');

    const decipher = createDecipheriv(this.algorithm, key, ivBuffer);
    decipher.setAuthTag(tagBuffer);

    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');

    return decrypted;
  }
}
```

### 6.2 Encryption in Transit

**Strategy:**
- TLS 1.3 for all connections
- HSTS header
- Certificate pinning (mobile apps)

**Nginx Configuration:**
```nginx
server {
    listen 443 ssl http2;
    server_name api.rentalplatform.com;

    ssl_certificate /etc/ssl/certs/fullchain.pem;
    ssl_certificate_key /etc/ssl/private/privkey.pem;
    
    ssl_protocols TLSv1.3 TLSv1.2;
    ssl_ciphers 'ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256';
    ssl_prefer_server_ciphers off;
    
    add_header Strict-Transport-Security "max-age=63072000; includeSubDomains; preload" always;
}
```

### 6.3 Password Security

**Strategy:**
- bcrypt hashing (cost factor 12)
- Minimum password complexity
- Password history check
- Account lockout after failed attempts

**Implementation:**
```typescript
// auth/password.service.ts
import { Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';

@Injectable()
export class PasswordService {
  private saltRounds = 12;

  async hash(password: string): Promise<string> {
    return bcrypt.hash(password, this.saltRounds);
  }

  async verify(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  validateComplexity(password: string): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (password.length < 8) {
      errors.push('Password must be at least 8 characters');
    }

    if (!/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    }

    if (!/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    }

    if (!/[0-9]/.test(password)) {
      errors.push('Password must contain at least one number');
    }

    if (!/[^A-Za-z0-9]/.test(password)) {
      errors.push('Password must contain at least one special character');
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }
}
```

### 6.4 PII Protection

**Strategy:**
- Identify PII fields
- Encrypt sensitive PII
- Data masking in logs
- Right to be forgotten (GDPR)

**PII Fields:**
- User: email, phone, ID number
- Tenant: ID number, ID document, date of birth
- Payment: Bank details (if stored)

---

## 7. File Upload Security

### 7.1 File Validation

**Strategy:**
- MIME type validation
- File size limits
- File extension whitelist
- Malware scanning

**Implementation:**
```typescript
// files/pipes/file-validation.pipe.ts
import { PipeTransform, Injectable, BadRequestException } from '@nestjs/common';
import { extname } from 'path';
import * as mime from 'mime-types';

@Injectable()
export class FileValidationPipe implements PipeTransform {
  constructor(
    private allowedExtensions: string[] = ['.jpg', '.jpeg', '.png', '.pdf'],
    private maxSize: number = 5 * 1024 * 1024, // 5MB
  ) {}

  transform(file: File) {
    if (!file) {
      throw new BadRequestException('No file provided');
    }

    // Check file size
    if (file.size > this.maxSize) {
      throw new BadRequestException(
        `File size exceeds maximum allowed size of ${this.maxSize / 1024 / 1024}MB`,
      );
    }

    // Check file extension
    const extension = extname(file.originalname).toLowerCase();
    if (!this.allowedExtensions.includes(extension)) {
      throw new BadRequestException(
        `Invalid file extension. Allowed: ${this.allowedExtensions.join(', ')}`,
      );
    }

    // Validate MIME type
    const mimeType = mime.lookup(file.originalname);
    if (!mimeType || !this.isAllowedMimeType(mimeType)) {
      throw new BadRequestException('Invalid file type');
    }

    return file;
  }

  private isAllowedMimeType(mimeType: string): boolean {
    const allowedMimeTypes = [
      'image/jpeg',
      'image/png',
      'application/pdf',
    ];
    return allowedMimeTypes.includes(mimeType);
  }
}
```

### 7.2 Malware Scanning

**Strategy:**
- Integrate with ClamAV
- Scan before storage
- Quarantine infected files

**Implementation:**
```typescript
// files/services/malware-scan.service.ts
import { Injectable } from '@nestjs/common';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

@Injectable()
export class MalwareScanService {
  async scanFile(filePath: string): Promise<{ clean: boolean; threats: string[] }> {
    try {
      const { stdout } = await execAsync(`clamscan --no-summary ${filePath}`);
      
      if (stdout.includes('OK')) {
        return { clean: true, threats: [] };
      }

      const threats = stdout
        .split('\n')
        .filter(line => line.includes('FOUND'))
        .map(line => line.split(':')[0].trim());

      return { clean: false, threats };
    } catch (error) {
      throw new Error('Malware scan failed');
    }
  }
}
```

---

## 8. Payment Security

### 8.1 Payment Provider Security

**Strategy:**
- API key encryption
- Webhook signature verification
- Transaction verification
- Duplicate payment detection

**M-Pesa Callback Verification:**
```typescript
// payments/mpesa/verification.service.ts
import { Injectable } from '@nestjs/common';
import * as crypto from 'crypto';

@Injectable()
export class MpesaVerificationService {
  verifyCallback(
    payload: any,
    signature: string,
    publicKey: string,
  ): boolean {
    const expectedSignature = crypto
      .createHmac('sha256', publicKey)
      .update(JSON.stringify(payload))
      .digest('base64');

    return signature === expectedSignature;
  }

  async verifyTransaction(transactionId: string, amount: number): Promise<boolean> {
    // Query M-Pesa API to verify transaction
    const response = await this.mpesaClient.queryTransaction(transactionId);

    return (
      response.ResultCode === '0' &&
      response.TransAmount === amount &&
      response.TransactionStatus === 'Completed'
    );
  }
}
```

### 8.2 Fraud Detection

**Strategy:**
- Velocity checks
- Amount thresholds
- Behavioral analysis
- IP reputation checks

**Implementation:**
```typescript
// payments/services/fraud-detection.service.ts
import { Injectable } from '@nestjs/common';

@Injectable()
export class FraudDetectionService {
  async checkPaymentRisk(payment: PaymentDto): Promise<{ risk: 'LOW' | 'MEDIUM' | 'HIGH'; reasons: string[] }> {
    const reasons: string[] = [];

    // Check payment velocity
    const recentPayments = await this.getRecentPayments(payment.tenantId, 24);
    if (recentPayments.length > 10) {
      reasons.push('High payment velocity');
    }

    // Check amount threshold
    if (payment.amount > 100000) {
      reasons.push('High amount threshold');
    }

    // Check IP reputation
    const ipReputation = await this.checkIpReputation(payment.ipAddress);
    if (ipReputation.score < 50) {
      reasons.push('Suspicious IP address');
    }

    // Determine risk level
    let risk: 'LOW' | 'MEDIUM' | 'HIGH' = 'LOW';
    if (reasons.length >= 2) {
      risk = 'HIGH';
    } else if (reasons.length === 1) {
      risk = 'MEDIUM';
    }

    return { risk, reasons };
  }
}
```

---

## 9. Audit Logging

### 9.1 Audit Log Design

**What to Log:**
- Login/logout events
- Permission changes
- Financial transactions
- Data modifications
- Failed authentication attempts
- API access (optional)

**Audit Log Schema:**
```typescript
model AuditLog {
  id                String    @id @default(cuid())
  organizationId    String
  userId            String?
  action            String
  entityType        String
  entityId          String?
  changes           Json?     @default("{}")
  ipAddress         String?
  userAgent         String?
  timestamp         DateTime  @default(now())

  @@index([organizationId])
  @@index([userId])
  @@index([action])
  @@index([entityType])
  @@index([timestamp])
  @@map("audit_logs")
}
```

### 9.2 Audit Log Implementation

```typescript
// audit/audit.service.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class AuditService {
  constructor(private prisma: PrismaService) {}

  async log(data: AuditLogDto): Promise<void> {
    await this.prisma.auditLog.create({
      data: {
        organizationId: data.organizationId,
        userId: data.userId,
        action: data.action,
        entityType: data.entityType,
        entityId: data.entityId,
        changes: data.changes,
        ipAddress: data.ipAddress,
        userAgent: data.userAgent,
      },
    });
  }

  async getAuditLogs(filters: AuditLogFilters): Promise<AuditLog[]> {
    return this.prisma.auditLog.findMany({
      where: {
        organizationId: filters.organizationId,
        userId: filters.userId,
        action: filters.action,
        entityType: filters.entityType,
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

### 9.3 Audit Log Interceptor

```typescript
// common/interceptors/audit.interceptor.ts
import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(private auditService: AuditService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    return next.handle().pipe(
      tap(async () => {
        await this.auditService.log({
          organizationId: user.organizationId,
          userId: user.id,
          action: `${request.method} ${request.route.path}`,
          entityType: this.getEntityType(request),
          entityId: request.params.id,
          changes: request.body,
          ipAddress: request.ip,
          userAgent: request.headers['user-agent'],
        });
      }),
    );
  }

  private getEntityType(request: Request): string {
    const path = request.route.path;
    const match = path.match(/\/(\w+)/);
    return match ? match[1] : 'unknown';
  }
}
```

---

## 10. Infrastructure Security

### 10.1 Secrets Management

**Strategy:**
- AWS Secrets Manager or HashiCorp Vault
- Never commit secrets to git
- Rotate secrets regularly
- Principle of least privilege

**Implementation:**
```typescript
// config/secrets.service.ts
import { Injectable } from '@nestjs/common';
import { SecretsManagerClient, GetSecretValueCommand } from '@aws-sdk/client-secrets-manager';

@Injectable()
export class SecretsService {
  private client: SecretsManagerClient;
  private cache: Map<string, any> = new Map();

  constructor() {
    this.client = new SecretsManagerClient({ region: process.env.AWS_REGION });
  }

  async getSecret(secretName: string): Promise<any> {
    // Check cache first
    if (this.cache.has(secretName)) {
      return this.cache.get(secretName);
    }

    const command = new GetSecretValueCommand({
      SecretId: secretName,
    });

    const response = await this.client.send(command);
    const secret = JSON.parse(response.SecretString);

    // Cache for 5 minutes
    this.cache.set(secretName, secret);
    setTimeout(() => this.cache.delete(secretName), 5 * 60 * 1000);

    return secret;
  }
}
```

### 10.2 Network Security

**Strategy:**
- VPC with private subnets
- Security groups with least privilege
- VPN for admin access
- Bastion host for SSH

**Security Group Rules:**
```yaml
# Security Group for Application Servers
Resources:
  AppSecurityGroup:
    Type: AWS::EC2::SecurityGroup
    Properties:
      GroupDescription: Security group for application servers
      SecurityGroupIngress:
        - IpProtocol: tcp
          FromPort: 443
          ToPort: 443
          SourceSecurityGroupId: !Ref LoadBalancerSecurityGroup
        - IpProtocol: tcp
          FromPort: 5432
          ToPort: 5432
          SourceSecurityGroupId: !Ref DatabaseSecurityGroup
      SecurityGroupEgress:
        - IpProtocol: -1
          CidrIp: 0.0.0.0/0
```

### 10.3 Container Security

**Strategy:**
- Use minimal base images
- Scan images for vulnerabilities
- Run as non-root user
- Read-only root filesystem

**Dockerfile:**
```dockerfile
FROM node:20-alpine AS builder

WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

FROM node:20-alpine

WORKDIR /app
COPY --from=builder /app/node_modules ./node_modules
COPY . .

# Run as non-root user
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nodejs -u 1001
USER nodejs

# Read-only root filesystem
RUN chmod -R 755 /app

EXPOSE 3000
CMD ["node", "dist/main.js"]
```

---

## 11. Compliance

### 11.1 GDPR Compliance

**Requirements:**
- Right to access data
- Right to rectification
- Right to erasure
- Right to data portability
- Data breach notification

**Implementation:**
```typescript
// compliance/gdpr.service.ts
import { Injectable } from '@nestjs/common';

@Injectable()
export class GdprService {
  async exportUserData(userId: string): Promise<any> {
    // Export all user data in machine-readable format
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    const payments = await this.prisma.payment.findMany({ where: { tenantId: userId } });
    const documents = await this.prisma.document.findMany({ where: { uploadedBy: userId } });

    return {
      user,
      payments,
      documents,
    };
  }

  async deleteUserData(userId: string): Promise<void> {
    // Soft delete or anonymize user data
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        email: `deleted-${userId}@deleted.local`,
        firstName: 'Deleted',
        lastName: 'User',
        phone: null,
        deletedAt: new Date(),
      },
    });
  }
}
```

### 11.2 Data Residency

**Strategy:**
- Store data in region where organization is located
- Cross-border data transfer only with consent
- Comply with local data protection laws

**Implementation:**
```typescript
// common/middlewares/data-residency.middleware.ts
import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

@Injectable()
export class DataResidencyMiddleware implements NestMiddleware {
  private regionMapping = {
    KE: 'eu-central-1',
    UG: 'eu-central-1',
    TZ: 'eu-central-1',
    RW: 'eu-central-1',
    NG: 'eu-west-1',
    ZA: 'eu-west-1',
  };

  use(req: Request, res: Response, next: NextFunction) {
    const organization = req.organization;
    const requiredRegion = this.regionMapping[organization.country];

    if (requiredRegion && process.env.AWS_REGION !== requiredRegion) {
      return res.status(403).json({
        error: 'Data residency violation',
        message: 'Data must be stored in the organization\'s country region',
      });
    }

    next();
  }
}
```

---

## 12. Security Monitoring

### 12.1 Security Metrics

**Key Metrics:**
- Failed authentication attempts
- Permission denials
- Suspicious IP addresses
- Unusual payment patterns
- API abuse attempts

### 12.2 Alerting

**Alert Channels:**
- PagerDuty for critical alerts
- Slack for warnings
- Email for informational alerts

**Alert Conditions:**
- > 10 failed auth attempts per minute per IP
- > 100 permission denials per hour per tenant
- Payment fraud risk score > HIGH
- SQL injection attempt detected
- XSS attempt detected

---

## 13. Security Best Practices

### 13.1 Development

- Never commit secrets to git
- Use environment variables for configuration
- Enable security headers in development
- Run security scans in CI/CD
- Regular dependency updates

### 13.2 Deployment

- Use HTTPS everywhere
- Enable security headers
- Configure CORS properly
- Use read-only containers
- Enable audit logging

### 13.3 Operations

- Regular security audits
- Penetration testing
- Dependency scanning
- Security training for team
- Incident response plan

---

## 14. Incident Response

### 14.1 Incident Response Plan

**Phases:**
1. **Detection:** Identify security incident
2. **Containment:** Limit damage
3. **Eradication:** Remove threat
4. **Recovery:** Restore systems
5. **Lessons Learned:** Document and improve

### 14.2 Incident Response Team

**Roles:**
- Incident Commander
- Security Analyst
- DevOps Engineer
- Legal Counsel
- Communications

### 14.3 Communication

**Stakeholders:**
- Internal team
- Affected customers
- Regulatory bodies (if required)
- Public (if major breach)

---

## 15. Conclusion

This security architecture provides comprehensive protection for the Rental Property Management SaaS Platform. The multi-layered approach ensures that even if one control fails, others provide defense. Regular security audits, penetration testing, and monitoring ensure the security posture remains strong as the platform evolves.

---

## Approval

**Security Architect:** _________________  
**CTO:** _________________  
**Date:** _________________
