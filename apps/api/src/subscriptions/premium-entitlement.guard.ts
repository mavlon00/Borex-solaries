import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import {
  AuthenticatedRequest,
} from '../auth/jwt-auth.guard';
import { EntitlementService } from './entitlement.service';

@Injectable()
export class PremiumEntitlementGuard implements CanActivate {
  constructor(private readonly entitlements: EntitlementService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<AuthenticatedRequest>();
    if (!request.user) {
      throw new UnauthorizedException('Authentication required');
    }

    const entitlement = await this.entitlements.getEntitlements(
      request.user.id,
    );
    if (!entitlement.premium) {
      throw new ForbiddenException('Premium entitlement required');
    }
    return true;
  }
}
