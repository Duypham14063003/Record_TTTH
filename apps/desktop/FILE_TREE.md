# 📁 Project File Tree

```
apps/desktop/
│
├── 📄 Configuration Files
│   ├── package.json              # Dependencies & scripts
│   ├── tsconfig.json             # TypeScript config (renderer)
│   ├── tsconfig.main.json        # TypeScript config (main process)
│   ├── tsconfig.preload.json     # TypeScript config (preload)
│   ├── vite.config.ts            # Vite build config
│   ├── tailwind.config.js        # Tailwind CSS config
│   ├── postcss.config.js         # PostCSS config
│   ├── .env.example              # Environment template
│   ├── .gitignore                # Git ignore rules
│   └── setup.sh                  # Setup script
│
├── 📚 Documentation
│   ├── README.md                 # Technical overview
│   ├── PROJECT_SUMMARY.md        # Project status & summary
│   ├── QUICKSTART.md             # Installation guide
│   ├── TODO.md                   # Features roadmap
│   └── FLUTTER_VS_ELECTRON.md    # Architecture comparison
│
├── 🔧 src/main/ (Electron Main Process - Node.js)
│   ├── index.ts                  # ⭐ Entry point, IPC handlers
│   └── services/
│       ├── ffmpeg-service.ts     # Screen recording with FFmpeg
│       ├── upload-service.ts     # Bunny.net upload logic
│       ├── protocol-handler.ts   # OAuth deep link handler
│       └── window-manager.ts     # Multi-window management
│
├── 🔐 src/preload/ (Security Bridge)
│   └── index.ts                  # ⭐ IPC bridge (contextBridge)
│
├── 🎨 src/renderer/ (React Frontend)
│   ├── index.html                # HTML entry
│   └── src/
│       ├── main.tsx              # React entry point
│       ├── App.tsx               # Router setup
│       ├── index.css             # Global styles + Tailwind
│       │
│       ├── screens/              # Page components
│       │   ├── LoginScreen.tsx          # OAuth login
│       │   ├── RecorderHomeScreen.tsx   # Main recording UI
│       │   └── MiniToolbar.tsx          # Floating toolbar
│       │
│       └── store/
│           └── useAppStore.ts    # Zustand global state
│
└── 🔤 src/shared/
    └── types.ts                  # Shared TypeScript types

```

## 📊 File Statistics

- **Total TypeScript files**: 13
- **React components**: 4 (LoginScreen, RecorderHomeScreen, MiniToolbar, App)
- **Services**: 4 (FFmpeg, Upload, Protocol, Window)
- **Config files**: 7
- **Documentation**: 5

## 🎯 Key Files to Understand

### Main Process (Backend)
1. **src/main/index.ts** - App entry, IPC handlers
2. **src/main/services/ffmpeg-service.ts** - Core recording logic
3. **src/main/services/upload-service.ts** - Bunny.net integration

### Security Layer
4. **src/preload/index.ts** - Safe API exposure to renderer

### Frontend (UI)
5. **src/renderer/src/App.tsx** - Routing
6. **src/renderer/src/screens/RecorderHomeScreen.tsx** - Main UI
7. **src/renderer/src/store/useAppStore.ts** - State management

### Types
8. **src/shared/types.ts** - Shared interfaces

## 🔄 Data Flow

```
User clicks "Start Recording"
         ↓
RecorderHomeScreen.tsx
         ↓ (window.electronAPI.recording.start)
Preload Bridge (src/preload/index.ts)
         ↓ (ipcRenderer.invoke)
Main Process Handler (src/main/index.ts)
         ↓
FFmpegService.startRecording()
         ↓
FFmpeg process spawned → Recording starts
```

## 🛠️ Build Process

```
Development:
  Vite (renderer) → http://localhost:3000
  TypeScript (main) → dist/main/
  Electron loads renderer from Vite dev server

Production:
  Vite build → dist/renderer/
  TypeScript compile → dist/main/ + dist/preload/
  electron-builder → dist-app/ (DMG/EXE)
```

## 📝 Lines of Code (Estimated)

| Component | Files | LOC |
|-----------|-------|-----|
| Main Process | 5 | ~600 |
| Preload | 1 | ~80 |
| Renderer | 8 | ~700 |
| Config | 7 | ~200 |
| **Total** | **21** | **~1,580** |

## 🚦 Complexity Rating

- **Simple**: Configuration files, types
- **Medium**: React components, state management
- **Complex**: FFmpeg service, upload service, IPC communication
