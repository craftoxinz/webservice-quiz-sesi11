import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateRecipeDto } from './dto/create-recipe.dto.js';
import { UpdateRecipeDto } from './dto/update-recipe.dto.js';
import { RecipesRepository } from './recipes.repository.js';
import { type RecipeDocument } from './schemas/recipe.schema.js';

function isMongoDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === 11000
  );
}

@Injectable()
export class RecipesService {
  constructor(private readonly recipesRepository: RecipesRepository) {}

  async create(createRecipeDto: CreateRecipeDto): Promise<RecipeDocument> {
    try {
      return await this.recipesRepository.create(createRecipeDto);
    } catch (error) {
      if (isMongoDuplicateKeyError(error)) {
        throw new ConflictException(
          `Recipe with code "${createRecipeDto.code}" already exists`,
        );
      }
      throw error;
    }
  }

  findAll(): Promise<RecipeDocument[]> {
    return this.recipesRepository.findAll();
  }

  async findOne(id: string): Promise<RecipeDocument> {
    const recipe = await this.recipesRepository.findById(id);
    if (!recipe) {
      throw new NotFoundException(`Recipe with id "${id}" not found`);
    }
    return recipe;
  }

  async replace(
    id: string,
    createRecipeDto: CreateRecipeDto,
  ): Promise<RecipeDocument> {
    let recipe: RecipeDocument | null;
    try {
      recipe = await this.recipesRepository.replace(id, createRecipeDto);
    } catch (error) {
      if (isMongoDuplicateKeyError(error)) {
        throw new ConflictException(
          `Recipe with code "${createRecipeDto.code}" already exists`,
        );
      }
      throw error;
    }
    if (!recipe) {
      throw new NotFoundException(`Recipe with id "${id}" not found`);
    }
    return recipe;
  }

  async update(
    id: string,
    updateRecipeDto: UpdateRecipeDto,
  ): Promise<RecipeDocument> {
    let recipe: RecipeDocument | null;
    try {
      recipe = await this.recipesRepository.update(id, updateRecipeDto);
    } catch (error) {
      if (isMongoDuplicateKeyError(error)) {
        throw new ConflictException(
          `Recipe with code "${updateRecipeDto.code}" already exists`,
        );
      }
      throw error;
    }
    if (!recipe) {
      throw new NotFoundException(`Recipe with id "${id}" not found`);
    }
    return recipe;
  }

  async remove(id: string): Promise<void> {
    const deleted = await this.recipesRepository.delete(id);
    if (!deleted) {
      throw new NotFoundException(`Recipe with id "${id}" not found`);
    }
  }
}
