import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Role } from '@domain/entities/enums/role.enum';

@Injectable()
export class ManagerPortalGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('Authentication required');
    }

    // Manager Portal accessible by MANAGER and ADMIN roles
    const hasAccess = user.roles?.includes(Role.MANAGER) || user.roles?.includes(Role.ADMIN);

    if (!hasAccess) {
      throw new ForbiddenException('Access denied: Manager Portal requires Manager or Admin role');
    }

    return true;
  }
}