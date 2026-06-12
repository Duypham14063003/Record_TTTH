import { create } from 'zustand';
import { RecordingMetadata, ClassInfo, LectureInfo, AuthTokens, UserInfo } from '@shared/types';

interface AppState {
  // Auth
  isAuthenticated: boolean;
  accessToken: string | null;
  userInfo: UserInfo | null;
  setAuth: (tokens: AuthTokens, userInfo: UserInfo) => void;
  clearAuth: () => void;

  // Classes & Lectures
  classes: ClassInfo[];
  lectures: LectureInfo[];
  selectedClass: ClassInfo | null;
  selectedLecture: LectureInfo | null;
  setClasses: (classes: ClassInfo[]) => void;
  setLectures: (lectures: LectureInfo[]) => void;
  selectClass: (classInfo: ClassInfo | null) => void;
  selectLecture: (lecture: LectureInfo | null) => void;

  // Recording
  isRecording: boolean;
  isPaused: boolean;
  recordingDuration: number;
  currentRecording: RecordingMetadata | null;
  recordings: RecordingMetadata[];
  setRecordingState: (isRecording: boolean, isPaused?: boolean) => void;
  setRecordingDuration: (duration: number) => void;
  setCurrentRecording: (recording: RecordingMetadata | null) => void;
  addRecording: (recording: RecordingMetadata) => void;
  setRecordings: (recordings: RecordingMetadata[]) => void;
  updateRecording: (id: string, updates: Partial<RecordingMetadata>) => void;

  // Upload
  uploadProgress: { [fileId: string]: number };
  setUploadProgress: (fileId: string, progress: number) => void;

  // Settings
  outputDirectory: string;
  setOutputDirectory: (directory: string) => void;
}

export const useAppStore = create<AppState>((set) => ({
  // Auth
  isAuthenticated: false,
  accessToken: null,
  userInfo: null,
  setAuth: (tokens, userInfo) =>
    set({
      isAuthenticated: true,
      accessToken: tokens.accessToken,
      userInfo,
      classes: [],
      lectures: [],
      selectedClass: null,
      selectedLecture: null,
    }),
  clearAuth: () =>
    set({
      isAuthenticated: false,
      accessToken: null,
      userInfo: null,
      classes: [],
      lectures: [],
      selectedClass: null,
      selectedLecture: null,
    }),

  // Classes & Lectures
  classes: [],
  lectures: [],
  selectedClass: null,
  selectedLecture: null,
  setClasses: (classes) => set({ classes }),
  setLectures: (lectures) => set({ lectures }),
  selectClass: (classInfo) =>
    set({
      selectedClass: classInfo,
      selectedLecture: null,
      lectures: [],
    }),
  selectLecture: (lecture) => set({ selectedLecture: lecture }),

  // Recording
  isRecording: false,
  isPaused: false,
  recordingDuration: 0,
  currentRecording: null,
  recordings: [],
  setRecordingState: (isRecording, isPaused = false) =>
    set({ isRecording, isPaused }),
  setRecordingDuration: (duration) => set({ recordingDuration: duration }),
  setCurrentRecording: (recording) => set({ currentRecording: recording }),
  addRecording: (recording) =>
    set((state) => ({ recordings: [recording, ...state.recordings] })),
  setRecordings: (recordings) => set({ recordings }),
  updateRecording: (id, updates) =>
    set((state) => ({
      recordings: state.recordings.map((r) =>
        r.id === id ? { ...r, ...updates } : r
      ),
    })),

  // Upload
  uploadProgress: {},
  setUploadProgress: (fileId, progress) =>
    set((state) => ({
      uploadProgress: { ...state.uploadProgress, [fileId]: progress },
    })),

  // Settings
  outputDirectory: '',
  setOutputDirectory: (directory) => set({ outputDirectory: directory }),
}));
