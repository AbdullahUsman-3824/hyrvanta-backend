import { ForbiddenException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

describe('UsersController', () => {
  let controller: UsersController;
  let usersService: {
    findAll: jest.Mock;
    findOne: jest.Mock;
    update: jest.Mock;
    remove: jest.Mock;
  };

  beforeEach(async () => {
    usersService = {
      findAll: jest.fn(),
      findOne: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [
        {
          provide: UsersService,
          useValue: usersService,
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<UsersController>(UsersController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('findAll lists users for the requesting account only', async () => {
    await controller.findAll(user('11111111-1111-1111-1111-111111111111'));

    expect(usersService.findAll).toHaveBeenCalledWith(
      '11111111-1111-1111-1111-111111111111',
    );
  });

  const user = (sub: string) => ({ sub, email: 'user@example.com' });

  it('findOne delegates own id to service', async () => {
    const id = '11111111-1111-1111-1111-111111111111';
    await controller.findOne(user(id), id);

    expect(usersService.findOne).toHaveBeenCalledWith(id);
  });

  it('update delegates own id and dto to service', async () => {
    const id = '22222222-2222-2222-2222-222222222222';
    const dto = { fullName: 'Updated Name' };

    await controller.update(user(id), id, dto);

    expect(usersService.update).toHaveBeenCalledWith(id, dto);
  });

  it('remove delegates own id to service', async () => {
    const id = '33333333-3333-3333-3333-333333333333';
    await controller.remove(user(id), id);

    expect(usersService.remove).toHaveBeenCalledWith(id);
  });

  it('rejects access to another user account', () => {
    const other = '44444444-4444-4444-4444-444444444444';

    expect(() =>
      controller.update(
        user('11111111-1111-1111-1111-111111111111'),
        other,
        {},
      ),
    ).toThrow(ForbiddenException);
    expect(() =>
      controller.remove(user('11111111-1111-1111-1111-111111111111'), other),
    ).toThrow(ForbiddenException);
    expect(usersService.update).not.toHaveBeenCalled();
    expect(usersService.remove).not.toHaveBeenCalled();
  });
});
