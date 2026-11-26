import {
  Controller,
  DefaultValuePipe,
  Get,
  ParseIntPipe,
  Query,
} from '@nestjs/common';
import { Roles } from '../common/decorators/roles.decorator';
import { ParseAreaPipe, type Area } from '../common/pipes/parse-area.pipe';
import { SlowService } from './slow.service';

@Controller('probe')
export class ProbeController {
  constructor(private readonly slow: SlowService) {}

  @Get('slow')
  slowRoute(@Query('ms', new DefaultValuePipe(0), ParseIntPipe) ms: number) {
    return this.slow.wait(ms);
  }

  @Roles('staff')
  @Get('staff')
  staffOnly() {
    return { ok: true, message: 'staff area' };
  }

  @Get('area')
  area(@Query('area', ParseAreaPipe) area: Area) {
    return { area };
  }
}
