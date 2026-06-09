import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { BunnyService } from '../bunny/bunny.service';
import { CreateUploadJobDto } from './dto/upload.dto';
import { AttemptStatus } from '@prisma/client';

@Injectable()
export class UploadsService {
  constructor(
    private prisma: PrismaService,
    private bunnyService: BunnyService,
  ) {}

  /**
   * Create an upload job for a recording
   */
  async createUploadJob(teacherId: string, dto: CreateUploadJobDto) {
    // Verify recording belongs to teacher
    const recording = await this.prisma.recording.findFirst({
      where: { id: dto.recordingId, teacherId },
    });

    if (!recording) {
      throw new Error('Recording not found');
    }

    // Generate Bunny upload URL
    const uploadUrl = await this.bunnyService.generateUploadUrl(
      dto.fileName,
      recording.classExternalId,
      recording.lectureExternalId,
    );

    // Create upload attempt
    const attempt = await this.prisma.uploadAttempt.create({
      data: {
        recordingId: dto.recordingId,
        attemptNumber: await this.getNextAttemptNumber(dto.recordingId),
        status: AttemptStatus.IN_PROGRESS,
      },
    });

    return {
      id: attempt.id,
      uploadUrl,
      recordingId: dto.recordingId,
    };
  }

  /**
   * Mark upload as complete
   */
  async completeUpload(
    uploadJobId: string,
    bunnyUrl: string,
    bunnyAssetId: string,
  ) {
    const attempt = await this.prisma.uploadAttempt.update({
      where: { id: uploadJobId },
      data: {
        status: AttemptStatus.SUCCESS,
        finishedAt: new Date(),
      },
    });

    // Update recording
    await this.prisma.recording.update({
      where: { id: attempt.recordingId },
      data: {
        syncStatus: 'UPLOADED',
        bunnyAssetUrl: bunnyUrl,
        bunnyAssetId: bunnyAssetId,
      },
    });

    // Create remote asset entry
    await this.prisma.remoteAsset.create({
      data: {
        recordingId: attempt.recordingId,
        provider: 'bunny',
        providerAssetId: bunnyAssetId,
        providerUrl: bunnyUrl,
      },
    });

    return { success: true };
  }

  /**
   * Mark upload as failed
   */
  async failUpload(uploadJobId: string, errorMessage: string) {
    const attempt = await this.prisma.uploadAttempt.update({
      where: { id: uploadJobId },
      data: {
        status: AttemptStatus.FAILED,
        errorMessage,
        finishedAt: new Date(),
      },
    });

    // Update recording status
    await this.prisma.recording.update({
      where: { id: attempt.recordingId },
      data: { syncStatus: 'FAILED' },
    });

    return { success: true };
  }

  /**
   * Retry failed upload
   */
  async retryUpload(recordingId: string, teacherId: string) {
    const recording = await this.prisma.recording.findFirst({
      where: { id: recordingId, teacherId },
    });

    if (!recording) {
      throw new Error('Recording not found');
    }

    // Create new upload job
    return this.createUploadJob(teacherId, {
      recordingId,
      fileName: recording.localRelativePath || 'recording.mp4',
      fileSize: Number(recording.fileSizeBytes || 0),
    });
  }

  /**
   * Get next attempt number for a recording
   */
  private async getNextAttemptNumber(recordingId: string): Promise<number> {
    const lastAttempt = await this.prisma.uploadAttempt.findFirst({
      where: { recordingId },
      orderBy: { attemptNumber: 'desc' },
    });

    return (lastAttempt?.attemptNumber || 0) + 1;
  }
}
