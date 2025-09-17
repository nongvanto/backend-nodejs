
import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { LoggerService } from '@application/services/logger.service';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  constructor(private readonly logger: LoggerService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const response = context.switchToHttp().getResponse();
    const method = request.method;
    const url = request.url;
    const now = Date.now();

    return next
      .handle()
      .pipe(
        tap(() => {
          const duration = Date.now() - now;
          
          // Log performance metrics
          this.logger.logger(
            `Request completed: ${method} ${url} - ${response.statusCode} - ${duration}ms`,
            {
              module: 'LoggingInterceptor',
              method: 'intercept',
            }
          );

          // Log slow requests (over 1 second)
          if (duration > 1000) {
            this.logger.warning(
              `Slow request detected: ${method} ${url} - ${duration}ms`,
              {
                module: 'LoggingInterceptor',
                method: 'intercept',
              }
            );
          }
        })
      );
  }
}
