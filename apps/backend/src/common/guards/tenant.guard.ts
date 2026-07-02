import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { TENANT_KEY } from '../decorators/tenant.decorator';

@Injectable()
export class TenantGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isTenantRequired = this.reflector.getAllAndOverride<boolean>(TENANT_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!isTenantRequired) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const tenantId = request.user?.organizationId;

    if (!tenantId) {
      throw new ForbiddenException('Tenant context is required');
    }

    return true;
  }
}
