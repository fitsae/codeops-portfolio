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
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Public } from '../auth/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import {
  AreaResponseDto,
  ErrorResponseDto,
  OkResponseDto,
  SlowResponseDto,
} from '../common/dto/api-models.dto';
import { ParseAreaPipe, type Area } from '../common/pipes/parse-area.pipe';
import { SlowService } from './slow.service';

@ApiTags('probe')
@Controller('probe')
export class ProbeController {
  constructor(private readonly slow: SlowService) {}

  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Wait for a delay, then answer' })
  @ApiQuery({
    name: 'ms',
    required: false,
    type: Number,
    example: 100,
    description: 'Delay in milliseconds. Default 0.',
  })
  @ApiOkResponse({ type: SlowResponseDto, description: 'Waited as requested.' })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'ms is not a whole number.',
  })
  @ApiUnauthorizedResponse({
    type: ErrorResponseDto,
    description: 'Missing, expired or tampered access token.',
  })
  @ApiResponse({
    status: 408,
    description: 'Handler took longer than 5 seconds.',
  })
  @Get('slow')
  slowRoute(@Query('ms', new DefaultValuePipe(0), ParseIntPipe) ms: number) {
    return this.slow.wait(ms);
  }

  @ApiBearerAuth('bearer')
  @Roles('staff')
  @ApiOperation({ summary: 'Staff-only area (token needs the staff role)' })
  @ApiOkResponse({
    type: OkResponseDto,
    description: 'Caller has the staff role.',
  })
  @ApiUnauthorizedResponse({
    type: ErrorResponseDto,
    description: 'Missing, expired or tampered access token.',
  })
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description: 'Token does not carry the staff role.',
  })
  @Get('staff')
  staffOnly() {
    return { ok: true, message: 'staff area' };
  }

  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Accept an area name in any letter case' })
  @ApiQuery({
    name: 'area',
    required: true,
    example: 'Bole',
    description: 'One of the four known delivery areas.',
  })
  @ApiOkResponse({ type: AreaResponseDto, description: 'Area is valid.' })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Area is not one of the four known areas.',
  })
  @ApiUnauthorizedResponse({
    type: ErrorResponseDto,
    description: 'Missing, expired or tampered access token.',
  })
  @Get('area')
  area(@Query('area', ParseAreaPipe) area: Area) {
    return { area };
  }

  @Public()
  @SkipThrottle()
  @ApiOperation({ summary: 'Health check' })
  @ApiOkResponse({ type: OkResponseDto, description: 'Service is up.' })
  @Get('health')
  health() {
    return { ok: true };
  }

  /** Open route. Used to prove that @Public() bypasses the global guard. */
  @Public()
  @ApiOperation({ summary: 'Open route, no token needed' })
  @ApiOkResponse({ type: OkResponseDto, description: 'Always answers.' })
  @Get('open')
  open() {
    return { ok: true };
  }

  /** Echoes the body. Used to prove that phone numbers are redacted in logs. */
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Echo a JSON body (logs are redacted)' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: { name: { type: 'string' }, phone: { type: 'string' } },
      example: { name: 'Abebe', phone: '+251911234567' },
    },
  })
  @ApiCreatedResponse({ description: 'Body echoed back.' })
  @ApiUnauthorizedResponse({
    type: ErrorResponseDto,
    description: 'Missing, expired or tampered access token.',
  })
  @Post('echo')
  echo(@Body() body: Record<string, unknown>) {
    return body;
  }
}
