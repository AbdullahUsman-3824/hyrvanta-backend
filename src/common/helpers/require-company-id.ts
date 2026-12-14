import { BadRequestException } from '@nestjs/common';
import type { JwtPayload } from '../../modules/auth/interfaces/jwt-payload.interface';

/**
 * Returns the recruiter's company id, or rejects the request when the
 * recruiter does not belong to a company yet.
 */
export function requireCompanyId(user: JwtPayload): string {
  if (!user.companyId) {
    throw new BadRequestException('Recruiter must belong to a company');
  }
  return user.companyId;
}
