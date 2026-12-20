import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsString,
  Matches,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';

export class CreateRecipeDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  name: string;

  @IsString()
  @IsNotEmpty()
  @Matches(/^RCP-\d{3}$/)
  code: string;

  @IsInt()
  @Min(1)
  duration: number;

  @IsInt()
  @Min(1)
  servings: number;

  @IsString()
  @IsNotEmpty()
  category: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  instructions?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  isPublished?: boolean;
}
