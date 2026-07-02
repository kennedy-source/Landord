import { Injectable, NestInterceptor, ExecutionContext, CallHandler, Logger } from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

@Injectable()
export class AuditLoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('AuditLog');

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const user = request.user?.id || 'anonymous';
    const method = request.method;
    const url = request.url;
    const body = request.body;

    const timestamp = new Date().toISOString();

    this.logger.log(
      `[${timestamp}] User: ${user} | ${method} ${url} | Body: ${JSON.stringify(body)}`,
    );

    return next.handle().pipe(
      tap({
        next: (response) => {
          this.logger.log(
            `[${timestamp}] User: ${user} | ${method} ${url} | Status: SUCCESS | Response: ${JSON.stringify(response).slice(0, 200)}`,
          );
        },
        error: (error) => {
          this.logger.error(
            `[${timestamp}] User: ${user} | ${method} ${url} | Status: ERROR | Error: ${error.message}`,
          );
        },
      }),
    );
  }
}
