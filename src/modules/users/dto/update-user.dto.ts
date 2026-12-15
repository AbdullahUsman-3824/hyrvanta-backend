import {
  IsBoolean,
  IsOptional,
  IsString,
  Matches,
  MinLength,
} from 'class-validator';

/**
 * Fields a user may change on their own account. Email, password and role
 * are deliberately absent: the password has its own endpoint that checks the
 * current password, and role or email changes are not self-service.
 */
export class UpdateUserDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  fullName?: string;

  @IsOptional()
  @IsString()
  @Matches(/^\+?\d{7,15}$/, {
    message: 'phone must contain 7 to 15 digits, optionally prefixed with +',
  })
  phone?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
