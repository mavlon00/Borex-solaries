import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';

import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { GrantInternalAccessDto } from './dtos/grant-internal-access.dto';
import { InternalAccessService } from './internal-access.service';
import { SuperAdminGuard } from './super-admin.guard';

@Controller('admin/internal-access')
@UseGuards(JwtAuthGuard, SuperAdminGuard)
export class AdminController {
  constructor(private readonly internalAccess: InternalAccessService) {}

  @Get()
  list() {
    return this.internalAccess.list();
  }

  @Post()
  grant(
    @CurrentUser() user: { id: string } | undefined,
    @Body() dto: GrantInternalAccessDto,
  ) {
    return this.internalAccess.grant(user!.id, dto);
  }

  @Delete(':grantId')
  revoke(
    @CurrentUser() user: { id: string } | undefined,
    @Param('grantId') grantId: string,
  ) {
    return this.internalAccess.revoke(user!.id, grantId);
  }
}
