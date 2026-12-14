import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { Express } from 'express';
import { User } from '../auth/decorators/user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { CompanyService } from './company.service';
import { CreateCompanyDto } from './dto/create-company.dto';
import { UpdateCompanyDto } from './dto/update-company.dto';
import { RecruiterRoleGuard } from './guards/recruiter-role.guard';

interface CompanyUploadedFiles {
  logo?: Express.Multer.File[];
  banner?: Express.Multer.File[];
  verificationDocuments?: Express.Multer.File[];
}

const companyFileFields = FileFieldsInterceptor(
  [
    { name: 'logo', maxCount: 1 },
    { name: 'banner', maxCount: 1 },
    { name: 'verificationDocuments', maxCount: 5 },
  ],
  {
    limits: {
      fileSize: 5 * 1024 * 1024, // 5MB per file
    },
  },
);

@Controller('companies')
@UseGuards(JwtAuthGuard, RecruiterRoleGuard)
export class CompanyController {
  constructor(private readonly companyService: CompanyService) {}

  // Create Company
  @Post()
  @UseInterceptors(companyFileFields)
  create(
    @User() user: JwtPayload,
    @Body() dto: CreateCompanyDto,
    @UploadedFiles() files: CompanyUploadedFiles,
  ) {
    return this.companyService.create(
      user.sub,
      dto,
      this.toCompanyFiles(files),
    );
  }

  // Get All Companies
  @Get()
  findAll(@User() user: JwtPayload) {
    return this.companyService.findAll(user.sub);
  }

  // Get Company By ID
  @Get(':id')
  findOne(@User() user: JwtPayload, @Param('id', ParseUUIDPipe) id: string) {
    return this.companyService.findOne(user.sub, id);
  }

  // Update Company
  @Patch(':id')
  @UseInterceptors(companyFileFields)
  update(
    @User() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCompanyDto,
    @UploadedFiles() files: CompanyUploadedFiles,
  ) {
    return this.companyService.update(
      user.sub,
      id,
      dto,
      this.toCompanyFiles(files),
    );
  }

  // Delete Company
  @Delete(':id')
  remove(@User() user: JwtPayload, @Param('id', ParseUUIDPipe) id: string) {
    return this.companyService.remove(user.sub, id);
  }

  // Get Company Verification Document URLs
  @Get(':id/verification-documents')
  getVerificationDocumentUrls(
    @User() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.companyService.getVerificationDocumentSignedUrls(user.sub, id);
  }

  // Get Company Statistics
  @Get(':id/stats')
  getStats(@User() user: JwtPayload, @Param('id', ParseUUIDPipe) id: string) {
    return this.companyService.getCompanyStats(user.sub, id);
  }

  private toCompanyFiles(files: CompanyUploadedFiles) {
    return {
      logo: files.logo?.[0],
      banner: files.banner?.[0],
      verificationDocuments: files.verificationDocuments,
    };
  }
}
