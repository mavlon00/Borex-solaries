import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

export class CalculationApplianceDto {
  @IsUUID()
  id!: string;

  @IsString()
  @Length(1, 120)
  name!: string;

  @IsInt()
  @Min(1)
  quantity!: number;

  @IsNumber()
  @Min(0.000001)
  unitWatts!: number;

  @IsNumber()
  @Min(0)
  @Max(24)
  daytimeHours!: number;

  @IsNumber()
  @Min(0)
  @Max(24)
  nighttimeHours!: number;

  @IsOptional()
  @IsNumber()
  @Min(0.000001)
  @Max(1)
  powerFactor?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  startingMultiplier?: number;

  @IsOptional()
  @IsBoolean()
  includedInScenario?: boolean;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1)
  demandFactor?: number;
}

export class CalculationInputsDto {
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CalculationApplianceDto)
  appliances!: CalculationApplianceDto[];
}

export class CreateCalculationDto {
  @IsOptional()
  @IsUUID()
  projectId?: string;

  @IsOptional()
  @IsUUID()
  localId?: string;

  @IsString()
  @Length(1, 120)
  name!: string;

  @ValidateNested()
  @Type(() => CalculationInputsDto)
  inputs!: CalculationInputsDto;
}
