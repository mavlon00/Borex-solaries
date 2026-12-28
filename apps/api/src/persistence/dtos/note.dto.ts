import { IsInt, IsOptional, IsString, IsUUID, Length, Min } from 'class-validator';

export class CreateNoteDto {
  @IsUUID()
  localId!: string;

  @IsString()
  @Length(1, 120)
  title!: string;

  @IsString()
  @Length(0, 100_000)
  content!: string;
}

export class UpdateNoteDto {
  @IsOptional()
  @IsString()
  @Length(1, 120)
  title?: string;

  @IsOptional()
  @IsString()
  @Length(0, 100_000)
  content?: string;

  @IsInt()
  @Min(1)
  expectedVersion!: number;
}
