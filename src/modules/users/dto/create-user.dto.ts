import {
  IsEmail,
  IsOptional,
  IsString,
  Matches,
  MinLength,
} from 'class-validator';

export class CreateUserDto {
  @IsString()
  @MinLength(2)
  fullName!: string;

  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(8)
  password!: string;

  @IsString()
  @Matches(/^\+?\d{7,15}$/, {
    message: 'phone must contain 7 to 15 digits, optionally prefixed with +',
  })
  phone!: string;

  @IsOptional()
  @IsString()
  role?: string;
}
