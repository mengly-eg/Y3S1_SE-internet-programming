import { INestApplication, ValidationPipe } from '@nestjs/common';
import { AllExceptionsFilter } from './all-exceptions.filter.js';

// Shared by main.ts and the e2e tests, so tests run the app exactly as it runs for real
export function configureApp(app: INestApplication) {
  // Validate every request body and query against its DTO class
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // strip properties that are not in the DTO...
      forbidNonWhitelisted: true, // ...or rather, refuse the request with 400
      transform: true, // turn the plain JSON into an instance of the DTO
    }),
  );
  app.useGlobalFilters(new AllExceptionsFilter());
  // Any front end can call the API, so nobody gets CORS errors any more
  app.enableCors({ origin: true, credentials: true });
}
