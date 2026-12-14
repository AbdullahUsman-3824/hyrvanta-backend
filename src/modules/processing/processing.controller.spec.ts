import { NotFoundException } from '@nestjs/common';
import { ProcessingController } from './processing.controller';
import type { ApplicationProcessingProducer } from './producers/application-processing.producer';
import type { JobProcessingService } from './services/job-processing.service';

const COMPANY_ID = 'cccccccc-cccc-cccc-cccc-cccccccccccc';
const JOB_ID = '11111111-1111-1111-1111-111111111111';
const recruiter = {
  sub: 'user-1',
  email: 'r@example.com',
  companyId: COMPANY_ID,
};

describe('ProcessingController ownership', () => {
  let producer: Record<string, jest.Mock>;
  let jobProcessing: Record<string, jest.Mock>;
  let controller: ProcessingController;

  beforeEach(() => {
    producer = {
      retryApplication: jest.fn(),
      retryFailedApplicationsForJob: jest.fn(),
      reprocessAllApplicationsForJob: jest.fn(),
    };
    jobProcessing = {
      assertJobOwnedByCompany: jest.fn(),
      assertApplicationOwnedByCompany: jest.fn(),
      getStatusByJobId: jest.fn().mockResolvedValue({ status: 'DONE' }),
      getOrCreate: jest.fn(),
    };
    controller = new ProcessingController(
      producer as unknown as ApplicationProcessingProducer,
      jobProcessing as unknown as JobProcessingService,
    );
  });

  it('does not reprocess a job owned by another company', async () => {
    jobProcessing.assertJobOwnedByCompany.mockRejectedValue(
      new NotFoundException(),
    );

    await expect(
      controller.reprocessJob(recruiter, JOB_ID),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(jobProcessing.assertJobOwnedByCompany).toHaveBeenCalledWith(
      COMPANY_ID,
      JOB_ID,
    );
    expect(producer.reprocessAllApplicationsForJob).not.toHaveBeenCalled();
  });

  it('does not retry an application owned by another company', async () => {
    jobProcessing.assertApplicationOwnedByCompany.mockRejectedValue(
      new NotFoundException(),
    );

    await expect(
      controller.retryApplication(recruiter, JOB_ID),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(producer.retryApplication).not.toHaveBeenCalled();
  });

  it('does not reveal status of another company job', async () => {
    jobProcessing.assertJobOwnedByCompany.mockRejectedValue(
      new NotFoundException(),
    );

    await expect(
      controller.jobStatus(recruiter, JOB_ID),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(jobProcessing.getStatusByJobId).not.toHaveBeenCalled();
  });

  it('retries failed applications for an owned job', async () => {
    await controller.retryFailedForJob(recruiter, JOB_ID);
    expect(producer.retryFailedApplicationsForJob).toHaveBeenCalledWith(JOB_ID);
  });
});
