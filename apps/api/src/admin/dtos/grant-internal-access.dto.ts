import { IsDateString, IsEmail, IsEnum, IsOptional } from 'class-validator';

import { InternalAccessRole } from '@prisma/client';

export class GrantInternalAccessDto {
  @IsEmail()
  email!: string;

  @IsEnum(InternalAccessRole)
  role!: InternalAccessRole;

  @IsOptional()
  @IsDateString()
  expiresAt?: string;
}
