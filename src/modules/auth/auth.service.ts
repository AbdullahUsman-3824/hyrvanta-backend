import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { compare, hash } from 'bcrypt';
import { randomInt } from 'crypto';
import { DatabaseService } from '../../database/database.service';
import type { RegisterDto } from './dto/register.dto';
import type { AuthenticatedUser } from './interfaces/authenticated-user.interface';
import type { JwtPayload } from './interfaces/jwt-payload.interface';
import { MailService } from './mail.service';

type LoginUserResponse = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: string;
  companyId: string | null;
  isVerified: boolean;
  isActive: boolean;
};

type LoginResponse = {
  access_token: string;
  user: LoginUserResponse;
};

const INVALID_CODE_MESSAGE = 'Invalid or expired code. Request a new one.';
const PASSWORD_RESET_SENT_MESSAGE =
  'If an account exists for this email, a reset code has been sent.';
const VERIFICATION_RESENT_MESSAGE =
  'If a sign-up is pending for this email, a new code has been sent.';

@Injectable()
export class AuthService {
  private readonly otpTtlMs = 10 * 60 * 1000;
  private readonly maxOtpAttempts = 5;
  // Wrong guesses per code. After maxOtpAttempts the code itself is deleted,
  // so the limit holds even when requests reach different server instances.
  private readonly failedOtpAttempts = new Map<string, number>();

  constructor(
    private readonly jwtService: JwtService,
    private readonly db: DatabaseService,
    private readonly mailService: MailService,
  ) {}

  // ==========================================
  // CONTROLLER METHODS
  // ==========================================

  // POST /auth/register
  async initiateRegister(registerDto: RegisterDto) {
    const email = registerDto.email.trim().toLowerCase();
    const existingUser = await this.db.user.findUnique({ where: { email } });

    if (existingUser) {
      throw new BadRequestException('Email is already registered');
    }

    const pendingRegistration = await this.db.pendingUserRegistration.upsert({
      where: { email },
      create: {
        fullName: registerDto.fullName,
        email,
        passwordHash: await hash(registerDto.password, 10),
        phone: registerDto.phone,
        role: registerDto.role ?? 'recruiter',
      },
      update: {
        fullName: registerDto.fullName,
        passwordHash: await hash(registerDto.password, 10),
        phone: registerDto.phone,
        role: registerDto.role ?? 'recruiter',
      },
    });
    const otp = this.generateOtp();

    await this.storeUserOtp(pendingRegistration.id, otp);
    this.failedOtpAttempts.delete(`verify:${pendingRegistration.email}`);
    await this.mailService.sendVerificationOtp(pendingRegistration.email, otp);

    return {
      message: 'Registration successful. OTP sent to email.',
    };
  }

  // POST /auth/verify-email
  async verifyEmail(email: string, otp: string) {
    const normalizedEmail = email.trim().toLowerCase();
    const pendingRegistration =
      await this.db.pendingUserRegistration.findUnique({
        where: { email: normalizedEmail },
        select: {
          id: true,
          fullName: true,
          email: true,
          passwordHash: true,
          phone: true,
          role: true,
          emailVerificationOtp: {
            select: {
              otpHash: true,
              expiresAt: true,
            },
          },
        },
      });

    if (!pendingRegistration?.emailVerificationOtp) {
      throw new BadRequestException(INVALID_CODE_MESSAGE);
    }

    if (
      pendingRegistration.emailVerificationOtp.expiresAt.getTime() < Date.now()
    ) {
      throw new BadRequestException(
        'OTP has expired. Please request a new one.',
      );
    }

    const isOtpValid = await compare(
      otp,
      pendingRegistration.emailVerificationOtp.otpHash,
    );

    if (!isOtpValid) {
      await this.recordFailedOtpAttempt(`verify:${normalizedEmail}`, () =>
        this.db.emailVerificationOtp.deleteMany({
          where: { pendingUserRegistrationId: pendingRegistration.id },
        }),
      );
      throw new BadRequestException(INVALID_CODE_MESSAGE);
    }

    this.failedOtpAttempts.delete(`verify:${normalizedEmail}`);

    const user = await this.db.$transaction(async (transaction) => {
      const createdUser = await transaction.user.create({
        data: {
          fullName: pendingRegistration.fullName,
          email: pendingRegistration.email,
          password: pendingRegistration.passwordHash,
          phone: pendingRegistration.phone,
          role: pendingRegistration.role,
          companyId: null,
          isVerified: true,
        },
        omit: { password: true },
      });

      await transaction.pendingUserRegistration.delete({
        where: { id: pendingRegistration.id },
      });

      return createdUser;
    });

    // The code proves the person owns the email and they chose the password
    // moments ago, so sign them in here instead of asking for it again.
    const session = await this.login(user);

    return {
      message: 'Email verified successfully. Account created.',
      ...session,
    };
  }

  // POST /auth/resend-otp
  async resendOtp(email: string) {
    const normalizedEmail = email.trim().toLowerCase();
    const pendingRegistration =
      await this.db.pendingUserRegistration.findUnique({
        where: { email: normalizedEmail },
        select: {
          id: true,
          email: true,
        },
      });

    if (!pendingRegistration) {
      return { message: VERIFICATION_RESENT_MESSAGE };
    }

    const otp = this.generateOtp();
    await this.storeUserOtp(pendingRegistration.id, otp);
    this.failedOtpAttempts.delete(`verify:${pendingRegistration.email}`);
    await this.mailService.sendVerificationOtp(pendingRegistration.email, otp);

    return { message: VERIFICATION_RESENT_MESSAGE };
  }

  // POST /auth/login
  async validateUser(
    email: string,
    password: string,
  ): Promise<AuthenticatedUser> {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await this.db.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const { password: hashedPassword, ...sanitizedUser } = user;

    const isPasswordValid = await compare(password, hashedPassword);

    // Account state is only revealed to someone who already knows the password.
    if (!isPasswordValid || !user.isActive) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (!user.isVerified) {
      throw new UnauthorizedException('Email is not verified');
    }

    return sanitizedUser;
  }

  // POST /auth/login
  async login(user: AuthenticatedUser): Promise<LoginResponse> {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      companyId: user.companyId,
    };

    return {
      access_token: await this.jwtService.signAsync(payload),
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        role: user.role,
        companyId: user.companyId,
        isVerified: user.isVerified,
        isActive: user.isActive,
      },
    };
  }

  // POST /auth/forgot-password
  async forgotPassword(email: string) {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await this.db.user.findUnique({
      where: { email: normalizedEmail },
      select: {
        id: true,
        email: true,
        isVerified: true,
      },
    });

    // Same answer whether or not the account exists, so the endpoint cannot
    // be used to find out which emails are registered.
    if (!user || !user.isVerified) {
      return { message: PASSWORD_RESET_SENT_MESSAGE };
    }

    const otp = this.generateOtp();
    const otpHash = await hash(otp, 10);
    const expiresAt = new Date(Date.now() + this.otpTtlMs);

    await this.db.passwordResetOtp.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        otpHash,
        expiresAt,
      },
      update: {
        otpHash,
        expiresAt,
      },
    });

    this.failedOtpAttempts.delete(`reset:${normalizedEmail}`);
    await this.mailService.sendPasswordResetOtp(user.email, otp);

    return { message: PASSWORD_RESET_SENT_MESSAGE };
  }

  // POST /auth/reset-password
  async resetPassword(email: string, otp: string, newPassword: string) {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await this.db.user.findUnique({
      where: { email: normalizedEmail },
      select: {
        id: true,
        passwordResetOtp: {
          select: {
            otpHash: true,
            expiresAt: true,
          },
        },
      },
    });

    if (!user?.passwordResetOtp) {
      throw new BadRequestException(INVALID_CODE_MESSAGE);
    }

    if (user.passwordResetOtp.expiresAt.getTime() < Date.now()) {
      throw new BadRequestException(
        'OTP has expired. Please request a new one.',
      );
    }

    const isOtpValid = await compare(otp, user.passwordResetOtp.otpHash);

    if (!isOtpValid) {
      await this.recordFailedOtpAttempt(`reset:${normalizedEmail}`, () =>
        this.db.passwordResetOtp.deleteMany({ where: { userId: user.id } }),
      );
      throw new BadRequestException(INVALID_CODE_MESSAGE);
    }

    this.failedOtpAttempts.delete(`reset:${normalizedEmail}`);

    const passwordHash = await hash(newPassword, 10);

    await this.db.$transaction(
      [
        this.db.user.update({
          where: { id: user.id },
          data: {
            password: passwordHash,
          },
        }),
        this.db.passwordResetOtp.delete({
          where: { userId: user.id },
        }),
      ],
      { timeout: 10000 },
    );

    return { message: 'Password reset successfully' };
  }

  // ==========================================
  // CROSS-MODULE METHODS
  // ==========================================

  async register(registerDto: RegisterDto) {
    return this.initiateRegister(registerDto);
  }

  // ==========================================
  // PRIVATE HELPER METHODS
  // ==========================================

  private async recordFailedOtpAttempt(
    key: string,
    invalidateOtp: () => Promise<unknown>,
  ) {
    const attempts = (this.failedOtpAttempts.get(key) ?? 0) + 1;

    if (attempts >= this.maxOtpAttempts) {
      this.failedOtpAttempts.delete(key);
      await invalidateOtp();
      return;
    }

    this.failedOtpAttempts.set(key, attempts);
  }

  private generateOtp(): string {
    return randomInt(0, 1000000).toString().padStart(6, '0');
  }

  private async storeUserOtp(
    pendingUserRegistrationId: string,
    otp: string,
  ): Promise<Date> {
    const expiresAt = new Date(Date.now() + this.otpTtlMs);
    const otpHash = await hash(otp, 10);

    await this.db.emailVerificationOtp.upsert({
      where: { pendingUserRegistrationId },
      create: {
        pendingUserRegistrationId,
        otpHash,
        expiresAt,
      },
      update: {
        otpHash,
        expiresAt,
      },
    });

    return expiresAt;
  }
}
