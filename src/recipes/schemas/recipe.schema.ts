import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { type HydratedDocument } from 'mongoose';

export type RecipeDocument = HydratedDocument<Recipe>;

@Schema({ timestamps: true, collection: 'recipes' })
export class Recipe {
  @Prop({ required: true, minlength: 3, trim: true })
  name: string;

  @Prop({ required: true, unique: true, trim: true, match: /^RCP-\d{3}$/ })
  code: string;

  @Prop({ required: true, min: 1 })
  duration: number;

  @Prop({ required: true, min: 1 })
  servings: number;

  @Prop({ required: true, trim: true })
  category: string;

  @Prop({ required: false })
  instructions?: string;

  @Prop({ default: true })
  isPublished: boolean;
}

export const RecipeSchema = SchemaFactory.createForClass(Recipe);
