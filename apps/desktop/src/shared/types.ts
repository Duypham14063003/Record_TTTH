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
  backendRecordingId?: string;
  classId: string;
  className: string;
  lectureId: string;
  lectureName: string;
  filePath: string;
  fileSize: number;
  duration: number;
  startedAt: string;
  endedAt: string;
  syncStatus: 'pending' | 'synced' | 'failed' | 'uploaded' | 'expired_local_file';
  uploadUrl?: string;
}

export interface CreateRecordingDto {
  classExternalId: string;
  className: string;
  lectureExternalId: string;
  lectureName: string;
  localRelativePath: string;
  fileSizeBytes: number;
  startedAt: string;
  endedAt: string;
  durationSeconds: number;
}

export interface BackendRecording {
  id: string;
  classExternalId: string;
  className: string;
  lectureExternalId: string;
  lectureName: string;
  localRelativePath: string;
  fileSizeBytes: bigint;
  durationSeconds: number;
  startedAt: string;
  endedAt: string;
  syncStatus: string;
  bunnyAssetUrl?: string;
}

export interface RecordingLocalMetadata {
  backendRecordingId?: string;
  classExternalId: string;
  className: string;
  lectureExternalId: string;
  lectureName: string;
  localRelativePath: string;
  fileSizeBytes: number;
  durationSeconds: number;
  startedAt: string;
  endedAt: string;
  syncStatus: 'pending' | 'synced' | 'failed';
  syncError?: string;
  lastSyncAttempt?: string;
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
