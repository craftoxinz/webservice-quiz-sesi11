import { Test } from '@nestjs/testing';
import { vi } from 'vitest';
import { type CreateRecipeDto } from './dto/create-recipe.dto.js';
import { type UpdateRecipeDto } from './dto/update-recipe.dto.js';
import { RecipesController } from './recipes.controller.js';
import { RecipesService } from './recipes.service.js';

describe('RecipesController', () => {
  const recipesService = {
    create: vi.fn(),
    findAll: vi.fn(),
    findOne: vi.fn(),
    replace: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  };

  let controller: RecipesController;

  beforeEach(async () => {
    vi.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      controllers: [RecipesController],
      providers: [{ provide: RecipesService, useValue: recipesService }],
    }).compile();

    controller = moduleRef.get(RecipesController);
  });

  it('delegates POST /recipes to recipesService.create()', async () => {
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
    recipesService.create.mockResolvedValue(created);

    const result = await controller.create(dto);

    expect(recipesService.create).toHaveBeenCalledWith(dto);
    expect(result).toEqual(created);
  });

  it('delegates GET /recipes to recipesService.findAll()', async () => {
    const list = [{ _id: '1', name: 'Nasi Goreng', code: 'RCP-001' }];
    recipesService.findAll.mockResolvedValue(list);

    const result = await controller.findAll();

    expect(recipesService.findAll).toHaveBeenCalledTimes(1);
    expect(result).toEqual(list);
  });

  it('delegates GET /recipes/:id to recipesService.findOne()', async () => {
    const doc = { _id: '507f1f77bcf86cd799439011', name: 'Nasi Goreng' };
    recipesService.findOne.mockResolvedValue(doc);

    const result = await controller.findOne('507f1f77bcf86cd799439011');

    expect(recipesService.findOne).toHaveBeenCalledWith(
      '507f1f77bcf86cd799439011',
    );
    expect(result).toEqual(doc);
  });

  it('delegates PUT /recipes/:id to recipesService.replace()', async () => {
    const dto: CreateRecipeDto = {
      name: 'Nasi Goreng Spesial',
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
    recipesService.replace.mockResolvedValue(replaced);

    const result = await controller.replace('507f1f77bcf86cd799439011', dto);

    expect(recipesService.replace).toHaveBeenCalledWith(
      '507f1f77bcf86cd799439011',
      dto,
    );
    expect(result).toEqual(replaced);
  });

  it('delegates PATCH /recipes/:id to recipesService.update()', async () => {
    const dto: UpdateRecipeDto = { duration: 40 };
    const updated = { _id: '507f1f77bcf86cd799439011', duration: 40 };
    recipesService.update.mockResolvedValue(updated);

    const result = await controller.update('507f1f77bcf86cd799439011', dto);

    expect(recipesService.update).toHaveBeenCalledWith(
      '507f1f77bcf86cd799439011',
      dto,
    );
    expect(result).toEqual(updated);
  });

  it('delegates DELETE /recipes/:id to recipesService.remove()', async () => {
    recipesService.remove.mockResolvedValue(undefined);

    await controller.remove('507f1f77bcf86cd799439011');

    expect(recipesService.remove).toHaveBeenCalledWith(
      '507f1f77bcf86cd799439011',
    );
  });
});
