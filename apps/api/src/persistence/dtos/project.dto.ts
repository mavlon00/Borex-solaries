import {
  IsNumber,
  IsOptional,
  IsString,
  IsInt,
  IsUUID,
  Length,
  Min,
} from 'class-validator';

export class CreateProjectDto {
  @IsUUID()
  localId!: string;

  @IsString()
  @Length(1, 120)
  name!: string;

  @IsNumber()
  @Min(0)
  connected!: number;

  @IsNumber()
  @Min(0)
  daily!: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  expectedVersion?: number;
}

export class UpdateProjectDto {
  @IsOptional()
  @IsString()
  @Length(1, 120)
  name?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  connected?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  daily?: number;

  @IsInt()
  @Min(1)
  expectedVersion!: number;
}
