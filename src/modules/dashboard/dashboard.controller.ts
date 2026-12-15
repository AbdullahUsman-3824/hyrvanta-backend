import { Controller, Get, UseGuards } from '@nestjs/common';
import { requireCompanyId } from '../../common/helpers/require-company-id';
import { User } from '../auth/decorators/user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { RecruiterRoleGuard } from '../company/guards/recruiter-role.guard';
import { DashboardService } from './dashboard.service';

@Controller('dashboard')
@UseGuards(JwtAuthGuard, RecruiterRoleGuard)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  // Get Recruiter Dashboard
  @Get('recruiter')
  getRecruiterDashboard(@User() user: JwtPayload) {
    return this.dashboardService.getRecruiterDashboard(requireCompanyId(user));
  }
}
