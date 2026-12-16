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
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Public } from '../auth/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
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
  @ApiResponse({ status: 201, description: 'Stored. Category arrives later.' })
  @ApiResponse({ status: 400, description: 'Validation failed' })
  @Post()
  create(@Body() dto: CreateSupportMessageDto): {
    id: number;
    status: 'PENDING_TRIAGE';
  } {
    return this.support.create(dto);
  }

  @ApiBearerAuth('bearer')
  @ApiOperation({
    summary: 'Read a support message and its classification (staff)',
  })
  @ApiResponse({ status: 200, description: 'The message' })
  @ApiResponse({ status: 403, description: 'Not staff' })
  @ApiResponse({ status: 404, description: 'Message does not exist' })
  @Roles('staff')
  @Get(':id')
  find(@Param('id', ParseIntPipe) id: number): SupportMessage {
    const message = this.support.find(id);
    if (!message) {
      throw new NotFoundException('Support message not found');
    }
    return message;
  }
}
