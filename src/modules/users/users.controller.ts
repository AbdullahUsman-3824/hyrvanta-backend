import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { User } from '../auth/decorators/user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { Throttle } from '@nestjs/throttler';
import { ChangePasswordDto } from './dto/change-password.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UsersService } from './users.service';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // Get All Users
  @Get()
  findAll(@User() user: JwtPayload) {
    return this.usersService.findAll(user.sub);
  }

  // Get User By ID
  @Get(':id')
  findOne(@User() user: JwtPayload, @Param('id', ParseUUIDPipe) id: string) {
    this.assertOwnAccount(user, id);
    return this.usersService.findOne(id);
  }

  // Update User
  @Patch(':id')
  update(
    @User() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateUserDto: UpdateUserDto,
  ) {
    this.assertOwnAccount(user, id);
    return this.usersService.update(id, updateUserDto);
  }

  // Delete User
  @Delete(':id')
  remove(@User() user: JwtPayload, @Param('id', ParseUUIDPipe) id: string) {
    this.assertOwnAccount(user, id);
    return this.usersService.remove(id);
  }

  // Change Own Password
  @Patch(':id/password')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  changePassword(
    @User() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ChangePasswordDto,
  ) {
    this.assertOwnAccount(user, id);
    return this.usersService.changePassword(id, dto);
  }

  private assertOwnAccount(user: JwtPayload, id: string) {
    if (user.sub !== id) {
      throw new ForbiddenException('You can only access your own account');
    }
  }
}
