import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import {
  json,
  urlencoded,
  type NextFunction,
  type Request,
  type Response,
} from 'express';
import { AppModule } from './app.module';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import {
  createCsrfOriginGuard,
  isOriginAllowed,
  parseAllowedOrigins,
} from './common/security/origin-policy';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    bodyParser: false,
    logger: ['log', 'error', 'warn', 'debug', 'verbose'],
  });

  const isProduction = process.env.NODE_ENV === 'production';
  const corsOrigins = parseAllowedOrigins(process.env.CORS_ORIGIN);

  if (isProduction && corsOrigins === null) {
    console.error(
      'CORS_ORIGIN is not set: cross-origin requests will be refused in production.',
    );
  }

  // Security headers. This server only returns JSON, so the default CSP is safe.
  app.use(helmet());

  // JSON parser
  app.use(
    json({
      strict: false,
    }),
  );

  // Optional: handle form data
  app.use(
    urlencoded({
      extended: true,
    }),
  );
  app.use(cookieParser());
  app.use(createCsrfOriginGuard(corsOrigins, isProduction));

  // Handle stringified JSON bodies
  app.use((req: Request, _res: Response, next: NextFunction) => {
    if (typeof req.body === 'string') {
      try {
        const parsed = JSON.parse(req.body);
        if (parsed && typeof parsed === 'object') {
          req.body = parsed;
        }
      } catch {
        // Let validation handle invalid JSON
      }
    }
    next();
  });

  // Validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // CORS setup
  app.enableCors({
    origin: (requestOrigin, callback) => {
      if (!requestOrigin) {
        return callback(null, true);
      }

      if (isOriginAllowed(requestOrigin, corsOrigins, isProduction)) {
        return callback(null, true);
      }

      return callback(new Error('Not allowed by CORS'), false);
    },
    credentials: true,
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    optionsSuccessStatus: 204,
  });

  const port = Number(process.env.PORT) || 3001;
  await app.listen(port);

  const appUrl = await app.getUrl();
  console.log(`Server running on ${appUrl} (port: ${port})`);
}

void bootstrap();
