import { BadRequestException } from '@nestjs/common';
import { CandidateController } from './candidate.controller';
import { CandidateService } from './candidate.service';

const COMPANY_ID = 'cccccccc-cccc-cccc-cccc-cccccccccccc';
const recruiter = {
  sub: 'user-1',
  email: 'r@example.com',
  companyId: COMPANY_ID,
};

describe('CandidateController', () => {
  let controller: CandidateController;
  let candidateService: Record<string, jest.Mock>;

  beforeEach(() => {
    candidateService = {
      createCandidateForCompany: jest.fn(),
      findAllRecruiterView: jest.fn(),
      findByEmailForCompany: jest.fn(),
      getCandidateRecruiterView: jest.fn(),
      getCandidateProfile: jest.fn(),
      updateCandidateForCompany: jest.fn(),
    };

    controller = new CandidateController(
      candidateService as unknown as CandidateService,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('createCandidate scopes creation to the recruiter company', async () => {
    const dto = { fullName: 'Test' } as never;
    await controller.createCandidate(recruiter, dto);
    expect(candidateService.createCandidateForCompany).toHaveBeenCalledWith(
      COMPANY_ID,
      dto,
    );
  });

  it('findAllRecruiterView passes the recruiter company', async () => {
    await controller.findAllRecruiterView(recruiter);
    expect(candidateService.findAllRecruiterView).toHaveBeenCalledWith(
      COMPANY_ID,
    );
  });

  it('findByEmail searches only within the recruiter company', async () => {
    await controller.findByEmail(recruiter, 'x@y.com');
    expect(candidateService.findByEmailForCompany).toHaveBeenCalledWith(
      COMPANY_ID,
      'x@y.com',
    );
  });

  it('getCandidateRecruiterView passes company and id', async () => {
    const id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
    await controller.getCandidateRecruiterView(recruiter, id);
    expect(candidateService.getCandidateRecruiterView).toHaveBeenCalledWith(
      COMPANY_ID,
      id,
    );
  });

  it('getCandidateProfile passes company and id', async () => {
    const id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
    await controller.getCandidateProfile(recruiter, id);
    expect(candidateService.getCandidateProfile).toHaveBeenCalledWith(
      COMPANY_ID,
      id,
    );
  });

  it('updateCandidate passes company, id and dto', async () => {
    const id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
    const dto = { fullName: 'Updated' } as never;
    await controller.updateCandidate(recruiter, id, dto);
    expect(candidateService.updateCandidateForCompany).toHaveBeenCalledWith(
      COMPANY_ID,
      id,
      dto,
    );
  });

  it('rejects recruiters without a company', () => {
    expect(() =>
      controller.findAllRecruiterView({ ...recruiter, companyId: null }),
    ).toThrow(BadRequestException);
    expect(candidateService.findAllRecruiterView).not.toHaveBeenCalled();
  });
});
