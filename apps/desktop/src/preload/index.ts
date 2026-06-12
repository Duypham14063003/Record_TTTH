import { contextBridge, ipcRenderer } from 'electron';
import { RecordingConfig, UploadProgress, RecentRecordingFile, RecordingMetadata, RecordingSyncStatus } from '../shared/types';

// Expose protected methods that allow the renderer process to use
// ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // Recording APIs
  recording: {
    start: (config: RecordingConfig) => ipcRenderer.invoke('recording:start', config),
    stop: () => ipcRenderer.invoke('recording:stop'),
    pause: () => ipcRenderer.invoke('recording:pause'),
    resume: () => ipcRenderer.invoke('recording:resume'),
    onStateChange: (callback: (state: any) => void) => {
      const listener = (_event: unknown, state: any) => callback(state);
      ipcRenderer.on('recording:state-changed', listener);
      return () => ipcRenderer.removeListener('recording:state-changed', listener);
    },
  },

  // Upload APIs
  upload: {
    start: (filePath: string, metadata: any) =>
      ipcRenderer.invoke('upload:start', filePath, metadata),
    onProgress: (callback: (progress: UploadProgress) => void) => {
      const listener = (_event: unknown, progress: UploadProgress) => callback(progress);
      ipcRenderer.on('upload:progress', listener);
      return () => ipcRenderer.removeListener('upload:progress', listener);
    },
  },

  // Auth APIs
  auth: {
    login: () => ipcRenderer.invoke('auth:login'),
    logout: () => ipcRenderer.invoke('auth:logout'),
    onSuccess: (callback: (data: any) => void) => {
      const listener = (_event: unknown, data: any) => callback(data);
      ipcRenderer.on('auth:success', listener);
      return () => ipcRenderer.removeListener('auth:success', listener);
    },
    onError: (callback: (data: { error: string }) => void) => {
      const listener = (_event: unknown, data: any) => callback(data);
      ipcRenderer.on('auth:error', listener);
      return () => ipcRenderer.removeListener('auth:error', listener);
    },
  },

  // Window management
  window: {
    minimize: () => ipcRenderer.invoke('window:minimize'),
    close: () => ipcRenderer.invoke('window:close'),
  },

  debug: {
    onProtocolLog: (
      callback: (payload: { level: 'log' | 'warn' | 'error'; timestamp: string; message: string }) => void,
    ) => {
      const listener = (_event: unknown, payload: any) => callback(payload);
      ipcRenderer.on('debug:protocol-log', listener);
      return () => ipcRenderer.removeListener('debug:protocol-log', listener);
    },
  },

  // File system
  dialog: {
    selectFolder: () => ipcRenderer.invoke('dialog:selectFolder'),
  },
  files: {
    listRecentRecordings: (directory?: string, teacherId?: string) =>
      ipcRenderer.invoke('files:listRecentRecordings', directory, teacherId),
    openRecording: (filePath: string) =>
      ipcRenderer.invoke('files:openRecording', filePath),
    readFile: (filePath: string) =>
      ipcRenderer.invoke('files:readFile', filePath),
    deleteFile: (filePath: string) =>
      ipcRenderer.invoke('files:deleteFile', filePath),
  },

  // Recordings API - merged local + backend
  recordings: {
    fetchAll: (directory?: string, teacherId?: string) =>
      ipcRenderer.invoke('recordings:fetchAll', directory, teacherId),
    onSynced: (callback: (data: { filePath: string; recordingId: string; syncStatus: RecordingSyncStatus }) => void) => {
      const listener = (_event: unknown, data: any) => callback(data);
      ipcRenderer.on('recording:synced', listener);
      return () => ipcRenderer.removeListener('recording:synced', listener);
    },
  },
});

// Type definitions for renderer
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
    onSuccess: (callback: (data: any) => void) => () => void;
    onError: (callback: (data: { error: string }) => void) => () => void;
  };
  window: {
    minimize: () => void;
    close: () => void;
  };
  debug: {
    onProtocolLog: (
      callback: (payload: { level: 'log' | 'warn' | 'error'; timestamp: string; message: string }) => void,
    ) => () => void;
  };
  dialog: {
    selectFolder: () => Promise<{ canceled: boolean; filePaths: string[] }>;
  };
  files: {
    listRecentRecordings: (directory?: string, teacherId?: string) => Promise<RecentRecordingFile[]>;
    openRecording: (filePath: string) => Promise<{ success: boolean; error?: string }>;
    readFile: (filePath: string) => Promise<ArrayBuffer>;
    deleteFile: (filePath: string) => Promise<{ success: boolean; error?: string }>;
  };
  recordings: {
    fetchAll: (directory?: string, teacherId?: string) => Promise<RecordingMetadata[]>;
    onSynced: (callback: (data: { filePath: string; recordingId: string; syncStatus: RecordingSyncStatus }) => void) => () => void;
  };
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}
