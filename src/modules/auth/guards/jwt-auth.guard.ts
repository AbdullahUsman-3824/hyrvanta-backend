import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { DatabaseService } from '../../../database/database.service';
import { JwtPayload } from '../interfaces/jwt-payload.interface';

type RequestWithUser = Request & {
  user?: JwtPayload;
};

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly db: DatabaseService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const token = this.extractToken(request);

    if (!token) {
      throw new UnauthorizedException('Missing authorization token');
    }

    let payload: JwtPayload;
    try {
      payload = await this.jwtService.verifyAsync<JwtPayload>(token);
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }

    // A signed token outlives the account: refuse it once the account is
    // deactivated or deleted.
    const account = await this.db.user.findUnique({
      where: { id: payload.sub },
      select: { isActive: true },
    });

    if (!account?.isActive) {
      throw new UnauthorizedException('Invalid or expired token');
    }

    request.user = payload;
    return true;
  }

  private extractToken(request: Request): string | undefined {
    const cookieToken = (request as Request & { cookies?: Record<string, string> })
      .cookies?.token;

    if (cookieToken) {
      return cookieToken;
    }

    // Fallback: Authorization header (future mobile client ke liye useful)
    const authorization = request.headers.authorization;
    if (!authorization) {
      return undefined;
    }

    const [type, token] = authorization.split(' ');
    if (type !== 'Bearer' || !token) {
      return undefined;
    }

    return token;
  }
}