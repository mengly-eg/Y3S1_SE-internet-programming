import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import type { AuthUser, JwtPayload } from './auth-user.js';

// Runs before the route handler. Lets the request through only if it carries
// a valid token:  Authorization: Bearer <token>
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<Request & { user?: AuthUser }>();
    // TODO B3:
    //  - read the Authorization header; it must be "Bearer <token>", otherwise 401
    //  - this.jwt.verifyAsync<JwtPayload>(token) checks the signature and expiry; if it throws, 401
    //  - put { id: payload.sub, email: payload.email, role: payload.role } on request.user
    void [UnauthorizedException, request, {} as JwtPayload];
    throw new Error('TODO B3'); // ...and finally return true
  }
}
