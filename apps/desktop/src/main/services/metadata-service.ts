import * as fs from 'fs/promises';
import * as path from 'path';
import { RecordingLocalMetadata } from '../../shared/types';

export class MetadataService {
  /**
   * Get metadata file path for a video file
   * Example: recording.mp4 -> recording.meta.json
   */
  private getMetadataPath(videoFilePath: string): string {
    const ext = path.extname(videoFilePath);
    const basePath = videoFilePath.slice(0, -ext.length);
    return `${basePath}.meta.json`;
  }

  /**
   * Save recording metadata to a JSON file alongside the video
   */
  async saveRecordingMetadata(videoFilePath: string, metadata: RecordingLocalMetadata): Promise<void> {
    const metadataPath = this.getMetadataPath(videoFilePath);

    try {
      await fs.writeFile(metadataPath, JSON.stringify(metadata, null, 2), 'utf-8');
      console.log(`Metadata saved: ${metadataPath}`);
    } catch (error) {
      console.error(`Failed to save metadata for ${videoFilePath}:`, error);
      throw error;
    }
  }

  /**
   * Load recording metadata from JSON file
   */
  async loadRecordingMetadata(videoFilePath: string): Promise<RecordingLocalMetadata | null> {
    const metadataPath = this.getMetadataPath(videoFilePath);

    try {
      const content = await fs.readFile(metadataPath, 'utf-8');
      return JSON.parse(content) as RecordingLocalMetadata;
    } catch (error: any) {
      if (error.code === 'ENOENT') {
        // File doesn't exist - this is normal for old recordings
        return null;
      }
      console.error(`Failed to load metadata for ${videoFilePath}:`, error);
      return null;
    }
  }

  /**
   * Update specific fields in metadata
   */
  async updateSyncStatus(videoFilePath: string, updates: Partial<RecordingLocalMetadata>): Promise<void> {
    const existing = await this.loadRecordingMetadata(videoFilePath);

    if (!existing) {
      console.warn(`No metadata found for ${videoFilePath}, cannot update`);
      return;
    }

    const updated = { ...existing, ...updates };
    await this.saveRecordingMetadata(videoFilePath, updated);
  }
}
