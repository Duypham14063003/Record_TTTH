import axios from 'axios';
import { CreateRecordingDto, BackendRecording } from '../../shared/types';

export class RecordingApiService {
  private baseUrl = process.env.BACKEND_API_URL || 'http://localhost:3001';

  async syncRecordingMetadata(accessToken: string, metadata: CreateRecordingDto): Promise<{ id: string }> {
    try {
      const response = await axios.post(`${this.baseUrl}/recordings`, metadata, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      return { id: response.data.id };
    } catch (error: any) {
      if (error.response?.status === 401) {
        throw new Error('Unauthorized: Access token expired or invalid');
      }
      throw error;
    }
  }

  async fetchRecordings(accessToken: string): Promise<BackendRecording[]> {
    try {
      const response = await axios.get(`${this.baseUrl}/recordings`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      return response.data;
    } catch (error: any) {
      if (error.response?.status === 401) {
        throw new Error('Unauthorized: Access token expired or invalid');
      }
      throw error;
    }
  }

  async updateRecordingStatus(accessToken: string, recordingId: string, status: string): Promise<void> {
    try {
      await axios.patch(
        `${this.baseUrl}/recordings/${recordingId}/status`,
        { status },
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );
    } catch (error: any) {
      if (error.response?.status === 401) {
        throw new Error('Unauthorized: Access token expired or invalid');
      }
      throw error;
    }
  }
}
