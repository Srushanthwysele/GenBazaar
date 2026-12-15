import { IsEmail, IsString, Matches, MaxLength } from 'class-validator';

export class EmailVerificationRequestDto {
  @IsEmail()
  @MaxLength(320)
  email!: string;
}

export class VerifyEmailDto extends EmailVerificationRequestDto {
  @IsString()
  @Matches(/^\d{6}$/)
  code!: string;
}
