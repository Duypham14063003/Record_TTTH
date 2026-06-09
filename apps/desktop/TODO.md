# TODO List - Teacher Desktop Recorder

## Phase 1: Core Setup ✅

- [x] Project structure
- [x] Package configuration
- [x] TypeScript configs
- [x] Main process setup
- [x] Preload bridge
- [x] Basic React UI

## Phase 2: Must Complete Before Testing

### Main Process

- [ ] Fix `protocol-handler.ts` - Add missing `path` import
- [ ] Fix dev/prod environment detection in `index.ts`
- [ ] Add proper error handling for FFmpeg not found
- [ ] Test FFmpeg on macOS (avfoundation)
- [ ] Test FFmpeg on Windows (gdigrab)
- [ ] Add secure token storage with `keytar` or `electron-store`
- [ ] Implement proper IPC error handling

### Renderer Process

- [ ] Add API service layer for backend calls
- [ ] Implement actual class/lecture data fetching from backend
- [ ] Handle auth callback from deep link properly
- [ ] Add loading states for all async operations
- [ ] Implement upload progress display
- [ ] Add retry upload UI
- [ ] Create settings screen
- [ ] Add recording history with filter/search

### Shared

- [ ] Add proper TypeScript strict mode fixes
- [ ] Create reusable UI components (Button, Select, Badge, etc.)
- [ ] Add error boundary component

## Phase 3: Integration

- [ ] Connect to real backend API
- [ ] Test OAuth flow end-to-end
- [ ] Test Bunny.net upload
- [ ] Implement file cleanup policy (7 days)
- [ ] Add upload retry queue with persistence
- [ ] Test mini toolbar window on different platforms

## Phase 4: Polish

- [ ] Add app icons (icns, ico)
- [ ] Add loading spinner component
- [ ] Improve error messages
- [ ] Add keyboard shortcuts
- [ ] Add system tray support
- [ ] Add auto-updater
- [ ] Optimize bundle size
- [ ] Add logging with file output

## Phase 5: Testing & Distribution

- [ ] Unit tests for services
- [ ] Integration tests for IPC
- [ ] E2E tests for recording flow
- [ ] Test on macOS
- [ ] Test on Windows
- [ ] Code signing setup
- [ ] DMG/NSIS installer config
- [ ] Create user documentation

## Known Issues to Fix

1. `protocol-handler.ts` line 2: Missing `path` import from 'path'
2. Dev mode detection needs improvement
3. Pause/Resume recording not properly implemented (FFmpeg limitation)
4. Mini toolbar routing may not work correctly
5. No token refresh logic implemented
6. No offline handling
7. No upload queue persistence

## Nice to Have

- [ ] Dark mode support
- [ ] Multiple screen selection
- [ ] Audio device selection
- [ ] Video quality presets
- [ ] Recording preview/playback
- [ ] Trim video before upload
- [ ] Auto-start on system boot
- [ ] Notification when upload completes
