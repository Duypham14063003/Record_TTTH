import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class BunnyService {
  private readonly storageUrl: string;
  private readonly apiKey: string;
  private readonly storageZone: string;

  constructor(
    private config: ConfigService,
    private httpService: HttpService,
  ) {
    this.storageUrl = this.config.get('BUNNY_STORAGE_URL');
    this.apiKey = this.config.get('BUNNY_API_KEY');
    this.storageZone = this.config.get('BUNNY_STORAGE_ZONE');
  }

  /**
   * Generate upload URL for desktop app to upload directly
   */
  async generateUploadUrl(
    fileName: string,
    classId: string,
    lectureId: string,
  ): Promise<string> {
    // Create structured path: /recordings/{classId}/{lectureId}/{fileName}
    const path = `recordings/${classId}/${lectureId}/${fileName}`;
    const uploadUrl = `${this.storageUrl}/${this.storageZone}/${path}`;

    return uploadUrl;
  }

  /**
   * Get signed URL for video playback
   */
  async getPlaybackUrl(assetPath: string): Promise<string> {
    // Return CDN URL
    const cdnUrl = this.config.get('BUNNY_CDN_URL');
    return `${cdnUrl}/${assetPath}`;
  }

  /**
   * Delete video from Bunny storage
   */
  async deleteVideo(assetPath: string): Promise<void> {
    const url = `${this.storageUrl}/${this.storageZone}/${assetPath}`;

    try {
      await firstValueFrom(
        this.httpService.delete(url, {
          headers: {
            AccessKey: this.apiKey,
          },
        }),
      );
    } catch (error) {
      console.error('Failed to delete video from Bunny:', error);
      throw error;
    }
  }

  /**
   * Get video info from Bunny
   */
  async getVideoInfo(assetPath: string): Promise<any> {
    const url = `${this.storageUrl}/${this.storageZone}/${assetPath}`;

    try {
      const response = await firstValueFrom(
        this.httpService.get(url, {
          headers: {
            AccessKey: this.apiKey,
          },
        }),
      );
      return response.data;
    } catch (error) {
      console.error('Failed to get video info from Bunny:', error);
      throw error;
    }
  }
}
