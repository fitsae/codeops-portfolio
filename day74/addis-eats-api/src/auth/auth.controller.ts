import { Body, Controller, Get, HttpCode, Post, Req } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import {
  AuthUserDto,
  ErrorResponseDto,
  PublicUserDto,
  TokenPairDto,
} from '../common/dto/api-models.dto';
import { AuthService, type PublicUser, type TokenPair } from './auth.service';
import { LoginDto, RefreshDto, RegisterDto } from './dto/auth.dto';
import type { AuthUser } from './jwt.strategy';
import { Public } from './public.decorator';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @ApiOperation({
    summary: 'Register a new customer account',
    description:
      'The body is validated with whitelist + forbidNonWhitelisted; unknown fields such as roles are rejected with 400. No password or hash is returned in the response.',
  })
  @ApiCreatedResponse({ type: PublicUserDto, description: 'Account created.' })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Validation failed (e.g. short password, unknown field).',
  })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description: 'Email is already registered.',
  })
  @Post('register')
  register(@Body() dto: RegisterDto): Promise<PublicUser> {
    return this.auth.register(dto);
  }

  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Public()
  @HttpCode(200)
  @ApiOperation({
    summary: 'Log in and receive an access and a refresh token',
    description:
      'Rate limited to 5 attempts per minute per client. The next attempt returns 429 with Retry-After.',
  })
  @ApiOkResponse({ type: TokenPairDto, description: 'Tokens issued.' })
  @ApiBadRequestResponse({ type: ErrorResponseDto, description: 'Malformed request body.' })
  @ApiUnauthorizedResponse({
    type: ErrorResponseDto,
    description: 'Invalid email or password (same message for both).',
  })
  @ApiTooManyRequestsResponse({
    type: ErrorResponseDto,
    description: 'Too many login attempts; see Retry-After header.',
  })
  @Post('login')
  login(@Body() dto: LoginDto): Promise<TokenPair> {
    return this.auth.login(dto);
  }

  @Public()
  @HttpCode(200)
  @ApiOperation({
    summary: 'Rotate both tokens using a refresh token',
    description:
      'On success, the old refresh token no longer works. Reusing an old refresh token is refused with 401.',
  })
  @ApiOkResponse({
    type: TokenPairDto,
    description: 'New token pair issued; old refresh token no longer works.',
  })
  @ApiBadRequestResponse({ type: ErrorResponseDto, description: 'Malformed request body.' })
  @ApiUnauthorizedResponse({
    type: ErrorResponseDto,
    description: 'Refresh token invalid, expired, tampered or already used.',
  })
  @Post('refresh')
  refresh(@Body() dto: RefreshDto): Promise<TokenPair> {
    return this.auth.refresh(dto.refreshToken);
  }

  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Return the user the access token belongs to' })
  @ApiOkResponse({ type: AuthUserDto, description: 'Current user.' })
  @ApiUnauthorizedResponse({
    type: ErrorResponseDto,
    description: 'Missing, expired or tampered access token.',
  })
  @Get('me')
  me(@Req() req: Request & { user: AuthUser }): AuthUser {
    return req.user;
  }

  @ApiBearerAuth('bearer')
  @HttpCode(204)
  @ApiOperation({
    summary: 'Log out (client discards its tokens)',
    description:
      'The client discards the access and refresh tokens. There is no server-side session table; see GAPS.md.',
  })
  @ApiNoContentResponse({ description: 'Logged out.' })
  @ApiUnauthorizedResponse({
    type: ErrorResponseDto,
    description: 'Missing, expired or tampered access token.',
  })
  @Post('logout')
  logout(): void {
    return;
  }
}