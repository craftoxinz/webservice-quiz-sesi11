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

export class UpdateRecipeDto {
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  name?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @Matches(/^RCP-\d{3}$/)
  code?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsInt()
  @Min(1)
  duration?: number;

  @ValidateIf((_, value) => value !== undefined)
  @IsInt()
  @Min(1)
  servings?: number;

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  category?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  instructions?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  isPublished?: boolean;
}
