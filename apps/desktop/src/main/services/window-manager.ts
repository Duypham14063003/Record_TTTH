import { app, BrowserWindow } from 'electron';
import { join } from 'path';
import { suppressNoisyConsoleMessages } from './web-contents-logger';

export class WindowManager {
  private mainWindow: BrowserWindow | null = null;
  private miniToolbar: BrowserWindow | null = null;
  private isClosingMiniToolbar = false;

  setMainWindow(window: BrowserWindow): void {
    this.mainWindow = window;
  }

  showMiniToolbar(): void {
    if (this.miniToolbar) {
      this.miniToolbar.show();
      if (this.miniToolbar.isMinimized()) {
        this.miniToolbar.restore();
      }
      this.miniToolbar.focus();
      return;
    }

    this.miniToolbar = new BrowserWindow({
      width: 620,
      height: 250,
      minWidth: 520,
      minHeight: 220,
      useContentSize: true,
      frame: true,
      alwaysOnTop: true,
      movable: true,
      resizable: true,
      minimizable: true,
      maximizable: true,
      fullscreenable: false,
      autoHideMenuBar: true,
      backgroundColor: '#0f172a',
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
    } else {
      this.miniToolbar.loadFile('dist/renderer/index.html', { hash: 'mini-toolbar' });
    }

    this.miniToolbar.on('close', (event) => {
      if (!this.isClosingMiniToolbar) {
        event.preventDefault();
        this.miniToolbar?.minimize();
      }
    });

    this.miniToolbar.on('closed', () => {
      this.miniToolbar = null;
      this.isClosingMiniToolbar = false;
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
      this.isClosingMiniToolbar = true;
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
