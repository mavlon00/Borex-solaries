import {
  Controller,
  Param,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request, Response } from 'express';

import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PremiumEntitlementGuard } from './premium-entitlement.guard';
import { SubscriptionService } from './subscription.service';
import { PaystackPaymentService, PaymentHistoryResponse } from './payment.service';
import { EnvironmentVariables } from '../config/environment';
import {
  SubscriptionCurrent,
  SubscriptionEntitlements,
  SubscriptionPlansResponse,
} from './subscription.types';

@Controller('subscriptions')
export class SubscriptionController {
  constructor(
    private readonly service: SubscriptionService,
    private readonly payments: PaystackPaymentService,
    private readonly configService: ConfigService<EnvironmentVariables, true>,
  ) {}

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

  @Post('payments/initialize')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(JwtAuthGuard)
  initializePayment(
    @CurrentUser() user: { id: string } | undefined,
  ) {
    return this.payments.initialize(user!.id);
  }

  @Get('payments/verify/:reference')
  @UseGuards(JwtAuthGuard)
  verifyPayment(
    @CurrentUser() user: { id: string } | undefined,
    @Param('reference') reference: string,
  ) {
    return this.payments.verify(user!.id, reference);
  }

  @Get('payments/history')
  @UseGuards(JwtAuthGuard)
  paymentHistory(
    @CurrentUser() user: { id: string } | undefined,
  ): Promise<PaymentHistoryResponse> {
    return this.payments.history(user!.id);
  }

  @Get('payments/callback')
  paymentCallback(
    @Query('reference') reference: string,
    @Res() response: Response,
  ): void {
    const frontendUrl =
      this.configService.get('FRONTEND_URL', { infer: true }) ??
      'http://127.0.0.1:5173';
    const target = new URL('/settings', frontendUrl);
    target.searchParams.set('payment', 'callback');
    if (reference) {
      target.searchParams.set('reference', reference);
    }
    response.redirect(302, target.toString());
  }

  @Post('payments/webhook')
  @HttpCode(HttpStatus.OK)
  async paymentWebhook(
    @Req() request: Request & { rawBody?: Buffer },
  ): Promise<{ status: 'ok'; duplicate: boolean }> {
    const rawBody =
      request.rawBody ?? Buffer.from(JSON.stringify(request.body ?? {}));
    const signature =
      request.header('x-paystack-signature') ?? undefined;
    return this.payments.handleWebhook(rawBody, signature);
  }

  @Get('premium-access')
  @UseGuards(JwtAuthGuard, PremiumEntitlementGuard)
  premiumAccess(): { premium: true } {
    return { premium: true };
  }
}
