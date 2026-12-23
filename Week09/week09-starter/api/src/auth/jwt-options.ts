import type { JwtModuleOptions } from '@nestjs/jwt';

// Falls back to a default so the app also starts when someone forgot the .env file
export function jwtOptions(env: NodeJS.ProcessEnv = process.env): JwtModuleOptions {
  return {
    secret: env.JWT_SECRET ?? 'secret',
    signOptions: { expiresIn: '1h' },
  };
}
