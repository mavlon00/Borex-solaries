import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';

import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PremiumEntitlementGuard } from './premium-entitlement.guard';
import { SubscriptionService } from './subscription.service';
import {
  SubscriptionCurrent,
  SubscriptionEntitlements,
  SubscriptionPlansResponse,
} from './subscription.types';

@Controller('subscriptions')
export class SubscriptionController {
  constructor(private readonly service: SubscriptionService) {}

  @Get('plans')
  plans(): SubscriptionPlansResponse {
    return this.service.getPlans();
  }

  @Get('current')
  @UseGuards(JwtAuthGuard)
  current(
    @CurrentUser() user: { id: string } | undefined,
  ): Promise<SubscriptionCurrent> {
    return this.service.getCurrent(user!.id);
  }

  @Get('entitlements')
  @UseGuards(JwtAuthGuard)
  entitlements(
    @CurrentUser() user: { id: string } | undefined,
  ): Promise<SubscriptionEntitlements> {
    return this.service.getEntitlements(user!.id);
  }

  @Post('trials')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(JwtAuthGuard)
  startTrial(
    @CurrentUser() user: { id: string } | undefined,
  ): Promise<SubscriptionCurrent> {
    return this.service.startTrial(user!.id);
  }

  @Post('cancel')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  cancel(
    @CurrentUser() user: { id: string } | undefined,
  ): Promise<SubscriptionCurrent> {
    return this.service.cancel(user!.id);
  }

  @Get('premium-access')
  @UseGuards(JwtAuthGuard, PremiumEntitlementGuard)
  premiumAccess(): { premium: true } {
    return { premium: true };
  }
}
