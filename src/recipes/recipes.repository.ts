import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { type Model } from 'mongoose';
import { CreateRecipeDto } from './dto/create-recipe.dto.js';
import { UpdateRecipeDto } from './dto/update-recipe.dto.js';
import { Recipe, type RecipeDocument } from './schemas/recipe.schema.js';

@Injectable()
export class RecipesRepository {
  constructor(
    @InjectModel(Recipe.name)
    private readonly recipeModel: Model<RecipeDocument>,
  ) {}

  create(data: CreateRecipeDto): Promise<RecipeDocument> {
    return this.recipeModel.create(data);
  }

  findAll(): Promise<RecipeDocument[]> {
    return this.recipeModel.find().exec();
  }

  findById(id: string): Promise<RecipeDocument | null> {
    return this.recipeModel.findById(id).exec();
  }

  replace(id: string, data: CreateRecipeDto): Promise<RecipeDocument | null> {
    const replacement: Record<string, unknown> = {
      name: data.name,
      code: data.code,
      duration: data.duration,
      servings: data.servings,
      category: data.category,
      isPublished: data.isPublished ?? true,
    };
    if (data.instructions !== undefined) {
      replacement.instructions = data.instructions;
    }
    return this.recipeModel
      .findOneAndReplace({ _id: id }, replacement, {
        returnDocument: 'after',
        runValidators: true,
      })
      .exec();
  }

  update(id: string, data: UpdateRecipeDto): Promise<RecipeDocument | null> {
    return this.recipeModel
      .findByIdAndUpdate(
        id,
        { $set: data },
        { returnDocument: 'after', runValidators: true },
      )
      .exec();
  }

  delete(id: string): Promise<RecipeDocument | null> {
    return this.recipeModel.findByIdAndDelete(id).exec();
  }
}
