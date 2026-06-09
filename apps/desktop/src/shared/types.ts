// Shared types between main and renderer processes
export interface RecordingConfig {
  classId: string;
  className: string;
  lectureId: string;
  lectureName: string;
  outputPath: string;
}

export interface RecordingState {
  isRecording: boolean;
  isPaused: boolean;
  duration: number;
  filePath?: string;
}

export interface UploadProgress {
  fileId: string;
  loaded: number;
  total: number;
  percentage: number;
}

export interface ClassInfo {
  id: string;
  name: string;
  externalId: string;
}

export interface LectureInfo {
  id: string;
  name: string;
  externalId: string;
  classId: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}

export interface RecordingMetadata {
  id: string;
  classId: string;
  className: string;
  lectureId: string;
  lectureName: string;
  filePath: string;
  fileSize: number;
  duration: number;
  startedAt: string;
  endedAt: string;
  syncStatus: 'queued' | 'uploading' | 'uploaded' | 'failed' | 'expired_local_file';
}

export interface RecentRecordingFile {
  id: string;
  filePath: string;
  fileName: string;
  fileSize: number;
  startedAt: string;
  className: string;
  lectureName: string;
}
