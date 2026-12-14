import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../database/database.module';
import { RecruiterRoleGuard } from '../company/guards/recruiter-role.guard';
import { UsersModule } from '../users/users.module';
import { SkillsController } from './skills.controller';
import { SkillsService } from './skills.service';

@Module({
  imports: [DatabaseModule, UsersModule],
  controllers: [SkillsController],
  providers: [SkillsService, RecruiterRoleGuard],
  exports: [SkillsService],
})
export class SkillsModule {}
