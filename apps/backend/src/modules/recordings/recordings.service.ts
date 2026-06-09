import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { CreateRecordingDto, UpdateRecordingStatusDto } from './dto/recording.dto';
import { SyncStatus } from '@prisma/client';

@Injectable()
export class RecordingsService {
  constructor(private prisma: PrismaService) {}

  /**
   * Create a new recording metadata entry
   */
  async create(teacherId: string, dto: CreateRecordingDto) {
    const recording = await this.prisma.recording.create({
      data: {
        teacherId,
        classExternalId: dto.classExternalId,
        classNameSnapshot: dto.className,
        lectureExternalId: dto.lectureExternalId,
        lectureNameSnapshot: dto.lectureName,
        localRelativePath: dto.localRelativePath,
        fileSizeBytes: dto.fileSizeBytes,
        startedAt: dto.startedAt,
        endedAt: dto.endedAt,
        durationSeconds: dto.durationSeconds,
        syncStatus: SyncStatus.QUEUED,
        retentionDeadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      },
    });

    return recording;
  }

  /**
   * Get all recordings for a teacher
   */
  async findByTeacher(teacherId: string, limit = 50, offset = 0) {
    const recordings = await this.prisma.recording.findMany({
      where: { teacherId },
      include: {
        uploadAttempts: {
          orderBy: { attemptNumber: 'desc' },
          take: 1,
        },
        remoteAssets: true,
      },
      orderBy: { startedAt: 'desc' },
      take: limit,
      skip: offset,
    });

    return recordings;
  }

  /**
   * Get single recording by ID
   */
  async findOne(id: string, teacherId: string) {
    return this.prisma.recording.findFirst({
      where: { id, teacherId },
      include: {
        uploadAttempts: { orderBy: { attemptNumber: 'desc' } },
        remoteAssets: true,
      },
    });
  }

  /**
   * Update recording sync status
   */
  async updateStatus(id: string, teacherId: string, dto: UpdateRecordingStatusDto) {
    return this.prisma.recording.update({
      where: { id },
      data: {
        syncStatus: dto.syncStatus as SyncStatus,
        bunnyAssetId: dto.bunnyAssetId,
        bunnyAssetUrl: dto.bunnyAssetUrl,
      },
    });
  }

  /**
   * Delete recording metadata (not the file)
   */
  async delete(id: string, teacherId: string) {
    return this.prisma.recording.delete({
      where: { id },
    });
  }

  /**
   * Get recordings that need cleanup (past retention deadline and uploaded)
   */
  async getRecordingsForCleanup() {
    return this.prisma.recording.findMany({
      where: {
        retentionDeadline: { lt: new Date() },
        syncStatus: SyncStatus.UPLOADED,
      },
    });
  }
}
