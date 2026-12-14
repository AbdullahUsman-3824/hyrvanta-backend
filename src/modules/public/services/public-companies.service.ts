import { Injectable } from '@nestjs/common';
import { CompanyService } from '../../company/company.service';
import { JobsService } from '../../jobs/jobs.service';
import { PublicCompaniesQueryDto } from '../dto/public-companies-query.dto';
import { PublicJobsQueryDto } from '../dto/public-jobs-query.dto';

@Injectable()
export class PublicCompaniesService {
  constructor(
    private readonly companyService: CompanyService,
    private readonly jobsService: JobsService,
  ) {}

  // ==========================================
  // CONTROLLER METHODS
  // ==========================================

  // GET /public/companies
  async findAll(query: PublicCompaniesQueryDto) {
    return this.companyService.findPublicCompanies(query);
  }

  // GET /public/companies/:companySlug
  async findOne(companySlug: string) {
    return this.companyService.findPublicCompanyBySlug(companySlug);
  }

  // GET /public/companies/:companySlug/jobs
  async findJobs(companySlug: string, query: PublicJobsQueryDto) {
    const company =
      await this.companyService.findPublicCompanyBySlug(companySlug);
    return this.jobsService.findPublicJobsByCompanyId(company.id, query);
  }

  // ==========================================
  // CROSS-MODULE METHODS
  // ==========================================

  // ==========================================
  // PRIVATE HELPER METHODS
  // ==========================================
}
