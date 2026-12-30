import 'reflect-metadata';

import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';

import { AppModule } from './app.module';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter';
import { TimeoutInterceptor } from './common/interceptors/timeout.interceptor';
import { credentialedCorsOptions } from './common/security/cors';
import { configureCsrf } from './common/security/csrf';
import { EnvironmentVariables } from './config/environment';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, { rawBody: true });
  const configService = app.get<ConfigService<EnvironmentVariables, true>>(ConfigService);
  const logger = new Logger('Bootstrap');

  app.use(helmet());
  configureCsrf(configService);
  app.use(cookieParser());
  app.enableCors(
    credentialedCorsOptions(
      configService.get('CORS_ORIGINS', { infer: true }),
    ),
  );
  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );
  app.useGlobalFilters(new GlobalExceptionFilter());
  app.useGlobalInterceptors(new TimeoutInterceptor(25_000));
  app.enableShutdownHooks();

  const port = configService.get('PORT', { infer: true });
  const server = await app.listen(port, '0.0.0.0');
  server.requestTimeout = 30_000;
  server.headersTimeout = 35_000;
  logger.log(`Borex Solaris API listening on port ${port}`);
}

bootstrap().catch((error: unknown) => {
  const logger = new Logger('Bootstrap');
  logger.error(
    JSON.stringify({
      event: 'application.bootstrap_failed',
      errorType: error instanceof Error ? error.name : typeof error,
    }),
  );
  process.exitCode = 1;
});
