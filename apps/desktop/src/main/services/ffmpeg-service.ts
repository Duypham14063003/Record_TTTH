import ffmpeg from 'fluent-ffmpeg';
import ffmpegPath from '@ffmpeg-installer/ffmpeg';
import { RecordingConfig, RecordingState } from '../../shared/types';
import * as path from 'path';
import * as fs from 'fs';
import { spawn, ChildProcess } from 'child_process';

ffmpeg.setFfmpegPath(ffmpegPath.path);

export class FFmpegService {
  private command: ffmpeg.FfmpegCommand | null = null;
  private ffmpegProcess: ChildProcess | null = null;
  private stopRequested = false;
  private stopPromise: Promise<{ filePath: string; duration: number; fileSize: number }> | null = null;
  private recordingState: RecordingState = {
    isRecording: false,
    isPaused: false,
    duration: 0,
  };
  private startTime: number = 0;
  private pauseTime: number = 0;
  private stateChangeCallback: ((state: RecordingState) => void) | null = null;
  private useDirectSpawn = true; // Use direct child_process.spawn instead of fluent-ffmpeg
  private lastRecordingConfig: RecordingConfig | null = null;

  onStateChange(callback: (state: RecordingState) => void): void {
    this.stateChangeCallback = callback;
  }

  private notifyStateChange(): void {
    if (this.stateChangeCallback) {
      this.stateChangeCallback({ ...this.recordingState });
    }
  }

  private isExpectedStopError(error: Error): boolean {
    const message = error.message || '';
    return (
      message.includes('ffmpeg exited with code 255') ||
      message.includes('ffmpeg exited with code 123') ||
      message.includes('Received > 3 system signals')
    );
  }

  private async waitForOutputFile(filePath: string, timeoutMs = 5000): Promise<fs.Stats | null> {
    const startedAt = Date.now();

    while (Date.now() - startedAt < timeoutMs) {
      if (fs.existsSync(filePath)) {
        const stats = fs.statSync(filePath);
        if (stats.size > 0) {
          return stats;
        }
      }

      await new Promise((resolve) => setTimeout(resolve, 100));
    }

    if (!fs.existsSync(filePath)) {
      return null;
    }

    return fs.statSync(filePath);
  }

  async startRecording(config: RecordingConfig): Promise<void> {
    if (this.recordingState.isRecording) {
      throw new Error('Recording already in progress');
    }

    // Save config for later use
    this.lastRecordingConfig = config;

    // Ensure output directory exists
    const outputDir = path.dirname(config.outputPath);
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    return new Promise((resolve, reject) => {
      this.startTime = Date.now();

      // Platform-specific screen capture
      const platform = process.platform;
      let args: string[] = [];

      if (platform === 'darwin') {
        // macOS - use AVFoundation
        args = [
          '-f', 'avfoundation',
          '-capture_cursor', '1',
          '-capture_mouse_clicks', '1',
          '-framerate', '30',
          '-i', '2:0', // screen:audio
          '-vcodec', 'libx264',
          '-preset', 'ultrafast',
          '-r', '30', // Force output frame rate to 30 fps
          '-vsync', 'cfr', // Constant frame rate mode
          '-b:v', '2500k',
          '-vf', 'scale=1920:1080:flags=fast_bilinear', // Use video filter for scaling
          '-acodec', 'aac',
          '-b:a', '128k',
          '-pix_fmt', 'yuv420p', // Output pixel format (conversion happens in filter)
          '-y',
          config.outputPath
        ];
      } else if (platform === 'win32') {
        // Windows
        args = [
          '-f', 'gdigrab',
          '-framerate', '30',
          '-i', 'desktop',
          '-vcodec', 'libx264',
          '-preset', 'ultrafast',
          '-b:v', '2500k',
          '-s', '1920x1080',
          '-acodec', 'aac',
          '-b:a', '128k',
          '-pix_fmt', 'yuv420p',
          '-y',
          config.outputPath
        ];
      } else {
        // Linux
        args = [
          '-f', 'x11grab',
          '-framerate', '30',
          '-i', ':0.0',
          '-vcodec', 'libx264',
          '-preset', 'ultrafast',
          '-b:v', '2500k',
          '-s', '1920x1080',
          '-acodec', 'aac',
          '-b:a', '128k',
          '-pix_fmt', 'yuv420p',
          '-y',
          config.outputPath
        ];
      }

      console.log('Spawning FFmpeg:', ffmpegPath.path, args.join(' '));

      this.ffmpegProcess = spawn(ffmpegPath.path, args, {
        stdio: ['pipe', 'pipe', 'pipe'] // stdin, stdout, stderr all piped
      });

      let started = false;

      this.ffmpegProcess.stdout?.on('data', (data) => {
        console.log('FFmpeg stdout:', data.toString());
      });

      this.ffmpegProcess.stderr?.on('data', (data) => {
        const line = data.toString();
        console.log('FFmpeg stderr:', line);

        // FFmpeg outputs to stderr, check if recording has started
        // Look for either "frame=" or "Press [q] to stop" which appears when ready
        if (!started && (line.includes('frame=') || line.includes('Press [q]') || line.includes('Output #'))) {
          started = true;
          clearTimeout(startTimeout);
          console.log('Recording started');
          this.recordingState.isRecording = true;
          this.recordingState.filePath = config.outputPath;
          this.notifyStateChange();
          resolve();
        }
      });

      this.ffmpegProcess.on('error', (err) => {
        console.error('FFmpeg process error:', err);
        clearTimeout(startTimeout);
        this.recordingState.isRecording = false;
        this.recordingState.isPaused = false;
        this.stopRequested = false;
        this.notifyStateChange();
        if (!started) {
          reject(err);
        }
      });

      this.ffmpegProcess.on('exit', (code, signal) => {
        console.log(`FFmpeg exited with code ${code}, signal ${signal}`);
        clearTimeout(startTimeout);
        this.recordingState.isRecording = false;
        this.recordingState.isPaused = false;
        this.stopRequested = false;
        this.notifyStateChange();
      });

      console.log('FFmpeg process spawned, PID:', this.ffmpegProcess.pid);

      // Timeout if not started in 30 seconds (increased for AVFoundation init)
      const startTimeout = setTimeout(() => {
        if (!started) {
          console.error('FFmpeg failed to start within 30 seconds');
          this.ffmpegProcess?.kill('SIGKILL');
          reject(new Error('FFmpeg failed to start within 30 seconds'));
        }
      }, 30000);
    });
  }

  async stopRecording(): Promise<{ filePath: string; duration: number; fileSize: number }> {
    if (this.stopPromise) {
      return this.stopPromise;
    }

    if (!this.ffmpegProcess || !this.recordingState.isRecording) {
      throw new Error('No recording in progress');
    }

    this.stopPromise = new Promise((resolve, reject) => {
      const filePath = this.recordingState.filePath!;
      const process = this.ffmpegProcess!;
      this.stopRequested = true;

      let settled = false;

      const resetRecordingState = () => {
        this.command = null;
        this.ffmpegProcess = null;
        this.stopRequested = false;
        this.stopPromise = null;
        this.recordingState = {
          isRecording: false,
          isPaused: false,
          duration: 0,
        };
        this.notifyStateChange();
      };

      const finalizeStop = async () => {
        if (settled) {
          return;
        }
        settled = true;

        console.log('Finalizing stop, waiting for output file...');
        const stats = await this.waitForOutputFile(filePath, 10000);

        resetRecordingState();

        if (!stats) {
          reject(new Error(`Recording file was not created: ${filePath}`));
          return;
        }

        const duration = Math.floor((Date.now() - this.startTime) / 1000);

        resolve({
          filePath,
          duration,
          fileSize: stats.size,
        });
      };

      const handleExit = (code: number | null, signal: string | null) => {
        console.log(`FFmpeg exited during stop: code=${code}, signal=${signal}`);
        if (signal === 'SIGINT' || signal === 'SIGTERM' || code === 0 || code === 255) {
          // Expected exit
          void finalizeStop();
        } else {
          settled = true;
          resetRecordingState();
          reject(new Error(`FFmpeg exited unexpectedly: code=${code}, signal=${signal}`));
        }
      };

      process.once('exit', handleExit);

      this.recordingState.isPaused = false;

      const requestStop = () => {
        if (settled) {
          return;
        }

        console.log('Sending SIGINT to FFmpeg to stop gracefully...');
        console.log('Process details:', {
          pid: process.pid,
          killed: process.killed
        });

        // Skip 'q' stdin approach - go directly to SIGINT for reliability
        if (process.pid && !process.killed) {
          try {
            process.kill('SIGINT');
            console.log('Sent SIGINT signal');
          } catch (e) {
            console.error('Error sending SIGINT:', e);
          }
        }
      };

      const sendSigTerm = () => {
        if (settled || !process.pid) {
          return;
        }

        console.log('FFmpeg did not stop after 5s, sending SIGTERM');
        try {
          process.kill('SIGTERM');
        } catch (error) {
          console.warn('Could not SIGTERM ffmpeg:', error);
        }
      };

      const forceKill = () => {
        if (settled || !process.pid) {
          return;
        }

        console.warn('FFmpeg did not stop gracefully, forcing SIGKILL');
        settled = true;

        try {
          process.kill('SIGKILL');
        } catch (error) {
          console.error('Could not SIGKILL ffmpeg:', error);
        }

        resetRecordingState();
        reject(new Error('FFmpeg failed to stop after 10 seconds, forced termination'));
      };

      requestStop();
      setTimeout(sendSigTerm, 5000);
      setTimeout(forceKill, 10000);
    });

    return this.stopPromise;
  }

  async pauseRecording(): Promise<void> {
    throw new Error('Pause recording is temporarily disabled for stability');
  }

  async resumeRecording(): Promise<void> {
    throw new Error('Resume recording is temporarily disabled for stability');
  }

  getState(): RecordingState {
    return { ...this.recordingState };
  }

  private parseTimemark(timemark: string): number {
    // Parse timemark like "00:01:23.45" to seconds
    const parts = timemark.split(':');
    if (parts.length === 3) {
      const hours = parseInt(parts[0]);
      const minutes = parseInt(parts[1]);
      const seconds = parseFloat(parts[2]);
      return hours * 3600 + minutes * 60 + seconds;
    }
    return 0;
  }

  /**
   * Get the last recording configuration
   */
  getLastRecordingConfig(): RecordingConfig | null {
    return this.lastRecordingConfig;
  }

  /**
   * Get the start time in ISO format
   */
  getStartTimeISO(): string {
    return new Date(this.startTime).toISOString();
  }
}
