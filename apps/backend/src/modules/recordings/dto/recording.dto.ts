import { IsString, IsNotEmpty, IsOptional, IsNumber, IsDateString, IsEnum } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateRecordingDto {
  @ApiProperty({ example: 'class-ext-123' })
  @IsString()
  @IsNotEmpty()
  classExternalId: string;

  @ApiProperty({ example: 'Toán 10A1' })
  @IsString()
  @IsNotEmpty()
  className: string;

  @ApiProperty({ example: 'lecture-ext-456' })
  @IsString()
  @IsNotEmpty()
  lectureExternalId: string;

  @ApiProperty({ example: 'Bài 1: Hàm số bậc nhất' })
  @IsString()
  @IsNotEmpty()
  lectureName: string;

  @ApiPropertyOptional({ example: 'Toan10A1/Bai_01/2026-06-08.mp4' })
  @IsString()
  @IsOptional()
  localRelativePath?: string;

  @ApiPropertyOptional({ example: 1024000000 })
  @IsNumber()
  @IsOptional()
  fileSizeBytes?: number;

  @ApiProperty()
  @IsDateString()
  startedAt: string;

  @ApiPropertyOptional()
  @IsDateString()
  @IsOptional()
  endedAt?: string;

  @ApiPropertyOptional({ example: 3600 })
  @IsNumber()
  @IsOptional()
  durationSeconds?: number;
}

export class UpdateRecordingStatusDto {
  @ApiProperty({ enum: ['QUEUED', 'UPLOADING', 'UPLOADED', 'FAILED', 'EXPIRED_LOCAL_FILE'] })
  @IsEnum(['QUEUED', 'UPLOADING', 'UPLOADED', 'FAILED', 'EXPIRED_LOCAL_FILE'])
  syncStatus: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  bunnyAssetId?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  bunnyAssetUrl?: string;
}

export class UpdateRecordingNameDto {
  @ApiProperty({ example: 'Bai 1 - Mo dau da chinh sua' })
  @IsString()
  @IsNotEmpty()
  name: string;
}
