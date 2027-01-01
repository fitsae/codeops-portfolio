import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  ParseIntPipe,
  Post,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Public } from '../auth/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import {
  ErrorResponseDto,
  SupportMessageAcceptedDto,
  SupportMessageDto,
} from '../common/dto/api-models.dto';
import { CreateSupportMessageDto } from './dto/create-support-message.dto';
import { type SupportMessage, SupportService } from './support.service';

@ApiTags('support')
@Controller('support-messages')
export class SupportController {
  constructor(private readonly support: SupportService) {}

  @Public()
  @ApiOperation({
    summary: 'Submit a support message (classified in the background)',
  })
  @ApiCreatedResponse({
    type: SupportMessageAcceptedDto,
    description: 'Stored. Category arrives later.',
  })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Validation failed.',
  })
  @Post()
  create(@Body() dto: CreateSupportMessageDto): {
    id: number;
    status: 'PENDING_TRIAGE';
  } {
    return this.support.create(dto);
  }

  @ApiBearerAuth('bearer')
  @Roles('staff')
  @ApiOperation({
    summary: 'Read a support message and its classification (staff)',
  })
  @ApiParam({
    name: 'id',
    type: Number,
    example: 1,
    description: 'Support message id.',
  })
  @ApiOkResponse({ type: SupportMessageDto, description: 'The message.' })
  @ApiUnauthorizedResponse({
    type: ErrorResponseDto,
    description: 'Missing, expired or tampered access token.',
  })
  @ApiForbiddenResponse({ type: ErrorResponseDto, description: 'Not staff.' })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Message does not exist.',
  })
  @Get(':id')
  find(@Param('id', ParseIntPipe) id: number): SupportMessage {
    const message = this.support.find(id);
    if (!message) {
      throw new NotFoundException('Support message not found');
    }
    return message;
  }
}
