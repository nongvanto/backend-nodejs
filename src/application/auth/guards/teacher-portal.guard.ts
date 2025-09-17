import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Role } from '@domain/entities/enums/role.enum';

@Injectable()
export class TeacherPortalGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('Authentication required');
    }

    // Teacher Portal accessible by TEACHER role (and ADMIN for management access)
    const hasAccess = user.roles?.includes(Role.TEACHER) || user.roles?.includes(Role.ADMIN);

    if (!hasAccess) {
      throw new ForbiddenException('Access denied: Teacher Portal requires Teacher role');
    }

    return true;
  }
}