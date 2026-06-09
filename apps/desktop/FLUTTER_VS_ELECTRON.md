# Flutter vs Electron Implementation Notes

## Tại sao chuyển sang Electron?

### Vấn đề với Flutter

1. **FFmpeg integration bị deprecated** - `ffmpeg_kit_flutter` không còn được maintain
2. **Screen recording phức tạp** - Cần native platform channels
3. **Permission handling khó khăn** - Đặc biệt trên macOS
4. **Ecosystem nhỏ hơn** - Ít packages cho desktop recording

### Lợi ích của Electron

1. ✅ **FFmpeg dễ integrate** - Chỉ cần spawn process
2. ✅ **Screen capture native API** - `desktopCapturer` built-in
3. ✅ **Deep linking đơn giản** - Protocol handler có sẵn
4. ✅ **Debugging tốt hơn** - Chrome DevTools
5. ✅ **Shared codebase** - TypeScript cho cả frontend và backend
6. ✅ **Mature ecosystem** - Nhiều packages cho desktop apps

## Kiến trúc Electron App

### 3 Process Types

```
┌─────────────────────────────────────────┐
│         Main Process (Node.js)          │
│  - index.ts                             │
│  - FFmpeg service                       │
│  - Upload service                       │
│  - Window management                    │
│  - System APIs                          │
└──────────────┬──────────────────────────┘
               │ IPC (Inter-Process Communication)
               │
┌──────────────┴──────────────────────────┐
│      Preload Script (Bridge)            │
│  - Expose safe APIs to renderer         │
│  - contextBridge.exposeInMainWorld()    │
└──────────────┬──────────────────────────┘
               │
┌──────────────┴──────────────────────────┐
│   Renderer Process (Chromium/React)     │
│  - UI Components                        │
│  - React Router                         │
│  - Zustand state                        │
│  - No direct Node.js access             │
└─────────────────────────────────────────┘
```

### Security Model

Electron sử dụng **Context Isolation** để bảo mật:

```typescript
// ❌ KHÔNG làm thế này (unsafe)
// renderer có thể access toàn bộ Node.js APIs

// ✅ LÀM thế này (safe)
// Preload script expose chỉ những APIs cần thiết
contextBridge.exposeInMainWorld('electronAPI', {
  recording: {
    start: (config) => ipcRenderer.invoke('recording:start', config)
  }
})
```

## So sánh Code

### Flutter (Previous)

```dart
// Phải dùng platform channels
final platform = MethodChannel('com.example/recorder');
await platform.invokeMethod('startRecording', {
  'outputPath': path,
});

// FFmpeg wrapper bị deprecated
await FFmpegKit.execute('-i input.mp4 output.mp4');
```

### Electron (Current)

```typescript
// Main process - spawn FFmpeg trực tiếp
import ffmpeg from 'fluent-ffmpeg';

ffmpeg()
  .input('desktop')
  .inputFormat('avfoundation')
  .output(outputPath)
  .run();

// Renderer - gọi qua IPC
const result = await window.electronAPI.recording.start(config);
```

## Trade-offs

| Aspect | Flutter | Electron |
|--------|---------|----------|
| Bundle size | 20-30MB ✅ | 50-100MB ❌ |
| RAM usage | ~100MB ✅ | ~200-300MB ❌ |
| Startup time | ~1-2s ✅ | ~2-4s ⚠️ |
| FFmpeg | ❌ Deprecated | ✅ Native support |
| Screen recording | ⚠️ Complex | ✅ Built-in API |
| Development speed | ⚠️ Dart learning curve | ✅ JS/TS familiar |
| Debugging | ⚠️ Dart DevTools | ✅ Chrome DevTools |
| Cross-platform | ✅ Mobile + Desktop | ⚠️ Desktop only |
| Auto-update | ✅ Good | ✅ Excellent |

## Kết luận

Với requirement của project (screen recording + FFmpeg), **Electron là lựa chọn đúng hơn** vì:

1. FFmpeg integration stable và dễ maintain
2. Built-in screen capture APIs
3. Ecosystem mature cho desktop apps
4. Shared TypeScript codebase với backend
5. Không cần mobile support

Trade-off về bundle size và RAM có thể chấp nhận được cho desktop teacher app.

## Migration Path (nếu cần)

Nếu sau này cần optimize performance:

1. **Bundle size**: Dùng `electron-builder` compression
2. **RAM**: Tối ưu Chromium flags
3. **Startup**: Lazy load modules
4. **Alternative**: Tauri (Rust-based, nhẹ hơn) nhưng ecosystem nhỏ hơn
