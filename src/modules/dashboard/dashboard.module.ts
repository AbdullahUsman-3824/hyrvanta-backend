import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { RecruiterRoleGuard } from '../company/guards/recruiter-role.guard';
import { DatabaseModule } from '../../database/database.module';
import { UsersModule } from '../users/users.module';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';

@Module({
  imports: [DatabaseModule, AuthModule, UsersModule],
  controllers: [DashboardController],
  providers: [DashboardService, RecruiterRoleGuard],
  exports: [DashboardService],
})
export class DashboardModule {}
