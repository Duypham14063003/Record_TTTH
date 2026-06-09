import { app, shell } from 'electron';
import axios from 'axios';
import * as path from 'path';

export class ProtocolHandler {
  private readonly baseUrl = process.env.BACKEND_API_URL || 'http://localhost:3001';
  private authCallback: ((code: string) => void) | null = null;

  register(): void {
    // Register custom protocol for deep linking
    if (process.defaultApp) {
      if (process.argv.length >= 2) {
        app.setAsDefaultProtocolClient('teacherrecorder', process.execPath, [
          path.resolve(process.argv[1]),
        ]);
      }
    } else {
      app.setAsDefaultProtocolClient('teacherrecorder');
    }

    // Handle protocol on macOS
    app.on('open-url', (event, url) => {
      event.preventDefault();
      this.handleDeepLink(url);
    });

    // Handle protocol on Windows/Linux
    const gotTheLock = app.requestSingleInstanceLock();
    if (!gotTheLock) {
      app.quit();
    } else {
      app.on('second-instance', (event, commandLine) => {
        const url = commandLine.find((arg) => arg.startsWith('teacherrecorder://'));
        if (url) {
          this.handleDeepLink(url);
        }
      });
    }
  }

  async initiateLogin(): Promise<string> {
    // Call backend to create auth session
    const response = await axios.post(`${this.baseUrl}/desktop-auth/start`);

    const { authorizationUrl } = response.data;

    // Open browser for authentication
    await shell.openExternal(authorizationUrl);

    return authorizationUrl;
  }

  private handleDeepLink(url: string): void {
    console.log('Deep link received:', url);

    // Parse URL: teacherrecorder://auth/callback?code=xxx&state=yyy
    const urlObj = new URL(url);

    if (urlObj.pathname === '/auth/callback') {
      const code = urlObj.searchParams.get('code');
      const state = urlObj.searchParams.get('state');

      if (code && state) {
        // Exchange code for tokens
        this.exchangeAuthCode(code, state);
      }
    }
  }

  private async exchangeAuthCode(code: string, state: string): Promise<void> {
    try {
      const response = await axios.post(`${this.baseUrl}/desktop-auth/exchange`, {
        code,
        state,
      });

      const { accessToken, refreshToken, expiresAt } = response.data;

      // Store tokens securely (will be handled by renderer process)
      // For now, just emit event
      if (this.authCallback) {
        this.authCallback(code);
      }

      console.log('Authentication successful');
    } catch (error) {
      console.error('Auth exchange failed:', error);
    }
  }

  setAuthCallback(callback: (code: string) => void): void {
    this.authCallback = callback;
  }
}
