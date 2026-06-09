import { IsString, IsNotEmpty, IsNumber } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateUploadJobDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  recordingId: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  fileName: string;

  @ApiProperty()
  @IsNumber()
  fileSize: number;
}

export class CompleteUploadDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  bunnyUrl: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  bunnyAssetId: string;
}

export class FailUploadDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  errorMessage: string;
}
