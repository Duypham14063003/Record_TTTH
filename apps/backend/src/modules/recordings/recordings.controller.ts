import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Req,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { RecordingsService } from './recordings.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import {
  CreateRecordingDto,
  UpdateRecordingNameDto,
  UpdateRecordingStatusDto,
} from './dto/recording.dto';

@ApiTags('Recordings')
@Controller('recordings')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class RecordingsController {
  constructor(private recordingsService: RecordingsService) {}

  @Post()
  @ApiOperation({ summary: 'Create recording metadata' })
  async create(@Req() req: any, @Body() dto: CreateRecordingDto) {
    return this.recordingsService.create(req.user.sub, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all recordings for current teacher' })
  async findAll(
    @Req() req: any,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ) {
    return this.recordingsService.findByTeacher(
      req.user.sub,
      limit || 50,
      offset || 0,
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get recording by ID' })
  async findOne(@Req() req: any, @Param('id') id: string) {
    return this.recordingsService.findOne(id, req.user.sub);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Update recording sync status' })
  async updateStatus(
    @Req() req: any,
    @Param('id') id: string,
    @Body() dto: UpdateRecordingStatusDto,
  ) {
    return this.recordingsService.updateStatus(id, req.user.sub, dto);
  }

  @Patch(':id/name')
  @ApiOperation({ summary: 'Update recording display name' })
  async updateName(
    @Req() req: any,
    @Param('id') id: string,
    @Body() dto: UpdateRecordingNameDto,
  ) {
    return this.recordingsService.updateName(id, req.user.sub, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete recording metadata and return local path for desktop cleanup' })
  async delete(@Req() req: any, @Param('id') id: string) {
    return this.recordingsService.delete(id, req.user.sub);
  }
}
