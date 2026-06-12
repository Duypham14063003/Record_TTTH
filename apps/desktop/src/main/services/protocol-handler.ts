import { app, shell, BrowserWindow } from "electron";
import axios from "axios";
import * as path from "path";

export class ProtocolHandler {
  private readonly desktopRedirectUri = "teacherrecorder://auth/callback";
  private readonly baseUrl =
    process.env.BACKEND_API_URL || "http://localhost:3001";
  private authCallback: ((code: string) => void) | null = null;
  private accessToken: string | null = null;
  private refreshToken: string | null = null;
  private deviceId: string = this.getOrCreateDeviceId();
  private codeVerifier: string | null = null;
  private state: string | null = null;
  private mainWindow: BrowserWindow | null = null;

  private serializeArg(arg: unknown): string {
    if (typeof arg === "string") {
      return arg;
    }

    if (arg instanceof Error) {
      return arg.stack || arg.message;
    }

    try {
      return JSON.stringify(arg, null, 2);
    } catch {
      return String(arg);
    }
  }

  private emitRendererLog(
    level: "log" | "warn" | "error",
    ...args: unknown[]
  ): void {
    if (!this.mainWindow || this.mainWindow.isDestroyed()) {
      return;
    }

    this.mainWindow.webContents.send("debug:protocol-log", {
      level,
      timestamp: new Date().toISOString(),
      message: args.map((arg) => this.serializeArg(arg)).join(" "),
    });
  }

  private log(...args: unknown[]): void {
    console.log(...args);
    this.emitRendererLog("log", ...args);
  }

  private warn(...args: unknown[]): void {
    console.warn(...args);
    this.emitRendererLog("warn", ...args);
  }

  private error(...args: unknown[]): void {
    console.error(...args);
    this.emitRendererLog("error", ...args);
  }

  setMainWindow(window: BrowserWindow) {
    this.mainWindow = window;
  }

  register(): void {
    this.log("🔗 Registering protocol handler: teacherrecorder://");

    // Force register protocol even in dev mode
    const isDev = process.defaultApp || !app.isPackaged;

    if (isDev) {
      this.log("⚙️ Dev mode detected - using special registration");
      // In dev, use electron executable path
      const electronPath = process.execPath;
      const args = [process.argv[1] || "."];

      app.setAsDefaultProtocolClient("teacherrecorder", electronPath, args);
      this.log("📍 Electron path:", electronPath);
      this.log("📍 Args:", args);
    } else {
      this.log("📦 Production mode - standard registration");
      app.setAsDefaultProtocolClient("teacherrecorder");
    }

    this.log("✅ Protocol registered successfully");

    // IMPORTANT: Register handler BEFORE app is ready
    app.on("open-url", (event, url) => {
      this.log("📨 Deep link received (macOS):", url);
      event.preventDefault();
      this.handleDeepLink(url);
    });

    // Handle protocol on Windows/Linux
    const gotTheLock = app.requestSingleInstanceLock();
    if (!gotTheLock) {
      this.warn("⚠️ Another instance is already running");
      app.quit();
    } else {
      app.on("second-instance", (event, commandLine) => {
        this.log("📨 Deep link received (Windows/Linux):", commandLine);
        const url = commandLine.find((arg) =>
          arg.startsWith("teacherrecorder://"),
        );
        if (url) {
          this.handleDeepLink(url);
        }
      });
    }
  }

  async initiateLogin(): Promise<string> {
    // Call backend to create auth session with deviceId
    this.log(
      `Initiating login - requesting auth session from backend... ${this.baseUrl}/desktop-auth/start with deviceId: ${this.deviceId}`,
    );
    const response = await axios.post(`${this.baseUrl}/desktop-auth/start`, {
      deviceId: this.deviceId,
    });

    const { authorizationUrl, state, codeVerifier } = response.data;

    // Store state and codeVerifier for later validation
    this.state = state;
    this.codeVerifier = codeVerifier;

    // Open browser for authentication
    this.log("🌐 Opening browser for authentication...", authorizationUrl);
    await shell.openExternal(authorizationUrl);

    return authorizationUrl;
  }

  private handleDeepLink(url: string): void {
    this.log("🔍 Handling deep link:", url);
    const parsedUrl = new URL(url);
    try {
      // Parse URL: teacherrecorder://auth/callback?code=xxx&state=yyy
      const urlObj = new URL(url);

      // Extract pathname - custom protocol URLs have hostname as path
      const pathname = urlObj.pathname || urlObj.hostname || "";
      const searchParams = urlObj.searchParams;

      this.log("📍 Pathname:", pathname);
      this.log("📍 Search params:", searchParams.toString());

      if (pathname === "/callback" || pathname === "/auth/callback") {
        const code = searchParams.get("code");
        const state = searchParams.get("state");

        this.log("🔑 Code:", code ? "exists" : "missing");
        this.log("🔑 State:", state ? "exists" : "missing");

        if (code && state) {
          this.log("✅ Both code and state present, exchanging...");
          this.exchangeAuthCode(code, state, this.desktopRedirectUri);
        } else {
          this.error("❌ Missing code or state in callback URL");
        }
      } else {
        this.log("ℹ️ Deep link path:", pathname || "(empty)");
      }
    } catch (error) {
      this.error("❌ Failed to parse deep link URL:", error);
    }
  }

  private async exchangeAuthCode(
    code: string,
    state: string,
    redirectUri: string,
  ): Promise<void> {
    this.log("🔄 Starting code exchange...");

    try {
      // Validate state matches
      if (state !== this.state) {
        this.error("❌ State mismatch!");
        this.error("  Expected:", this.state);
        this.error("  Received:", state);
        throw new Error("State mismatch - possible CSRF attack");
      }
      this.log("✅ State validated");

      if (!this.codeVerifier) {
        this.error("❌ No code verifier available");
        throw new Error("No code verifier available");
      }
      this.log("✅ Code verifier exists");

      this.log("📡 Sending exchange request to backend...");
      const response = await axios.post(
        `${this.baseUrl}/desktop-auth/exchange`,
        {
          code,
          state,
          codeVerifier: this.codeVerifier,
          deviceId: this.deviceId,
          // redirectUri, // Optional: include if backend needs it for validation
        },
      );

      console.log("📥 Exchange response:", response.data);
      this.log("✅ Exchange successful!");
      const { accessToken, refreshToken, expiresAt, teacherInfo } =
        response.data;
      this.log("👤 Teacher:", teacherInfo?.name);

      // Store tokens in main process
      this.accessToken = accessToken;
      this.refreshToken = refreshToken;

      // Clear temporary values
      this.state = null;
      this.codeVerifier = null;

      // Notify renderer process
      this.log("📢 Sending auth:success event to renderer...");
      if (this.mainWindow) {
        this.mainWindow.webContents.send("auth:success", {
          accessToken,
          refreshToken,
          expiresAt,
          teacherInfo,
        });
        this.log("✅ Event sent to renderer");
      } else {
        this.error("❌ No mainWindow reference!");
      }

      this.log("🎉 Authentication successful:", teacherInfo?.name);
    } catch (error) {
      this.error("❌ Auth exchange failed:", error);

      // Notify renderer of failure
      if (this.mainWindow) {
        this.mainWindow.webContents.send("auth:error", {
          error:
            error instanceof Error ? error.message : "Authentication failed",
        });
      }

      throw error;
    }
  }

  setAuthCallback(callback: (code: string) => void): void {
    this.authCallback = callback;
  }

  /**
   * Get the current access token
   */
  getAccessToken(): string | null {
    return this.accessToken;
  }

  /**
   * Refresh the access token using the refresh token
   */
  async refreshAccessToken(): Promise<string> {
    if (!this.refreshToken) {
      throw new Error("No refresh token available");
    }

    try {
      const response = await axios.post(
        `${this.baseUrl}/desktop-auth/refresh`,
        {
          refreshToken: this.refreshToken,
          deviceId: this.deviceId,
        },
      );

      this.accessToken = response.data.accessToken;

      if (!this.accessToken) {
        throw new Error("No access token in refresh response");
      }

      return this.accessToken;
    } catch (error) {
      this.error("Token refresh failed:", error);
      throw error;
    }
  }

  /**
   * Get or create a unique device ID
   */
  private getOrCreateDeviceId(): string {
    // Simple device ID based on hostname + random
    const os = require("os");
    const hostname = os.hostname();
    const random = Math.random().toString(36).substring(2, 10);
    return `${hostname}-${random}`;
  }
}
