import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class RegisterDto {
  @ApiProperty({ example: 'New Customer' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  name!: string;

  @ApiProperty({
    example: 'new.customer@addiseats.test',
    description: 'Must be unique. An existing address returns 409.',
  })
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({
    example: 'Password123!',
    description: 'At least 8 characters. The hash is never returned.',
    minLength: 8,
  })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password!: string;
}

export class LoginDto {
  @ApiProperty({ example: 'abebe@addiseats.test' })
  @IsEmail()
  email!: string;

  @ApiProperty({
    example: '123',
    description:
      'Seeded accounts all use the password from SEED_PASSWORD (default 123).',
  })
  @IsString()
  @IsNotEmpty()
  password!: string;
}

export class RefreshDto {
  @ApiProperty({
    example: 'paste-refreshToken-from-POST-/auth/login',
    description: 'One-time: the returned refresh token replaces this one.',
  })
  @IsString()
  @IsNotEmpty()
  refreshToken!: string;
}
