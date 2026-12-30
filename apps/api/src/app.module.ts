import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { AdminModule } from './admin/admin.module';
import { AuthModule } from './auth/auth.module';
import { RequestLoggerMiddleware } from './common/middleware/request-logger.middleware';
import { csrfProtection } from './common/security/csrf';
import { validateEnvironment } from './config/environment';
import { DatabaseModule } from './database/database.module';
import { HealthModule } from './health/health.module';
import { ApplianceModule } from './persistence/appliance.module';
import { CalculationModule } from './persistence/calculation.module';
import { EngineeringModule } from './engineering/engineering.module';
import { ObservabilityModule } from './common/observability/observability.module';
import { NoteModule } from './persistence/note.module';
import { ProfileModule } from './profile/profile.module';
import { ProjectModule } from './persistence/project.module';
import { SubscriptionModule } from './subscriptions/subscription.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['../../.env', '.env', 'apps/api/.env'],
      validate: validateEnvironment,
    }),
    DatabaseModule,
    ObservabilityModule,
    HealthModule,
    AuthModule,
    AdminModule,
    ApplianceModule,
    ProjectModule,
    CalculationModule,
    EngineeringModule,
    NoteModule,
    ProfileModule,
    SubscriptionModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestLoggerMiddleware, csrfProtection).forRoutes('*');
  }
}
