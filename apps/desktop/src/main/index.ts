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

function getDefaultRecordingsDir(): string {
  return join(homedir(), "TeacherRecordings");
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

    const metadata: RecordingLocalMetadata = {
      classExternalId: config.classId,
      className: config.className,
      lectureExternalId: config.lectureId,
      lectureName: config.lectureName,
      localRelativePath: relativePath,
      fileSizeBytes: result.fileSize,
      durationSeconds: result.duration,
      startedAt: ffmpegService.getStartTimeISO(),
      endedAt: new Date().toISOString(),
      syncStatus: "pending",
    };

    // 4. Save metadata locally
    await metadataService.saveRecordingMetadata(result.filePath, metadata);

    // 5. Try to sync to backend in background (non-blocking)
    syncRecordingInBackground(result.filePath, metadata);

    return { success: true, ...result };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
});

// Background sync function
async function syncRecordingInBackground(
  filePath: string,
  metadata: RecordingLocalMetadata,
) {
  try {
    const accessToken = protocolHandler.getAccessToken();
    if (!accessToken) {
      console.warn("No access token available, deferring sync");
      return;
    }

    // Sync to backend
    const response = await recordingApiService.syncRecordingMetadata(
      accessToken,
      {
        classExternalId: metadata.classExternalId,
        className: metadata.className,
        lectureExternalId: metadata.lectureExternalId,
        lectureName: metadata.lectureName,
        localRelativePath: metadata.localRelativePath,
        fileSizeBytes: metadata.fileSizeBytes,
        startedAt: metadata.startedAt,
        endedAt: metadata.endedAt,
        durationSeconds: metadata.durationSeconds,
      },
    );

    // Update local metadata with backend ID
    await metadataService.updateSyncStatus(filePath, {
      backendRecordingId: response.id,
      syncStatus: "synced",
      lastSyncAttempt: new Date().toISOString(),
    });

    // Notify renderer
    mainWindow?.webContents.send("recording:synced", {
      filePath,
      recordingId: response.id,
    });

    console.log("Recording synced successfully:", response.id);
  } catch (error: any) {
    console.error("Background sync failed:", error);
    await metadataService.updateSyncStatus(filePath, {
      syncStatus: "failed",
      syncError: error.message,
      lastSyncAttempt: new Date().toISOString(),
    });
  }
}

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
  async (_event, directory?: string) => {
    try {
      const targetDirectory = directory || getDefaultRecordingsDir();
      return collectVideoFiles(targetDirectory);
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

// Recordings API - Fetch all with merge
ipcMain.handle("recordings:fetchAll", async (_event, directory?: string) => {
  try {
    // 1. Get local files
    const targetDirectory = directory || getDefaultRecordingsDir();
    const localFiles = collectVideoFiles(targetDirectory);

    // 2. Load metadata for each local file
    const localFilesWithMetadata = await Promise.all(
      localFiles.map(async (file) => {
        const metadata = await metadataService.loadRecordingMetadata(
          file.filePath,
        );
        return {
          ...file,
          backendRecordingId: metadata?.backendRecordingId,
          syncStatus: metadata?.syncStatus || "pending",
          classExternalId: metadata?.classExternalId,
          lectureExternalId: metadata?.lectureExternalId,
        };
      }),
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
      targetDirectory,
    );

    return merged;
  } catch (error) {
    console.error("Failed to fetch recordings:", error);
    return [];
  }
});

function mergeRecordings(
  local: any[],
  backend: BackendRecording[],
  baseDir: string,
): RecordingMetadata[] {
  const backendById = new Map(backend.map((r) => [r.id, r]));
  const backendByPath = new Map(backend.map((r) => [r.localRelativePath, r]));

  // Merge local files with backend data
  const merged: RecordingMetadata[] = local.map((localFile) => {
    const relativePath = relative(baseDir, localFile.filePath);

    // Match by backend ID first, then by relative path
    const backendMatch = localFile.backendRecordingId
      ? backendById.get(localFile.backendRecordingId)
      : backendByPath.get(relativePath);

    if (backendMatch) {
      return {
        id: localFile.id,
        backendRecordingId: backendMatch.id,
        classId: backendMatch.classExternalId,
        className: backendMatch.className,
        lectureId: backendMatch.lectureExternalId,
        lectureName: backendMatch.lectureName,
        filePath: localFile.filePath,
        fileSize: localFile.fileSize,
        duration: backendMatch.durationSeconds,
        startedAt: backendMatch.startedAt,
        endedAt: backendMatch.endedAt,
        syncStatus: (backendMatch.syncStatus === "UPLOADED"
          ? "uploaded"
          : "synced") as "synced" | "uploaded",
        uploadUrl: backendMatch.bunnyAssetUrl,
      };
    }

    // Local file only (not synced or sync failed)
    return {
      id: localFile.id,
      backendRecordingId: localFile.backendRecordingId,
      classId: localFile.classExternalId || "",
      className: localFile.className,
      lectureId: localFile.lectureExternalId || "",
      lectureName: localFile.lectureName,
      filePath: localFile.filePath,
      fileSize: localFile.fileSize,
      duration: 0,
      startedAt: localFile.startedAt,
      endedAt: localFile.startedAt,
      syncStatus: (localFile.syncStatus || "pending") as
        | "pending"
        | "synced"
        | "failed",
    };
  });

  // Add backend-only recordings (no local file)
  backend.forEach((backendRec) => {
    const localExists = local.some(
      (l) =>
        l.backendRecordingId === backendRec.id ||
        relative(baseDir, l.filePath) === backendRec.localRelativePath,
    );

    if (!localExists) {
      merged.push({
        id: backendRec.id,
        backendRecordingId: backendRec.id,
        classId: backendRec.classExternalId,
        className: backendRec.className,
        lectureId: backendRec.lectureExternalId,
        lectureName: backendRec.lectureName,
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
