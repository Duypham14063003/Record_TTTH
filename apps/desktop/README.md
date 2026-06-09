# Teacher Desktop Recorder - Electron

Desktop application for teachers to record lessons with screen capture and audio.

## Tech Stack

- **Electron** - Desktop app framework
- **React 18** - UI framework
- **TypeScript** - Type safety
- **Vite** - Build tool
- **Tailwind CSS** - Styling
- **Zustand** - State management
- **FFmpeg** - Screen recording

## Project Structure

```
src/
├── main/              # Electron main process (Node.js)
│   ├── index.ts
│   └── services/
│       ├── ffmpeg-service.ts
│       ├── upload-service.ts
│       ├── protocol-handler.ts
│       └── window-manager.ts
├── preload/           # Preload scripts (IPC bridge)
│   └── index.ts
├── renderer/          # Frontend (React app)
│   └── src/
│       ├── screens/
│       ├── components/
│       ├── store/
│       └── services/
└── shared/            # Shared types
    └── types.ts
```

## Development

### Prerequisites

- Node.js 18+
- npm or pnpm

### Install Dependencies

```bash
npm install
```

### Environment Variables

Create a `.env` file:

```env
BACKEND_API_URL=http://localhost:3001
BUNNY_STORAGE_URL=https://storage.bunnycdn.com
BUNNY_API_KEY=your-bunny-api-key
```

### Run Development Mode

```bash
npm run dev
```

This will:
1. Start Vite dev server on port 3000
2. Start Electron with hot reload

### Build for Production

```bash
# Build all
npm run build

# Build app for macOS
npm run build:app:mac

# Build app for Windows
npm run build:app:win
```

## Features

- ✅ OAuth login via browser + deep link
- ✅ Select class and lecture
- ✅ Screen recording with FFmpeg
- ✅ Mini toolbar during recording
- ✅ Background upload to Bunny.net
- ✅ Recording history with sync status
- ⏳ Retry failed uploads
- ⏳ Auto cleanup old files

## Notes

- FFmpeg binary is auto-downloaded via `@ffmpeg-installer/ffmpeg`
- Deep link protocol: `teacherrecorder://`
- Platform support: macOS, Windows (Linux untested)

## Troubleshooting

### macOS Screen Recording Permission

macOS requires permission to record screen. The app will prompt on first run.

### Windows Screen Capture

Uses `gdigrab` for screen capture. Make sure no other recording software is running.

## License

MIT
