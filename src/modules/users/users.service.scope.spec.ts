import { UsersService } from './users.service';
import type { DatabaseService } from '../../database/database.service';

describe('UsersService.findAll scoping', () => {
  const findUnique = jest.fn();
  const findMany = jest.fn();
  const service = new UsersService({
    user: { findUnique, findMany },
  } as unknown as DatabaseService);

  beforeEach(() => {
    findUnique.mockReset();
    findMany.mockReset().mockResolvedValue([]);
  });

  it('lists only members of the requester company', async () => {
    findUnique.mockResolvedValue({ companyId: 'company-a' });

    await service.findAll('user-1');

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { companyId: 'company-a' } }),
    );
  });

  it('returns only the requester when they have no company', async () => {
    findUnique.mockResolvedValue({ companyId: null });

    await service.findAll('user-1');

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'user-1' } }),
    );
  });
});
