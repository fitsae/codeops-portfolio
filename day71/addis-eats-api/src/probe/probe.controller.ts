import { SkipThrottle } from '@nestjs/throttler';
import {
  Body,
  Controller,
  DefaultValuePipe,
  Get,
  ParseIntPipe,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Public } from '../auth/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { ParseAreaPipe, type Area } from '../common/pipes/parse-area.pipe';
import { SlowService } from './slow.service';

@ApiTags('probe')
@ApiBearerAuth('bearer')
@Controller('probe')
export class ProbeController {
  constructor(private readonly slow: SlowService) {}

  /** Waits for the given number of milliseconds, then answers. */
  @ApiOperation({ summary: 'Wait for a delay, then answer' })
  @ApiResponse({ status: 200, description: 'Waited as requested' })
  @ApiResponse({ status: 400, description: 'ms is not a whole number' })
  @ApiResponse({
    status: 401,
    description: 'Missing, expired or tampered access token',
  })
  @ApiResponse({
    status: 408,
    description: 'Handler took longer than 5 seconds',
  })
  @Get('slow')
  slowRoute(@Query('ms', new DefaultValuePipe(0), ParseIntPipe) ms: number) {
    return this.slow.wait(ms);
  }

  @ApiOperation({ summary: 'Staff-only area (token needs the staff role)' })
  @ApiResponse({ status: 200, description: 'Caller has the staff role' })
  @ApiResponse({
    status: 401,
    description: 'Missing, expired or tampered access token',
  })
  @ApiResponse({
    status: 403,
    description: 'Token does not carry the staff role',
  })
  @Roles('staff')
  @Get('staff')
  staffOnly() {
    return { ok: true, message: 'staff area' };
  }

  @ApiOperation({ summary: 'Accept an area name in any letter case' })
  @ApiResponse({ status: 200, description: 'Area is valid' })
  @ApiResponse({
    status: 400,
    description: 'Area is not one of the four known areas',
  })
  @ApiResponse({
    status: 401,
    description: 'Missing, expired or tampered access token',
  })
  @Get('area')
  area(@Query('area', ParseAreaPipe) area: Area) {
    return { area };
  }
  @Public()
  @SkipThrottle()
  @ApiOperation({ summary: 'Health check' })
  @ApiResponse({ status: 200, description: 'Service is up' })
  @Get('health')
  health() {
    return { ok: true };
  }
  /** Open route. Used to prove that @Public() bypasses the global guard. */
  @Public()
  @ApiOperation({ summary: 'Open route, no token needed' })
  @ApiResponse({ status: 200, description: 'Always answers' })
  @Get('open')
  open() {
    return { ok: true };
  }

  /** Echoes the body. Used to prove that phone numbers are redacted in logs. */
  @ApiOperation({ summary: 'Echo a JSON body (logs are redacted)' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: { name: { type: 'string' }, phone: { type: 'string' } },
    },
  })
  @ApiResponse({ status: 201, description: 'Body echoed back' })
  @ApiResponse({
    status: 401,
    description: 'Missing, expired or tampered access token',
  })
  @Post('echo')
  echo(@Body() body: Record<string, unknown>) {
    return body;
  }
}
