import { app, BrowserWindow, ipcMain, protocol, dialog, shell } from 'electron';
import { extname, join, relative, sep } from 'path';
import { homedir } from 'os';
import { existsSync, readdirSync, statSync } from 'fs';
import { FFmpegService } from './services/ffmpeg-service';
import { UploadService } from './services/upload-service';
import { ProtocolHandler } from './services/protocol-handler';
import { WindowManager } from './services/window-manager';
import { suppressNoisyConsoleMessages } from './services/web-contents-logger';
import { RecentRecordingFile } from '../shared/types';

// Only Windows Squirrel builds need this module, and it may be absent in local dev.
if (process.platform === 'win32') {
  try {
    if (require('electron-squirrel-startup')) {
      app.quit();
    }
  } catch {
    // Ignore when the optional dependency is not installed.
  }
}

let mainWindow: BrowserWindow | null = null;
const ffmpegService = new FFmpegService();
const uploadService = new UploadService();
const protocolHandler = new ProtocolHandler();
const windowManager = new WindowManager();
const VIDEO_EXTENSIONS = new Set(['.mp4', '.mov', '.mkv', '.webm']);

function getDefaultRecordingsDir(): string {
  return join(homedir(), 'TeacherRecordings');
}

function collectVideoFiles(directory: string): RecentRecordingFile[] {
  if (!existsSync(directory)) {
    return [];
  }

  const items: RecentRecordingFile[] = [];

  const walk = (currentDir: string) => {
    const entries = readdirSync(currentDir, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = join(currentDir, entry.name);

      if (entry.isDirectory()) {
        walk(fullPath);
        continue;
      }

      if (!entry.isFile()) {
        continue;
      }

      const extension = extname(entry.name).toLowerCase();
      if (!VIDEO_EXTENSIONS.has(extension)) {
        continue;
      }

      const stats = statSync(fullPath);
      const relativePath = relative(directory, fullPath);
      const pathSegments = relativePath.split(sep).filter(Boolean);
      const fileName = pathSegments[pathSegments.length - 1] || entry.name;
      const lectureName = pathSegments[pathSegments.length - 2] || 'Chưa rõ bài giảng';
      const className = pathSegments[pathSegments.length - 3] || 'Chưa rõ lớp học';

      items.push({
        id: fullPath,
        filePath: fullPath,
        fileName,
        fileSize: stats.size,
        startedAt: stats.mtime.toISOString(),
        className,
        lectureName,
      });
    }
  };

  walk(directory);

  return items
    .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime())
    .slice(0, 20);
}

const createWindow = (): void => {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  suppressNoisyConsoleMessages(mainWindow);
  windowManager.setMainWindow(mainWindow);

  // Listen to recording state changes
  ffmpegService.onStateChange((state) => {
    mainWindow?.webContents.send('recording:state-changed', state);
    windowManager.getMiniToolbar()?.webContents.send('recording:state-changed', state);
  });

  // Load the app
  if (!app.isPackaged) {
    mainWindow.loadURL('http://localhost:3000');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'));
  }
};

app.whenReady().then(() => {
  // Register protocol handler for deep links
  protocolHandler.register();

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// IPC Handlers

// Recording
ipcMain.handle('recording:start', async (event, config) => {
  try {
    // Use user-selected directory or default to home directory
    let absolutePath: string;

    if (config.outputPath.includes('~/TeacherRecordings')) {
      // Default path - convert to absolute
      const recordingsDir = getDefaultRecordingsDir();
      const relativePath = config.outputPath.replace('~/TeacherRecordings', '');
      absolutePath = join(recordingsDir, relativePath);
    } else {
      // User has already selected a directory
      absolutePath = config.outputPath;
    }

    const absoluteConfig = {
      ...config,
      outputPath: absolutePath,
    };

    await ffmpegService.startRecording(absoluteConfig);
    windowManager.showMiniToolbar();
    return { success: true, outputPath: absolutePath };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('recording:stop', async () => {
  try {
    const result = await ffmpegService.stopRecording();
    windowManager.hideMiniToolbar();
    return { success: true, ...result };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('recording:pause', async () => {
  try {
    await ffmpegService.pauseRecording();
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('recording:resume', async () => {
  try {
    await ffmpegService.resumeRecording();
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
});

// Upload
ipcMain.handle('upload:start', async (event, filePath: string, metadata: any) => {
  try {
    const result = await uploadService.uploadToBunny(filePath, metadata, (progress) => {
      mainWindow?.webContents.send('upload:progress', progress);
    });
    return { success: true, ...result };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
});

// Auth
ipcMain.handle('auth:login', async () => {
  try {
    const authUrl = await protocolHandler.initiateLogin();
    return { success: true, authUrl };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
});

// Window management
ipcMain.handle('window:minimize', () => {
  mainWindow?.minimize();
});

ipcMain.handle('window:close', () => {
  mainWindow?.close();
});

// File system
ipcMain.handle('dialog:selectFolder', async () => {
  if (!mainWindow) return { canceled: true };

  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory', 'createDirectory'],
    title: 'Chọn thư mục lưu video',
    defaultPath: join(homedir(), 'TeacherRecordings'),
  });

  return result;
});

ipcMain.handle('files:listRecentRecordings', async (_event, directory?: string) => {
  try {
    const targetDirectory = directory || getDefaultRecordingsDir();
    return collectVideoFiles(targetDirectory);
  } catch (error) {
    console.error('Failed to list recent recordings:', error);
    return [];
  }
});

ipcMain.handle('files:openRecording', async (_event, filePath: string) => {
  try {
    if (!filePath || !existsSync(filePath)) {
      return { success: false, error: 'Không tìm thấy file video.' };
    }

    const openError = await shell.openPath(filePath);
    if (openError) {
      return { success: false, error: openError };
    }

    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
});
