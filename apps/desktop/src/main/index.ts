import { app, BrowserWindow, ipcMain, protocol, dialog, shell } from "electron";
import { extname, join, relative, sep } from "path";
import { homedir } from "os";
import { existsSync, readdirSync, statSync } from "fs";
import { FFmpegService } from "./services/ffmpeg-service";
import { UploadService } from "./services/upload-service";
import { ProtocolHandler } from "./services/protocol-handler";
import { WindowManager } from "./services/window-manager";
import { suppressNoisyConsoleMessages } from "./services/web-contents-logger";
import {
  RecentRecordingFile,
  RecordingLocalMetadata,
  CreateRecordingDto,
  BackendRecording,
  RecordingMetadata,
  RecordingSyncStatus,
} from "../shared/types";
import { RecordingApiService } from "./services/recording-api-service";
import { MetadataService } from "./services/metadata-service";

// Only Windows Squirrel builds need this module, and it may be absent in local dev.
if (process.platform === "win32") {
  try {
    if (require("electron-squirrel-startup")) {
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
const recordingApiService = new RecordingApiService();
const metadataService = new MetadataService();
const VIDEO_EXTENSIONS = new Set([".mp4", ".mov", ".mkv", ".webm"]);

type LocalRecordingWithMetadata = RecentRecordingFile & {
  backendRecordingId?: string;
  localRelativePath?: string;
  syncStatus: Exclude<RecordingSyncStatus, "expired_local_file">;
  classExternalId?: string;
  lectureExternalId?: string;
  teacherId?: string;
};

function getDefaultRecordingsDir(): string {
  return join(homedir(), "TeacherRecordings");
}

function getDisplayClassName(
  className: string | undefined,
  fallback = "Chưa rõ lớp học",
): string {
  return className?.trim() || fallback;
}

function getDisplayLectureName(
  lectureName: string | undefined,
  fallback = "Chưa rõ bài giảng",
): string {
  return lectureName?.trim() || fallback;
}

function normalizeBackendSyncStatus(
  status: string | undefined,
): RecordingSyncStatus {
  switch (status) {
    case "QUEUED":
      return "queued";
    case "UPLOADING":
      return "uploading";
    case "UPLOADED":
      return "uploaded";
    case "FAILED":
      return "failed";
    case "EXPIRED_LOCAL_FILE":
      return "expired_local_file";
    default:
      return "queued";
  }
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
      const lectureName =
        pathSegments[pathSegments.length - 2] || "Chưa rõ bài giảng";
      const className =
        pathSegments[pathSegments.length - 3] || "Chưa rõ lớp học";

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
    .sort(
      (a, b) =>
        new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime(),
    )
    .slice(0, 20);
}

const createWindow = (): void => {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      preload: join(__dirname, "../preload/index.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  suppressNoisyConsoleMessages(mainWindow);
  windowManager.setMainWindow(mainWindow);
  protocolHandler.setMainWindow(mainWindow);

  // Listen to recording state changes
  ffmpegService.onStateChange((state) => {
    mainWindow?.webContents.send("recording:state-changed", state);
    windowManager
      .getMiniToolbar()
      ?.webContents.send("recording:state-changed", state);
  });

  // Load the app
  if (!app.isPackaged) {
    mainWindow.loadURL("http://localhost:3000");
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(join(__dirname, "../renderer/index.html"));
  }
};

app.whenReady().then(() => {
  // Register protocol handler for deep links
  protocolHandler.register();

  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

// IPC Handlers

// Recording
ipcMain.handle("recording:start", async (event, config) => {
  try {
    // Use user-selected directory or default to home directory
    let absolutePath: string;

    if (config.outputPath.includes("~/TeacherRecordings")) {
      // Default path - convert to absolute
      const recordingsDir = getDefaultRecordingsDir();
      const relativePath = config.outputPath.replace("~/TeacherRecordings", "");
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

ipcMain.handle("recording:stop", async () => {
  try {
    // 1. Stop FFmpeg recording
    const result = await ffmpegService.stopRecording();
    windowManager.hideMiniToolbar();

    // 2. Get recording context
    const config = ffmpegService.getLastRecordingConfig();
    if (!config) {
      return { success: true, ...result };
    }

    // 3. Prepare metadata
    const recordingsDir = getDefaultRecordingsDir();
    const relativePath = relative(recordingsDir, result.filePath);
    const teacherId = config.teacherId;
    const startedAt = ffmpegService.getStartTimeISO();
    const endedAt = new Date().toISOString();

    const metadata: RecordingLocalMetadata = {
      teacherId,
      classExternalId: config.classExternalId,
      className: config.className,
      lectureExternalId: config.lectureExternalId,
      lectureName: config.lectureName,
      localRelativePath: relativePath,
      fileSizeBytes: result.fileSize,
      durationSeconds: result.duration,
      startedAt,
      endedAt,
      syncStatus: "failed",
    };

    const accessToken = protocolHandler.getAccessToken();
    if (!accessToken) {
      metadata.syncError = "Unauthorized: Access token expired or invalid";
      metadata.lastSyncAttempt = new Date().toISOString();
      await metadataService.saveRecordingMetadata(result.filePath, metadata);
      return { success: true, ...result };
    }

    const createRecordingDto: CreateRecordingDto = {
      classExternalId: metadata.classExternalId,
      className: metadata.className,
      lectureExternalId: metadata.lectureExternalId,
      lectureName: metadata.lectureName,
      localRelativePath: metadata.localRelativePath,
      fileSizeBytes: metadata.fileSizeBytes,
      startedAt: metadata.startedAt,
      endedAt: metadata.endedAt,
      durationSeconds: metadata.durationSeconds,
    };

    try {
      const response = await recordingApiService.syncRecordingMetadata(
        accessToken,
        createRecordingDto,
      );

      metadata.backendRecordingId = response.id;
      metadata.syncStatus = "queued";
      metadata.lastSyncAttempt = new Date().toISOString();
    } catch (error: any) {
      metadata.syncStatus = "failed";
      metadata.syncError = error.message;
      metadata.lastSyncAttempt = new Date().toISOString();
    }

    // 4. Save metadata locally
    await metadataService.saveRecordingMetadata(result.filePath, metadata);

    if (metadata.backendRecordingId) {
      mainWindow?.webContents.send("recording:synced", {
        filePath: result.filePath,
        recordingId: metadata.backendRecordingId,
        syncStatus: metadata.syncStatus,
      });
    }

    return { success: true, ...result };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle("recording:pause", async () => {
  try {
    await ffmpegService.pauseRecording();
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle("recording:resume", async () => {
  try {
    await ffmpegService.resumeRecording();
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
});

// Upload
ipcMain.handle(
  "upload:start",
  async (event, filePath: string, metadata: any) => {
    try {
      const result = await uploadService.uploadToBunny(
        filePath,
        metadata,
        (progress) => {
          mainWindow?.webContents.send("upload:progress", progress);
        },
      );
      return { success: true, ...result };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  },
);

// Auth
ipcMain.handle("auth:login", async () => {
  try {
    const authUrl = await protocolHandler.initiateLogin();
    return { success: true, authUrl };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
});

// Window management
ipcMain.handle("window:minimize", () => {
  mainWindow?.minimize();
});

ipcMain.handle("window:close", () => {
  mainWindow?.close();
});

// File system
ipcMain.handle("dialog:selectFolder", async () => {
  if (!mainWindow) return { canceled: true };

  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ["openDirectory", "createDirectory"],
    title: "Chọn thư mục lưu video",
    defaultPath: join(homedir(), "TeacherRecordings"),
  });

  return result;
});

ipcMain.handle(
  "files:listRecentRecordings",
  async (_event, directory?: string, teacherId?: string) => {
    try {
      const targetDirectory = directory || getDefaultRecordingsDir();
      const localFiles = collectVideoFiles(targetDirectory);
      const filteredFiles = await filterLocalFilesByTeacher(
        localFiles,
        teacherId,
      );
      return filteredFiles;
    } catch (error) {
      console.error("Failed to list recent recordings:", error);
      return [];
    }
  },
);

ipcMain.handle("files:openRecording", async (_event, filePath: string) => {
  try {
    if (!filePath || !existsSync(filePath)) {
      return { success: false, error: "Không tìm thấy file video." };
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

ipcMain.handle("files:readFile", async (_event, filePath: string) => {
  const fs = require("fs").promises;
  try {
    if (!filePath || !existsSync(filePath)) {
      throw new Error("File not found");
    }
    const buffer = await fs.readFile(filePath);
    return buffer;
  } catch (error: any) {
    throw new Error(`Failed to read file: ${error.message}`);
  }
});

ipcMain.handle("files:deleteFile", async (_event, filePath: string) => {
  const fs = require("fs").promises;
  try {
    if (!filePath) {
      return { success: false, error: "File path is required" };
    }

    console.log('[files:deleteFile] Attempting to delete:', filePath);

    if (!existsSync(filePath)) {
      console.log('[files:deleteFile] File does not exist:', filePath);
      return { success: true }; // Consider it successful if already deleted
    }

    // Delete the video file
    await fs.unlink(filePath);
    console.log('[files:deleteFile] Video file deleted:', filePath);

    // Try to delete metadata JSON file if exists
    const metadataPath = filePath.replace(/\.[^.]+$/, '.json');
    if (existsSync(metadataPath)) {
      try {
        await fs.unlink(metadataPath);
        console.log('[files:deleteFile] Metadata file deleted:', metadataPath);
      } catch (metaError: any) {
        console.warn('[files:deleteFile] Failed to delete metadata file:', metaError.message);
        // Don't fail the whole operation if metadata deletion fails
      }
    }

    return { success: true };
  } catch (error: any) {
    console.error('[files:deleteFile] Error:', error);
    return { success: false, error: error.message };
  }
});

// Recordings API - Fetch all with merge
ipcMain.handle(
  "recordings:fetchAll",
  async (_event, directory?: string, teacherId?: string) => {
  try {
    // 1. Get local files
    const targetDirectory = directory || getDefaultRecordingsDir();
    const localFiles = collectVideoFiles(targetDirectory);

    // 2. Load metadata for each local file
    const localFilesWithMetadata = await loadLocalFilesWithMetadata(
      localFiles,
      teacherId,
    );

    // 3. Fetch from backend
    const accessToken = protocolHandler.getAccessToken();
    let backendRecordings: BackendRecording[] = [];

    if (accessToken) {
      try {
        backendRecordings =
          await recordingApiService.fetchRecordings(accessToken);
      } catch (error) {
        console.error("Failed to fetch recordings from backend:", error);
        // Continue with local-only data
      }
    }

    // 4. Merge local and backend recordings
    const merged = mergeRecordings(
      localFilesWithMetadata,
      backendRecordings,
    );

    return merged;
  } catch (error) {
    console.error("Failed to fetch recordings:", error);
    return [];
  }
},
);

async function loadLocalFilesWithMetadata(
  localFiles: RecentRecordingFile[],
  teacherId?: string,
): Promise<LocalRecordingWithMetadata[]> {
  const localFilesWithMetadata = await Promise.all(
    localFiles.map(async (file) => {
      const metadata = await metadataService.loadRecordingMetadata(file.filePath);
      return {
        ...file,
        backendRecordingId: metadata?.backendRecordingId,
        localRelativePath: metadata?.localRelativePath,
        syncStatus: metadata?.syncStatus || "failed",
        classExternalId: metadata?.classExternalId,
        lectureExternalId: metadata?.lectureExternalId,
        teacherId: metadata?.teacherId,
      };
    }),
  );

  if (!teacherId) {
    return localFilesWithMetadata.filter((file) => Boolean(file.teacherId));
  }

  return localFilesWithMetadata.filter((file) => file.teacherId === teacherId);
}

async function filterLocalFilesByTeacher(
  localFiles: RecentRecordingFile[],
  teacherId?: string,
): Promise<RecentRecordingFile[]> {
  const filesWithMetadata = await loadLocalFilesWithMetadata(localFiles, teacherId);
  return filesWithMetadata.map(
    ({ backendRecordingId, localRelativePath, syncStatus, classExternalId, lectureExternalId, teacherId: _teacherId, ...file }) => file,
  );
}

function mergeRecordings(
  local: LocalRecordingWithMetadata[],
  backend: BackendRecording[],
): RecordingMetadata[] {
  const backendById = new Map(backend.map((r) => [r.id, r]));
  const backendByPath = new Map(backend.map((r) => [r.localRelativePath, r]));

  // Merge local files with backend data
  const merged: RecordingMetadata[] = local.map((localFile) => {
    // Match by backend ID first, then by relative path
    const backendMatch = localFile.backendRecordingId
      ? backendById.get(localFile.backendRecordingId)
      : localFile.localRelativePath
        ? backendByPath.get(localFile.localRelativePath)
        : undefined;

    if (backendMatch) {
      return {
        id: localFile.id,
        backendRecordingId: backendMatch.id,
        name: backendMatch.name,
        classId: backendMatch.classExternalId,
        className: getDisplayClassName(
          backendMatch.classNameSnapshot,
          localFile.className,
        ),
        lectureId: backendMatch.lectureExternalId,
        lectureName: getDisplayLectureName(
          backendMatch.lectureNameSnapshot,
          localFile.lectureName,
        ),
        filePath: localFile.filePath,
        fileSize: localFile.fileSize,
        duration: backendMatch.durationSeconds,
        startedAt: backendMatch.startedAt,
        endedAt: backendMatch.endedAt,
        syncStatus: normalizeBackendSyncStatus(backendMatch.syncStatus),
        uploadUrl: backendMatch.bunnyAssetUrl,
      };
    }

    // Local file only (not synced or sync failed)
    return {
      id: localFile.id,
      backendRecordingId: localFile.backendRecordingId,
      classId: localFile.classExternalId || "",
      className: getDisplayClassName(localFile.className),
      lectureId: localFile.lectureExternalId || "",
      lectureName: getDisplayLectureName(localFile.lectureName),
      filePath: localFile.filePath,
      fileSize: localFile.fileSize,
      duration: 0,
      startedAt: localFile.startedAt,
      endedAt: localFile.startedAt,
      syncStatus: localFile.syncStatus || "failed",
    };
  });

  // Add backend-only recordings (no local file)
  backend.forEach((backendRec) => {
    const localExists = local.some(
      (l) =>
        l.backendRecordingId === backendRec.id ||
        l.localRelativePath === backendRec.localRelativePath,
    );

    if (!localExists) {
      merged.push({
        id: backendRec.id,
        backendRecordingId: backendRec.id,
        name: backendRec.name,
        classId: backendRec.classExternalId,
        className: getDisplayClassName(backendRec.classNameSnapshot),
        lectureId: backendRec.lectureExternalId,
        lectureName: getDisplayLectureName(backendRec.lectureNameSnapshot),
        filePath: "", // No local file
        fileSize: Number(backendRec.fileSizeBytes),
        duration: backendRec.durationSeconds,
        startedAt: backendRec.startedAt,
        endedAt: backendRec.endedAt || backendRec.startedAt,
        syncStatus: "expired_local_file" as const,
      });
    }
  });

  return merged;
}
