import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { CandidateService } from './candidate.service';
import { DatabaseService } from '../../database/database.service';
import { CreateCandidateDto } from './dto/create-candidate.dto';

const COMPANY_ID = 'cccccccc-cccc-cccc-cccc-cccccccccccc';

describe('CandidateService', () => {
  let service: CandidateService;
  let dbMock: any;

  beforeEach(async () => {
    dbMock = {
      candidate: {
        create: jest.fn(),
        findFirst: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CandidateService,
        { provide: DatabaseService, useValue: dbMock },
      ],
    }).compile();

    service = module.get<CandidateService>(CandidateService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('createCandidate returns existing candidate when email matches', async () => {
    const dto: CreateCandidateDto = {
      fullName: 'Alice Doe',
      email: 'alice@example.com',
    };

    dbMock.candidate.findFirst.mockResolvedValue({
      id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
      fullName: 'Alice Doe',
    });

    const res = await service.createCandidate(dto);

    expect(dbMock.candidate.findFirst).toHaveBeenCalled();
    expect(res).toEqual({
      id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
      fullName: 'Alice Doe',
    });
  });

  it('createCandidate creates when not existing', async () => {
    const dto: CreateCandidateDto = {
      fullName: 'Bob Smith',
      email: 'bob@example.com',
    };

    dbMock.candidate.findFirst.mockResolvedValue(null);
    dbMock.candidate.create.mockResolvedValue({
      id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
      fullName: 'Bob Smith',
    });

    const res = await service.createCandidate(dto);

    expect(dbMock.candidate.create).toHaveBeenCalledWith(
      expect.objectContaining({ select: expect.any(Object) }),
    );
    expect(res).toEqual({
      id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
      fullName: 'Bob Smith',
    });
  });

  it('findByEmail returns null when email missing', async () => {
    const res = await service.findByEmail(undefined);
    expect(res).toBeNull();
  });

  it('getCandidateProfile throws NotFoundException when missing', async () => {
    dbMock.candidate.findFirst.mockResolvedValue(null);

    await expect(
      service.getCandidateProfile(
        COMPANY_ID,
        'cccccccc-cccc-cccc-cccc-cccccccccccc',
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  describe('company scoping', () => {
    const CANDIDATE_ID = '99999999-9999-9999-9999-999999999999';
    const scope = { applications: { some: { companyId: COMPANY_ID } } };

    it('findAllRecruiterView only lists candidates of the company', async () => {
      dbMock.candidate.findMany.mockResolvedValue([]);

      await service.findAllRecruiterView(COMPANY_ID);

      const args = dbMock.candidate.findMany.mock.calls[0][0];
      expect(args.where).toEqual(scope);
      expect(args.select.applications.where).toEqual({
        companyId: COMPANY_ID,
      });
      expect(args.select.resumes.where).toEqual(scope);
    });

    it('getCandidateRecruiterView hides candidates of other companies', async () => {
      dbMock.candidate.findFirst.mockResolvedValue(null);

      await expect(
        service.getCandidateRecruiterView(COMPANY_ID, CANDIDATE_ID),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(dbMock.candidate.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: CANDIDATE_ID, ...scope } }),
      );
    });

    it('findByEmailForCompany searches only within the company', async () => {
      dbMock.candidate.findFirst.mockResolvedValue(null);

      await service.findByEmailForCompany(COMPANY_ID, 'Alice@Example.com');

      expect(dbMock.candidate.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { email: 'alice@example.com', ...scope },
        }),
      );
    });

    it('updateCandidateForCompany refuses candidates of other companies', async () => {
      dbMock.candidate.findFirst.mockResolvedValue(null);

      await expect(
        service.updateCandidateForCompany(COMPANY_ID, CANDIDATE_ID, {
          fullName: 'Hacked',
        }),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(dbMock.candidate.update).not.toHaveBeenCalled();
    });

    it('createCandidateForCompany does not return another company candidate', async () => {
      dbMock.candidate.findFirst
        .mockResolvedValueOnce({ id: CANDIDATE_ID, fullName: 'Alice' })
        .mockResolvedValueOnce(null);

      await expect(
        service.createCandidateForCompany(COMPANY_ID, {
          fullName: 'Alice',
          email: 'alice@example.com',
        }),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(dbMock.candidate.create).not.toHaveBeenCalled();
    });
  });

  it('updateCandidate throws NotFoundException when id not found', async () => {
    dbMock.candidate.findUnique.mockResolvedValue(null);

    await expect(
      service.updateCandidate('dddddddd-dddd-dddd-dddd-dddddddddddd', {}),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('updateCandidate calls update and returns selected fields', async () => {
    dbMock.candidate.findUnique.mockResolvedValue({
      id: 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
    });
    dbMock.candidate.update.mockResolvedValue({
      id: 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
      fullName: 'Updated',
    });

    const res = await service.updateCandidate(
      'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
      {
        fullName: 'Updated',
      },
    );

    expect(dbMock.candidate.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee' },
      }),
    );
    expect(res).toEqual({
      id: 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
      fullName: 'Updated',
    });
  });
});
