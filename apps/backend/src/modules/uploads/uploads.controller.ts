import { Controller, Post, Body, Param, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { UploadsService } from './uploads.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import {
  CreateUploadJobDto,
  CompleteUploadDto,
  FailUploadDto,
} from './dto/upload.dto';

@ApiTags('Uploads')
@Controller('uploads')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class UploadsController {
  constructor(private uploadsService: UploadsService) {}

  @Post('jobs')
  @ApiOperation({ summary: 'Create upload job' })
  async createJob(@Req() req: any, @Body() dto: CreateUploadJobDto) {
    return this.uploadsService.createUploadJob(req.user.sub, dto);
  }

  @Post('jobs/:id/complete')
  @ApiOperation({ summary: 'Mark upload as complete' })
  async complete(@Param('id') id: string, @Body() dto: CompleteUploadDto) {
    return this.uploadsService.completeUpload(id, dto.bunnyUrl, dto.bunnyAssetId);
  }

  @Post('jobs/:id/fail')
  @ApiOperation({ summary: 'Mark upload as failed' })
  async fail(@Param('id') id: string, @Body() dto: FailUploadDto) {
    return this.uploadsService.failUpload(id, dto.errorMessage);
  }

  @Post('jobs/:recordingId/retry')
  @ApiOperation({ summary: 'Retry failed upload' })
  async retry(@Req() req: any, @Param('recordingId') recordingId: string) {
    return this.uploadsService.retryUpload(recordingId, req.user.sub);
  }
}
