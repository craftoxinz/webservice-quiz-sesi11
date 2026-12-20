import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { vi } from 'vitest';
import { type CreateRecipeDto } from './dto/create-recipe.dto.js';
import { type UpdateRecipeDto } from './dto/update-recipe.dto.js';
import { RecipesRepository } from './recipes.repository.js';
import { RecipesService } from './recipes.service.js';

describe('RecipesService', () => {
  const recipesRepository = {
    create: vi.fn(),
    findAll: vi.fn(),
    findById: vi.fn(),
    replace: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  };

  let service: RecipesService;

  beforeEach(async () => {
    vi.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        RecipesService,
        { provide: RecipesRepository, useValue: recipesRepository },
      ],
    }).compile();

    service = moduleRef.get(RecipesService);
  });

  it('creates a recipe via RecipesRepository', async () => {
    const dto: CreateRecipeDto = {
      name: 'Nasi Goreng',
      code: 'RCP-001',
      duration: 20,
      servings: 2,
      category: 'Masakan',
    };
    const created = {
      _id: '1',
      name: dto.name,
      code: dto.code,
      duration: dto.duration,
      servings: dto.servings,
      category: dto.category,
      isPublished: true,
    };
    recipesRepository.create.mockResolvedValue(created);

    const result = await service.create(dto);

    expect(recipesRepository.create).toHaveBeenCalledWith(dto);
    expect(result).toEqual(created);
  });

  it('maps MongoDB duplicate key error (11000) to ConflictException', async () => {
    const dto: CreateRecipeDto = {
      name: 'Nasi Goreng',
      code: 'RCP-001',
      duration: 20,
      servings: 2,
      category: 'Masakan',
    };
    recipesRepository.create.mockRejectedValue({ code: 11000 });

    await expect(service.create(dto)).rejects.toThrow(ConflictException);
  });

  it('rethrows non-duplicate errors from RecipesRepository', async () => {
    const dto: CreateRecipeDto = {
      name: 'Nasi Goreng',
      code: 'RCP-001',
      duration: 20,
      servings: 2,
      category: 'Masakan',
    };
    const unexpected = new Error('connection lost');
    recipesRepository.create.mockRejectedValue(unexpected);

    await expect(service.create(dto)).rejects.toThrow('connection lost');
  });

  it('returns all recipes via RecipesRepository', async () => {
    const list = [{ _id: '1', name: 'Nasi Goreng', code: 'RCP-001' }];
    recipesRepository.findAll.mockResolvedValue(list);

    const result = await service.findAll();

    expect(recipesRepository.findAll).toHaveBeenCalledTimes(1);
    expect(result).toEqual(list);
  });

  it('returns a recipe by id via findOne()', async () => {
    const doc = { _id: '507f1f77bcf86cd799439011', name: 'Nasi Goreng' };
    recipesRepository.findById.mockResolvedValue(doc);

    const result = await service.findOne('507f1f77bcf86cd799439011');

    expect(recipesRepository.findById).toHaveBeenCalledWith(
      '507f1f77bcf86cd799439011',
    );
    expect(result).toEqual(doc);
  });

  it('throws NotFoundException when findOne() does not find a recipe', async () => {
    recipesRepository.findById.mockResolvedValue(null);

    await expect(service.findOne('507f1f77bcf86cd799439011')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('replaces a recipe via replace()', async () => {
    const dto: CreateRecipeDto = {
      name: 'Nasi Goreng Kampung',
      code: 'RCP-001',
      duration: 25,
      servings: 3,
      category: 'Masakan',
    };
    const replaced = {
      _id: '507f1f77bcf86cd799439011',
      name: dto.name,
      code: dto.code,
      duration: dto.duration,
      servings: dto.servings,
      category: dto.category,
    };
    recipesRepository.replace.mockResolvedValue(replaced);

    const result = await service.replace('507f1f77bcf86cd799439011', dto);

    expect(recipesRepository.replace).toHaveBeenCalledWith(
      '507f1f77bcf86cd799439011',
      dto,
    );
    expect(result).toEqual(replaced);
  });

  it('throws NotFoundException when replace() finds no recipe', async () => {
    const dto: CreateRecipeDto = {
      name: 'Nasi Goreng Kampung',
      code: 'RCP-001',
      duration: 25,
      servings: 3,
      category: 'Masakan',
    };
    recipesRepository.replace.mockResolvedValue(null);

    await expect(
      service.replace('507f1f77bcf86cd799439011', dto),
    ).rejects.toThrow(NotFoundException);
  });

  it('maps duplicate key (11000) in replace() to ConflictException', async () => {
    const dto: CreateRecipeDto = {
      name: 'Nasi Goreng Kampung',
      code: 'RCP-001',
      duration: 25,
      servings: 3,
      category: 'Masakan',
    };
    recipesRepository.replace.mockRejectedValue({ code: 11000 });

    await expect(
      service.replace('507f1f77bcf86cd799439011', dto),
    ).rejects.toThrow(ConflictException);
  });

  it('updates a recipe via update()', async () => {
    const dto: UpdateRecipeDto = { duration: 35 };
    const updated = { _id: '507f1f77bcf86cd799439011', duration: 35 };
    recipesRepository.update.mockResolvedValue(updated);

    const result = await service.update('507f1f77bcf86cd799439011', dto);

    expect(recipesRepository.update).toHaveBeenCalledWith(
      '507f1f77bcf86cd799439011',
      dto,
    );
    expect(result).toEqual(updated);
  });

  it('throws NotFoundException when update() finds no recipe', async () => {
    recipesRepository.update.mockResolvedValue(null);

    await expect(
      service.update('507f1f77bcf86cd799439011', { duration: 35 }),
    ).rejects.toThrow(NotFoundException);
  });

  it('maps duplicate key (11000) in update() to ConflictException', async () => {
    recipesRepository.update.mockRejectedValue({ code: 11000 });

    await expect(
      service.update('507f1f77bcf86cd799439011', { code: 'RCP-002' }),
    ).rejects.toThrow(ConflictException);
  });

  it('removes a recipe via remove()', async () => {
    recipesRepository.delete.mockResolvedValue({
      _id: '507f1f77bcf86cd799439011',
    });

    await expect(
      service.remove('507f1f77bcf86cd799439011'),
    ).resolves.toBeUndefined();
    expect(recipesRepository.delete).toHaveBeenCalledWith(
      '507f1f77bcf86cd799439011',
    );
  });

  it('throws NotFoundException when remove() finds no recipe', async () => {
    recipesRepository.delete.mockResolvedValue(null);

    await expect(service.remove('507f1f77bcf86cd799439011')).rejects.toThrow(
      NotFoundException,
    );
  });
});
