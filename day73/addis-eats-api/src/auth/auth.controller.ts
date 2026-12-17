import { Body, Controller, Get, HttpCode, Post, Req } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { AuthService, type PublicUser, type TokenPair } from './auth.service';
import { LoginDto, RefreshDto, RegisterDto } from './dto/auth.dto';
import { Public } from './public.decorator';
import type { AuthUser } from './jwt.strategy';
import { Throttle } from '@nestjs/throttler';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @ApiOperation({ summary: 'Register a new customer account' })
  @ApiResponse({
    status: 201,
    description: 'Account created. No password or hash is returned.',
  })
  @ApiResponse({ status: 409, description: 'Email is already registered' })
  @Post('register')
  register(@Body() dto: RegisterDto): Promise<PublicUser> {
    return this.auth.register(dto);
  }

  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Public()
  @HttpCode(200)
  @ApiOperation({ summary: 'Log in and receive an access and a refresh token' })
  @ApiResponse({ status: 200, description: 'Tokens issued' })
  @ApiResponse({
    status: 401,
    description: 'Invalid email or password (same message for both)',
  })
  @Post('login')
  login(@Body() dto: LoginDto): Promise<TokenPair> {
    return this.auth.login(dto);
  }

  @Public()
  @HttpCode(200)
  @ApiOperation({ summary: 'Rotate both tokens using a refresh token' })
  @ApiResponse({
    status: 200,
    description: 'New token pair issued; old refresh token no longer works',
  })
  @ApiResponse({
    status: 401,
    description: 'Refresh token invalid, expired, tampered or already used',
  })
  @Post('refresh')
  refresh(@Body() dto: RefreshDto): Promise<TokenPair> {
    return this.auth.refresh(dto.refreshToken);
  }

  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Return the user the access token belongs to' })
  @ApiResponse({ status: 200, description: 'Current user' })
  @ApiResponse({
    status: 401,
    description: 'Missing, expired or tampered access token',
  })
  @Get('me')
  me(@Req() req: Request & { user: AuthUser }): AuthUser {
    return req.user;
  }
  @ApiBearerAuth('bearer')
  @HttpCode(204)
  @ApiOperation({ summary: 'Log out (client discards its tokens)' })
  @ApiResponse({ status: 204, description: 'Logged out' })
  @ApiResponse({
    status: 401,
    description: 'Missing, expired or tampered access token',
  })
  @ApiBearerAuth('bearer')
  @HttpCode(204)
  @ApiOperation({ summary: 'Log out (client discards its tokens)' })
  @ApiResponse({ status: 204, description: 'Logged out' })
  @ApiResponse({
    status: 401,
    description: 'Missing, expired or tampered access token',
  })
  @Post('logout')
  logout(): void {
    return;
  }
}
