import { UsagePeriod } from '@prisma/client';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Max,
  Min,
} from 'class-validator';

export class CreateApplianceDto {
  @IsUUID()
  localId!: string;

  @IsString()
  @Length(1, 120)
  name!: string;

  @IsString()
  @Length(1, 80)
  category!: string;

  @IsNumber()
  @Min(0.000001)
  watts!: number;

  @IsInt()
  @Min(1)
  qty!: number;

  @IsNumber()
  @Min(0)
  @Max(24)
  hours!: number;

  @IsNumber()
  @Min(0)
  @Max(24)
  daytimeHours!: number;

  @IsNumber()
  @Min(0)
  @Max(24)
  nighttimeHours!: number;

  @IsEnum(UsagePeriod)
  period!: UsagePeriod;

  @IsBoolean()
  critical!: boolean;

  @IsNumber()
  @Min(1)
  surge!: number;
}

export class UpdateApplianceDto {
  @IsOptional()
  @IsString()
  @Length(1, 120)
  name?: string;

  @IsOptional()
  @IsString()
  @Length(1, 80)
  category?: string;

  @IsOptional()
  @IsNumber()
  @Min(0.000001)
  watts?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  qty?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(24)
  hours?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(24)
  daytimeHours?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(24)
  nighttimeHours?: number;

  @IsOptional()
  @IsEnum(UsagePeriod)
  period?: UsagePeriod;

  @IsOptional()
  @IsBoolean()
  critical?: boolean;

  @IsOptional()
  @IsNumber()
  @Min(1)
  surge?: number;
}
