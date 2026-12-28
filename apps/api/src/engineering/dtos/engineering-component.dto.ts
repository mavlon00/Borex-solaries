import {
  IsDateString,
  IsEnum,
  IsObject,
  IsOptional,
  IsString,
  Length,
} from 'class-validator';

import {
  EngineeringComponentCategory,
  EngineeringVerificationStatus,
} from '@prisma/client';

export class CreateEngineeringComponentDto {
  @IsEnum(EngineeringComponentCategory)
  category!: EngineeringComponentCategory;

  @IsString()
  @Length(1, 120)
  modelKey!: string;

  @IsString()
  @Length(1, 120)
  manufacturer!: string;

  @IsString()
  @Length(1, 120)
  model!: string;

  @IsOptional()
  @IsString()
  @Length(1, 120)
  regionalVariant?: string;

  @IsObject()
  specification!: Record<string, unknown>;

  @IsObject()
  fieldSources!: Record<string, unknown>;

  @IsObject()
  sourceReferences!: Record<string, unknown>;

  @IsObject()
  limitations!: Record<string, unknown>;

  @IsEnum(EngineeringVerificationStatus)
  verificationStatus!: EngineeringVerificationStatus;

  @IsOptional()
  @IsDateString()
  verificationDate?: string;

  @IsOptional()
  @IsString()
  @Length(1, 120)
  reviewer?: string;

  @IsOptional()
  @IsDateString()
  effectiveFrom?: string;

  @IsOptional()
  @IsDateString()
  deprecatedAt?: string;
}

export class UpdateEngineeringComponentDto extends CreateEngineeringComponentDto {}
