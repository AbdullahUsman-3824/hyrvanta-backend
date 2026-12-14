import { randomUUID } from 'node:crypto';
import { ForbiddenException } from '@nestjs/common';
import type { Express } from 'express';
import { ApplicationController } from './application.controller';
import type { ApplicationService } from './application.service';
import type { ShortlistingService } from './shortlisting.service';

const COMPANY_ID = randomUUID();
const OTHER_COMPANY_ID = randomUUID();
const recruiter = {
  sub: 'user-1',
  email: 'r@example.com',
  companyId: COMPANY_ID,
};

function applicationData(companyId: string) {
  return JSON.stringify({
    personal: { firstName: 'Alice', lastName: 'Doe' },
    education: [],
    experience: [],
    skills: [],
    jobId: randomUUID(),
    companyId,
  });
}

describe('ApplicationController.applyWithParsedData', () => {
  const applicationService = { applyWithParsedData: jest.fn() };
  const controller = new ApplicationController(
    applicationService as unknown as ApplicationService,
    {} as ShortlistingService,
  );
  const file = { originalname: 'cv.pdf' } as Express.Multer.File;

  beforeEach(() => applicationService.applyWithParsedData.mockReset());

  it('refuses to add an application to another company', async () => {
    await expect(
      controller.applyWithParsedData(
        recruiter,
        file,
        applicationData(OTHER_COMPANY_ID),
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(applicationService.applyWithParsedData).not.toHaveBeenCalled();
  });

  it('accepts an application for the recruiter company', async () => {
    await controller.applyWithParsedData(
      recruiter,
      file,
      applicationData(COMPANY_ID),
    );
    expect(applicationService.applyWithParsedData).toHaveBeenCalled();
  });
});
