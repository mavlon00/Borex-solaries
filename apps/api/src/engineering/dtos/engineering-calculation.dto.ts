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

export class EngineeringApplianceDto {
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
  @IsNumber()
  @Min(0.000001)
  startingDurationSeconds?: number;

  @IsOptional()
  @IsBoolean()
  includedInScenario?: boolean;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1)
  demandFactor?: number;
}

export class EngineeringAssumptionsDto {
  @IsNumber()
  @Min(0.000001)
  backupDurationHours!: number;

  @IsNumber()
  @Min(0.000001)
  batteryNominalVoltageV!: number;

  @IsNumber()
  @Min(0.000001)
  @Max(1)
  inverterEfficiency!: number;

  @IsNumber()
  @Min(0.000001)
  @Max(1)
  outputDeratingFactor!: number;

  @IsNumber()
  @Min(0.000001)
  @Max(1)
  batteryDepthOfDischarge!: number;

  @IsNumber()
  @Min(0.000001)
  @Max(1)
  batteryDischargeEfficiency!: number;

  @IsNumber()
  @Min(0.000001)
  @Max(1)
  batteryChargingEfficiency!: number;

  @IsNumber()
  @Min(0.000001)
  @Max(1)
  pvSideEfficiency!: number;

  @IsNumber()
  @Min(0.000001)
  @Max(1)
  wiringEfficiency!: number;
}

export class SolarResourceRequestDto {
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude!: number;

  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude!: number;
}

export class ArrayConfigurationDto {
  @IsInt()
  @Min(1)
  seriesModules!: number;

  @IsInt()
  @Min(1)
  parallelStrings!: number;

  @IsNumber()
  minimumOperatingTemperatureC!: number;

  @IsNumber()
  operatingTemperatureC!: number;
}

export class CreateEngineeringCalculationDto {
  @IsOptional()
  @IsUUID()
  projectId?: string;

  @IsUUID()
  localId!: string;

  @IsString()
  @Length(1, 120)
  name!: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => EngineeringApplianceDto)
  appliances!: EngineeringApplianceDto[];

  @ValidateNested()
  @Type(() => EngineeringAssumptionsDto)
  assumptions!: EngineeringAssumptionsDto;

  @IsOptional()
  @IsUUID()
  selectedInverterId?: string;

  @IsOptional()
  @IsUUID()
  selectedBatteryId?: string;

  @IsOptional()
  @IsUUID()
  selectedPanelId?: string;

  @IsOptional()
  @IsUUID()
  selectedControllerId?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => SolarResourceRequestDto)
  solarResourceRequest?: SolarResourceRequestDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => ArrayConfigurationDto)
  arrayConfiguration?: ArrayConfigurationDto;

  @IsOptional()
  @IsInt()
  @Min(1)
  expectedVersion?: number;
}

export class UpdateEngineeringCalculationDto extends CreateEngineeringCalculationDto {
  @IsInt()
  @Min(1)
  declare expectedVersion: number;
}
