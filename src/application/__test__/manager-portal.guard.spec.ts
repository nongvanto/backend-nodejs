import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Role } from '@domain/entities/enums/role.enum';
import { ManagerPortalGuard } from '@application/auth/guards/manager-portal.guard';

describe('ManagerPortalGuard', () => {
  let guard: ManagerPortalGuard;
  let mockExecutionContext: Partial<ExecutionContext>;
  let mockRequest: any;

  beforeEach(() => {
    guard = new ManagerPortalGuard();
    mockRequest = {};
    mockExecutionContext = {
      switchToHttp: () => ({
        getRequest: () => mockRequest,
      }),
    } as any;
  });

  it('should be defined', () => {
    expect(guard).toBeDefined();
  });

  it('should allow access for users with MANAGER role', () => {
    mockRequest.user = { roles: [Role.MANAGER] };

    const result = guard.canActivate(mockExecutionContext as ExecutionContext);

    expect(result).toBe(true);
  });

  it('should allow access for users with ADMIN role', () => {
    mockRequest.user = { roles: [Role.ADMIN] };

    const result = guard.canActivate(mockExecutionContext as ExecutionContext);

    expect(result).toBe(true);
  });

  it('should allow access for users with both MANAGER and ADMIN roles', () => {
    mockRequest.user = { roles: [Role.MANAGER, Role.ADMIN] };

    const result = guard.canActivate(mockExecutionContext as ExecutionContext);

    expect(result).toBe(true);
  });

  it('should deny access for users with only TEACHER role', () => {
    mockRequest.user = { roles: [Role.TEACHER] };

    expect(() => guard.canActivate(mockExecutionContext as ExecutionContext))
      .toThrow(ForbiddenException);
  });

  it('should deny access for users with only USER role', () => {
    mockRequest.user = { roles: [Role.USER] };

    expect(() => guard.canActivate(mockExecutionContext as ExecutionContext))
      .toThrow(ForbiddenException);
  });

  it('should deny access for users with no roles', () => {
    mockRequest.user = { roles: [] };

    expect(() => guard.canActivate(mockExecutionContext as ExecutionContext))
      .toThrow(ForbiddenException);
  });

  it('should deny access for unauthenticated users', () => {
    mockRequest.user = null;

    expect(() => guard.canActivate(mockExecutionContext as ExecutionContext))
      .toThrow(ForbiddenException);
  });

  it('should deny access when user is undefined', () => {
    mockRequest.user = undefined;

    expect(() => guard.canActivate(mockExecutionContext as ExecutionContext))
      .toThrow(ForbiddenException);
  });
});