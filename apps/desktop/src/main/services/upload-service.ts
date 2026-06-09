import axios from 'axios';
import * as fs from 'fs';
import * as path from 'path';
import FormData from 'form-data';
import { UploadProgress } from '../../shared/types';

export class UploadService {
  private readonly baseUrl = process.env.BACKEND_API_URL || 'http://localhost:3001';
  private readonly bunnyStorageUrl = process.env.BUNNY_STORAGE_URL || '';
  private readonly bunnyApiKey = process.env.BUNNY_API_KEY || '';

  async uploadToBunny(
    filePath: string,
    metadata: any,
    onProgress?: (progress: UploadProgress) => void
  ): Promise<{ url: string; assetId: string }> {
    if (!fs.existsSync(filePath)) {
      throw new Error(`File not found: ${filePath}`);
    }

    const stats = fs.statSync(filePath);
    const fileName = path.basename(filePath);
    const fileStream = fs.createReadStream(filePath);

    // First, register the recording with backend
    const recordingResponse = await axios.post(`${this.baseUrl}/recordings`, {
      ...metadata,
      fileSize: stats.size,
    });

    const recordingId = recordingResponse.data.id;

    // Create upload job
    const uploadJobResponse = await axios.post(`${this.baseUrl}/uploads/jobs`, {
      recordingId,
      fileName,
      fileSize: stats.size,
    });

    const uploadUrl = uploadJobResponse.data.uploadUrl;

    try {
      // Upload to Bunny.net
      const uploadResponse = await axios.put(uploadUrl, fileStream, {
        headers: {
          'Content-Type': 'video/mp4',
          'AccessKey': this.bunnyApiKey,
        },
        maxBodyLength: Infinity,
        maxContentLength: Infinity,
        onUploadProgress: (progressEvent) => {
          if (onProgress && progressEvent.total) {
            const progress: UploadProgress = {
              fileId: recordingId,
              loaded: progressEvent.loaded,
              total: progressEvent.total,
              percentage: Math.round((progressEvent.loaded / progressEvent.total) * 100),
            };
            onProgress(progress);
          }
        },
      });

      // Notify backend of successful upload
      await axios.post(`${this.baseUrl}/uploads/jobs/${uploadJobResponse.data.id}/complete`, {
        bunnyUrl: uploadResponse.data.url || uploadUrl,
      });

      return {
        url: uploadResponse.data.url || uploadUrl,
        assetId: uploadResponse.data.assetId || recordingId,
      };
    } catch (error: any) {
      // Notify backend of failed upload
      await axios.post(`${this.baseUrl}/uploads/jobs/${uploadJobResponse.data.id}/fail`, {
        error: error.message,
      });

      throw error;
    }
  }

  async retryUpload(recordingId: string): Promise<void> {
    await axios.post(`${this.baseUrl}/uploads/jobs/${recordingId}/retry`);
  }
}
