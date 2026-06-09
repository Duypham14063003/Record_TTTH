import { app, BrowserWindow } from 'electron';
import { join } from 'path';
import { suppressNoisyConsoleMessages } from './web-contents-logger';

export class WindowManager {
  private mainWindow: BrowserWindow | null = null;
  private miniToolbar: BrowserWindow | null = null;

  setMainWindow(window: BrowserWindow): void {
    this.mainWindow = window;
  }

  showMiniToolbar(): void {
    if (this.miniToolbar) {
      this.miniToolbar.show();
      return;
    }

    this.miniToolbar = new BrowserWindow({
      width: 440,
      height: 140,
      frame: false,
      alwaysOnTop: true,
      movable: true,
      resizable: false,
      transparent: true,
      webPreferences: {
        // This file lives under dist/main/services, so preload is two levels up.
        preload: join(__dirname, '../../preload/index.js'),
        contextIsolation: true,
        nodeIntegration: false,
      },
    });

    suppressNoisyConsoleMessages(this.miniToolbar);

    // Load mini toolbar UI
    if (!app.isPackaged) {
      this.miniToolbar.loadURL('http://localhost:3000/#/mini-toolbar');
      // Enable DevTools for debugging
      this.miniToolbar.webContents.openDevTools({ mode: 'detach' });
    } else {
      this.miniToolbar.loadFile('dist/renderer/index.html', { hash: 'mini-toolbar' });
    }

    this.miniToolbar.on('closed', () => {
      this.miniToolbar = null;
    });

    if (this.mainWindow) {
      this.mainWindow.hide();
    }

    this.miniToolbar.show();
    this.miniToolbar.focus();

    console.log('Mini toolbar created');
  }

  hideMiniToolbar(): void {
    if (this.miniToolbar) {
      this.miniToolbar.close();
      this.miniToolbar = null;
    }

    // Restore main window
    if (this.mainWindow) {
      this.mainWindow.show();
      this.mainWindow.focus();
    }
  }

  getMainWindow(): BrowserWindow | null {
    return this.mainWindow;
  }

  getMiniToolbar(): BrowserWindow | null {
    return this.miniToolbar;
  }
}
