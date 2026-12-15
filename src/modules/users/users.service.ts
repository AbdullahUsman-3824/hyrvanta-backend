import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { compare, hash } from 'bcrypt';
import { Prisma } from '@prisma/client';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { DatabaseService } from '../../database/database.service';

const userPublicSelect = {
  id: true,
  fullName: true,
  email: true,
  phone: true,
  role: true,
  companyId: true,
  isVerified: true,
  isActive: true,
  lastLogin: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;

@Injectable()
export class UsersService {
  constructor(private readonly db: DatabaseService) {}

  // ==========================================
  // CONTROLLER METHODS
  // ==========================================

  // GET /users
  async findAll(requesterId: string) {
    // Only list the requester's own teammates (or just themselves when they
    // have no company yet), never every account on the platform.
    const requester = await this.db.user.findUnique({
      where: { id: requesterId },
      select: { companyId: true },
    });

    return this.db.user.findMany({
      where: requester?.companyId
        ? { companyId: requester.companyId }
        : { id: requesterId },
      orderBy: { createdAt: 'desc' },
      select: userPublicSelect,
    });
  }

  // GET /users/:id
  // GET /auth/session
  async findOne(id: string) {
    const user = await this.db.user.findUnique({
      where: { id },
      select: userPublicSelect,
    });

    if (!user) {
      throw new NotFoundException(`User with id ${id} not found`);
    }

    return user;
  }

  // PATCH /users/:id
  async update(id: string, updateUserDto: UpdateUserDto) {
    try {
      return await this.db.user.update({
        where: { id },
        data: {
          fullName: updateUserDto.fullName,
          phone: updateUserDto.phone,
          isActive: updateUserDto.isActive,
        },
        select: userPublicSelect,
      });
    } catch (error: unknown) {
      if (this.hasPrismaErrorCode(error, 'P2025')) {
        throw new NotFoundException(`User with id ${id} not found`);
      }
      throw error;
    }
  }

  // DELETE /users/:id
  async remove(id: string) {
    const user = await this.db.user.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!user) {
      throw new NotFoundException(`User with id ${id} not found`);
    }

    try {
      return await this.db.user.delete({
        where: { id },
        select: userPublicSelect,
      });
    } catch (error: unknown) {
      if (this.hasPrismaErrorCode(error, 'P2003')) {
        throw new ConflictException(
          'User cannot be deleted because it is referenced by other records',
        );
      }
      if (this.hasPrismaErrorCode(error, 'P2014')) {
        throw new ConflictException(
          'User cannot be deleted because it is referenced by other records',
        );
      }
      if (this.hasPrismaErrorCode(error, 'P2025')) {
        throw new NotFoundException(`User with id ${id} not found`);
      }
      throw error;
    }
  }

  // PATCH /users/:id/password
  async changePassword(id: string, dto: ChangePasswordDto) {
    const user = await this.db.user.findUnique({
      where: { id },
      select: { id: true, password: true },
    });

    if (!user) {
      throw new NotFoundException(`User with id ${id} not found`);
    }

    const isCurrentPasswordValid = await compare(
      dto.currentPassword,
      user.password,
    );
    if (!isCurrentPasswordValid) {
      throw new BadRequestException('Current password is incorrect');
    }

    await this.db.user.update({
      where: { id },
      data: { password: await hash(dto.newPassword, 10) },
    });

    return { message: 'Password updated' };
  }

  // ==========================================
  // CROSS-MODULE METHODS
  // ==========================================

  async findByEmail(email: string) {
    return this.db.user.findUnique({
      where: { email: this.normalizeEmail(email) },
    });
  }

  async create(createUserDto: CreateUserDto) {
    const email = this.normalizeEmail(createUserDto.email);
    const hashedPassword = await hash(createUserDto.password, 10);

    const existingUser = await this.db.user.findUnique({
      where: { email },
    });
    if (existingUser) {
      throw new BadRequestException('Email is already registered');
    }

    try {
      return await this.db.user.create({
        data: {
          ...createUserDto,
          password: hashedPassword,
          role: createUserDto.role ?? 'recruiter',
          email,
          companyId: null,
        },
        select: userPublicSelect,
      });
    } catch (error: unknown) {
      if (this.hasPrismaErrorCode(error, 'P2002')) {
        throw new BadRequestException('Email is already registered');
      }
      throw error;
    }
  }

  // ==========================================
  // PRIVATE HELPER METHODS
  // ==========================================

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  private hasPrismaErrorCode(error: unknown, code: string): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as { code?: string }).code === code
    );
  }
}
