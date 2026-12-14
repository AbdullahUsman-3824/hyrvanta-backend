import { Prisma } from '@prisma/client';

export const candidatePublicSelect = {
  id: true,
  fullName: true,
  email: true,
  phone: true,
  linkedinUrl: true,
  portfolioUrl: true,
  location: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.CandidateSelect;

export const candidateProfileSelect = {
  ...candidatePublicSelect,
  _count: {
    select: {
      resumes: true,
      applications: true,
    },
  },
} satisfies Prisma.CandidateSelect;

export const candidateRecruiterSelect = {
  ...candidateProfileSelect,
  resumes: {
    select: {
      id: true,
      resumeUrl: true,
      fileName: true,
      description: true,
      parsedData: true,
      extractedSkills: true,
      extractedExperience: true,
      extractedEducation: true,
      isPrimary: true,
      uploadedAt: true,
    },
    orderBy: {
      uploadedAt: 'desc',
    },
  },
  applications: {
    select: {
      id: true,
      jobId: true,
      companyId: true,
      resumeId: true,
      source: true,
      status: true,
      matchScore: true,
      rankPosition: true,
      isAutoShortlisted: true,
      appliedAt: true,
      updatedAt: true,
      job: {
        select: {
          id: true,
          title: true,
          slug: true,
        },
      },
    },
    orderBy: {
      appliedAt: 'desc',
    },
  },
} satisfies Prisma.CandidateSelect;

/**
 * A recruiter may only see candidates who applied to their own company.
 */
export const candidateCompanyScope = (companyId: string) =>
  ({
    applications: { some: { companyId } },
  }) satisfies Prisma.CandidateWhereInput;

/** Profile select whose counts only include the recruiter's company. */
export const candidateProfileSelectFor = (companyId: string) =>
  ({
    ...candidatePublicSelect,
    _count: {
      select: {
        resumes: { where: { applications: { some: { companyId } } } },
        applications: { where: { companyId } },
      },
    },
  }) satisfies Prisma.CandidateSelect;

/** Recruiter select that hides other companies' applications and resumes. */
export const candidateRecruiterSelectFor = (companyId: string) =>
  ({
    ...candidateProfileSelectFor(companyId),
    resumes: {
      ...candidateRecruiterSelect.resumes,
      where: { applications: { some: { companyId } } },
    },
    applications: {
      ...candidateRecruiterSelect.applications,
      where: { companyId },
    },
  }) satisfies Prisma.CandidateSelect;
