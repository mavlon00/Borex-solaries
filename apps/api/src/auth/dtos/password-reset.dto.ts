import { IsEmail, IsString, Length } from 'class-validator';

export class ForgotPasswordDto {
  @IsEmail()
  @Length(3, 254)
  email!: string;
}

export class ResetPasswordDto {
  @IsString()
  @Length(32, 256)
  token!: string;

  @IsString()
  @Length(12, 128)
  password!: string;
}

export class VerifyEmailDto {
  @IsString()
  @Length(32, 256)
  token!: string;
}

export class ResendVerificationDto {
  @IsEmail()
  @Length(3, 254)
  email!: string;
}
