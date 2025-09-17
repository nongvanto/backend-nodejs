// Only For module alias
import 'module-alias/register';
import * as path from 'path';
import * as moduleAlias from 'module-alias';
moduleAlias.addAliases({
  '@domain': path.resolve(__dirname, 'domain'),
  '@application': path.resolve(__dirname, 'application'),
  '@infrastructure': path.resolve(__dirname, 'infrastructure'),
  '@api': path.resolve(__dirname, 'api'),
  '@constants': path.format({ dir: __dirname, name: 'constants' }),
});

// App modules
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { APP_PORT } from '@constants';
import { ValidationPipe, VersioningType } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import * as cookieParser from 'cookie-parser';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Set global API prefix
  app.setGlobalPrefix('api');

  // Enable versioning
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );
  app.use(cookieParser());

  // Swagger configuration
  if (process.env.NODE_ENV !== 'production') {
    const config = new DocumentBuilder()
      .setTitle('ELCT Education Management System API')
      .setDescription('API documentation for ELCT Education Management System with dual portal (Manager & Teacher)')
      .setVersion('1.0')
      .addTag('Auth', 'Authentication and authorization endpoints')
      .addTag('Profile', 'User profile management')
      .addTag('Students', 'Student management (Manager Portal)')
      .addTag('Teachers', 'Teacher management (Manager Portal)')
      .addTag('Courses', 'Course management')
      .addTag('Classes', 'Class management')
      .addTag('Enrollment', 'Student enrollment management')
      .addTag('Teacher Portal', 'Teacher portal with attendance, homework, grades, and analytics')
      .addTag('Manager Portal', 'Manager portal with administrative functions')
      .addBearerAuth()
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/docs', app, document);
  }

  await app.listen(APP_PORT);
  console.log(`🚀 ELCT Education Management System is running on port ${APP_PORT}`);

  if (process.env.NODE_ENV !== 'production') {
    console.log(`📚 Swagger API Documentation: http://localhost:${APP_PORT}/api/docs`);
  }
}
bootstrap();
