import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import { join } from 'path';
import { mkdirSync, readFileSync } from 'fs';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';

// HTTPS solo si existe TLS_DOMAIN (en producción). En local sigue en HTTP.
function getHttpsOptions() {
  const domain = process.env.TLS_DOMAIN;
  if (!domain) return undefined;
  const dir = join('/etc/letsencrypt/live', domain);
  return {
    key: readFileSync(join(dir, 'privkey.pem')),
    cert: readFileSync(join(dir, 'fullchain.pem')),
  };
}

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    httpsOptions: getHttpsOptions(),
  });

  // Asegurar directorio de almacenamiento de imágenes y exponer servidor de archivos estáticos
  const uploadsPath = join(process.cwd(), 'uploads', 'productos');
  mkdirSync(uploadsPath, { recursive: true });
  app.useStaticAssets(join(process.cwd(), 'uploads'), {
    prefix: '/uploads/',
  });

  app.use(cookieParser());

  app.enableCors({
    origin: true,
    credentials: true,
  });

  // Prefijo global para las APIs
  app.setGlobalPrefix('api/v1');

  // Activamos ValidationPipe global con las 3 opciones de la clase
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );

  // Filtro global para respuestas de error uniformes
  app.useGlobalFilters(new HttpExceptionFilter());

  // Configuración de Swagger
  const config = new DocumentBuilder()
    .setTitle('Petlove API')
    .setDescription(
      'API del Backend de Petlove para la gestión de clínicas, usuarios y catálogos',
    )
    .setVersion('0.4.0')
    .addBearerAuth()
    .addCookieAuth('access_token')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document);

  await app.listen(process.env.PORT ?? 3000);
}

bootstrap().catch((err) => {
  console.error('Error starting server:', err);
});
