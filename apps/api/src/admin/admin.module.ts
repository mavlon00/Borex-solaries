import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';
import { AdminController } from './admin.controller';
import { InternalAccessService } from './internal-access.service';
import { SuperAdminGuard } from './super-admin.guard';

@Module({
  imports: [AuthModule],
  controllers: [AdminController],
  providers: [InternalAccessService, SuperAdminGuard],
})
export class AdminModule {}
