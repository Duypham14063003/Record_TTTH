import type { RecordingConfig, UploadProgress, RecentRecordingFile, RecordingMetadata } from '../../../shared/types';

export interface ElectronAPI {
  recording: {
    start: (config: RecordingConfig) => Promise<{ success: boolean; outputPath?: string; error?: string }>;
    stop: () => Promise<{ success: boolean; filePath?: string; duration?: number; fileSize?: number; error?: string }>;
    pause: () => Promise<{ success: boolean; error?: string }>;
    resume: () => Promise<{ success: boolean; error?: string }>;
    onStateChange: (callback: (state: any) => void) => () => void;
  };
  upload: {
    start: (filePath: string, metadata: any) => Promise<{ success: boolean; url?: string; assetId?: string; error?: string }>;
    onProgress: (callback: (progress: UploadProgress) => void) => () => void;
  };
  auth: {
    login: () => Promise<{ success: boolean; authUrl?: string; error?: string }>;
    logout: () => Promise<{ success: boolean; error?: string }>;
  };
  window: {
    minimize: () => void;
    close: () => void;
  };
  dialog: {
    selectFolder: () => Promise<{ canceled: boolean; filePaths: string[] }>;
  };
  files: {
    listRecentRecordings: (directory?: string) => Promise<RecentRecordingFile[]>;
    openRecording: (filePath: string) => Promise<{ success: boolean; error?: string }>;
  };
  recordings: {
    fetchAll: (directory?: string) => Promise<RecordingMetadata[]>;
    onSynced: (callback: (data: { filePath: string; recordingId: string }) => void) => () => void;
  };
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}

export {};
