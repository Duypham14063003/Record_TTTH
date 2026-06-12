import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class BunnyService {
  private readonly streamBaseUrl: string;
  private readonly libraryId: string;
  private readonly accessKey: string;

  constructor(
    private config: ConfigService,
    private httpService: HttpService,
  ) {
    this.streamBaseUrl = this.config.get('BUNNY_STREAM_BASE_URL');
    this.libraryId = this.config.get('BUNNY_LIBRARY_ID');
    this.accessKey = this.config.get('BUNNY_ACCESS_KEY');
  }

  /**
   * Create video object in Bunny Stream and get upload URL
   */
  async createVideo(title: string, collectionId?: string) {
    const url = `${this.streamBaseUrl}/library/${this.libraryId}/videos`;

    const response = await firstValueFrom(
      this.httpService.post(url, { title, collectionId }, {
        headers: { AccessKey: this.accessKey },
      }),
    );

    return {
      videoId: response.data.guid,
      uploadUrl: `${this.streamBaseUrl}/library/${this.libraryId}/videos/${response.data.guid}`,
    };
  }

  /**
   * Get video info
   */
  async getVideoInfo(videoId: string) {
    const url = `${this.streamBaseUrl}/library/${this.libraryId}/videos/${videoId}`;

    const response = await firstValueFrom(
      this.httpService.get(url, {
        headers: { AccessKey: this.accessKey },
      }),
    );

    return response.data;
  }

  /**
   * Delete video
   */
  async deleteVideo(videoId: string) {
    const url = `${this.streamBaseUrl}/library/${this.libraryId}/videos/${videoId}`;

    await firstValueFrom(
      this.httpService.delete(url, {
        headers: { AccessKey: this.accessKey },
      }),
    );
  }
}
