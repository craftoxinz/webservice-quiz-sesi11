import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { vi } from 'vitest';
import { type CreateRecipeDto } from './dto/create-recipe.dto.js';
import { type UpdateRecipeDto } from './dto/update-recipe.dto.js';
import { RecipesRepository } from './recipes.repository.js';
import { Recipe } from './schemas/recipe.schema.js';

describe('RecipesRepository', () => {
  const execMock = vi.fn();
  const findByIdExecMock = vi.fn();
  const replaceExecMock = vi.fn();
  const updateExecMock = vi.fn();
  const deleteExecMock = vi.fn();
  const recipeModel = {
    create: vi.fn(),
    find: vi.fn(() => ({ exec: execMock })),
    findById: vi.fn(() => ({ exec: findByIdExecMock })),
    findOneAndReplace: vi.fn(() => ({ exec: replaceExecMock })),
    findByIdAndUpdate: vi.fn(() => ({ exec: updateExecMock })),
    findByIdAndDelete: vi.fn(() => ({ exec: deleteExecMock })),
  };

  let repository: RecipesRepository;

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        RecipesRepository,
        { provide: getModelToken(Recipe.name), useValue: recipeModel },
      ],
    }).compile();

    repository = moduleRef.get(RecipesRepository);
  });

  it('delegates create() to recipeModel.create()', async () => {
    const dto: CreateRecipeDto = {
      name: 'Nasi Goreng',
      code: 'RCP-001',
      duration: 20,
      servings: 2,
      category: 'Masakan',
    };
    const saved = {
      _id: '1',
      name: dto.name,
      code: dto.code,
      duration: dto.duration,
      servings: dto.servings,
      category: dto.category,
      isPublished: true,
    };
    recipeModel.create.mockResolvedValue(saved);

    const result = await repository.create(dto);

    expect(recipeModel.create).toHaveBeenCalledWith(dto);
    expect(result).toEqual(saved);
  });

  it('delegates findAll() to recipeModel.find().exec()', async () => {
    const list = [{ _id: '1', name: 'Nasi Goreng', code: 'RCP-001' }];
    execMock.mockResolvedValue(list);

    const result = await repository.findAll();

    expect(recipeModel.find).toHaveBeenCalledTimes(1);
    expect(execMock).toHaveBeenCalledTimes(1);
    expect(result).toEqual(list);
  });

  it('delegates findById() to recipeModel.findById().exec()', async () => {
    const doc = { _id: '507f1f77bcf86cd799439011', name: 'Nasi Goreng' };
    findByIdExecMock.mockResolvedValue(doc);

    const result = await repository.findById('507f1f77bcf86cd799439011');

    expect(recipeModel.findById).toHaveBeenCalledWith(
      '507f1f77bcf86cd799439011',
    );
    expect(result).toEqual(doc);
  });

  it('delegates replace() to recipeModel.findOneAndReplace().exec()', async () => {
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
      isPublished: true,
    };
    replaceExecMock.mockResolvedValue(replaced);

    const result = await repository.replace('507f1f77bcf86cd799439011', dto);

    expect(recipeModel.findOneAndReplace).toHaveBeenCalledWith(
      { _id: '507f1f77bcf86cd799439011' },
      {
        name: dto.name,
        code: dto.code,
        duration: dto.duration,
        servings: dto.servings,
        category: dto.category,
        isPublished: true,
      },
      { returnDocument: 'after', runValidators: true },
    );
    expect(result).toEqual(replaced);
  });

  it('delegates update() to recipeModel.findByIdAndUpdate().exec()', async () => {
    const dto: UpdateRecipeDto = { duration: 30 };
    const updated = { _id: '507f1f77bcf86cd799439011', duration: 30 };
    updateExecMock.mockResolvedValue(updated);

    const result = await repository.update('507f1f77bcf86cd799439011', dto);

    expect(recipeModel.findByIdAndUpdate).toHaveBeenCalledWith(
      '507f1f77bcf86cd799439011',
      { $set: dto },
      { returnDocument: 'after', runValidators: true },
    );
    expect(result).toEqual(updated);
  });

  it('delegates delete() to recipeModel.findByIdAndDelete().exec()', async () => {
    const deleted = { _id: '507f1f77bcf86cd799439011', name: 'Nasi Goreng' };
    deleteExecMock.mockResolvedValue(deleted);

    const result = await repository.delete('507f1f77bcf86cd799439011');

    expect(recipeModel.findByIdAndDelete).toHaveBeenCalledWith(
      '507f1f77bcf86cd799439011',
    );
    expect(result).toEqual(deleted);
  });
});
