import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { requireCompanyId } from '../../common/helpers/require-company-id';
import { User } from '../auth/decorators/user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { RecruiterRoleGuard } from '../company/guards/recruiter-role.guard';
import { CreateSkillDto } from './dto/create-skill.dto';
import { FindSkillsDto } from './dto/find-skills.dto';
import { UpdateSkillDto } from './dto/update-skill.dto';
import { SkillsService } from './skills.service';

@Controller('skills')
@UseGuards(JwtAuthGuard, RecruiterRoleGuard)
export class SkillsController {
  constructor(private readonly skillsService: SkillsService) {}

  // Create Skill
  @Post()
  create(@Body() createSkillDto: CreateSkillDto) {
    return this.skillsService.create(createSkillDto);
  }

  // Get All Skills
  @Get()
  findAll(@Query() query: FindSkillsDto) {
    return this.skillsService.findAll(query);
  }

  // Get Skill Categories
  @Get('categories')
  findCategories() {
    return this.skillsService.findCategories();
  }

  // Get Skill By ID
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.skillsService.findOne(id);
  }

  // Update Skill
  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateSkillDto: UpdateSkillDto,
    @User() user: JwtPayload,
  ) {
    return this.skillsService.update(
      id,
      updateSkillDto,
      requireCompanyId(user),
    );
  }

  // Delete Skill
  @Delete(':id')
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @User() user: JwtPayload,
  ) {
    return this.skillsService.remove(id, requireCompanyId(user));
  }
}
