import { useState, useEffect } from "react";
import { useAppStore } from "../store/useAppStore";

export function MiniToolbar() {
  const {
    currentRecording,
    addRecording,
    setCurrentRecording,
    setRecordingState,
  } = useAppStore();
  const [time, setTime] = useState(0);
  const [isStopping, setIsStopping] = useState(false);

  useEffect(() => {
    console.log("MiniToolbar mounted");

    // Listen to recording state changes from main process
    if (window.electronAPI?.recording?.onStateChange) {
      console.log("Setting up state change listener");
      const unsubscribe = window.electronAPI.recording.onStateChange(
        (state) => {
          console.log("State changed:", state);
          setRecordingState(state.isRecording, state.isPaused);
        },
      );

      return unsubscribe;
    } else {
      console.error("electronAPI.recording.onStateChange not available");
    }
  }, [setRecordingState]);

  useEffect(() => {
    const interval = setInterval(() => {
      setTime((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const formatTime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hrs.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const handleStop = async () => {
    // if (isStopping) {
    //   return;
    // }

    console.log("Stop button clicked");
    if (!window.electronAPI?.recording?.stop) {
      alert("Lỗi: Electron API chưa sẵn sàng");
      console.error("electronAPI.recording.stop not available");
      return;
    }

    setIsStopping(true);
    try {
      const result = await window.electronAPI.recording.stop();
      console.log("Stop result:", result);
      if (result.success) {
        console.log("Recording stopped:", result);
        if (currentRecording && result.filePath) {
          addRecording({
            ...currentRecording,
            filePath: result.filePath,
            fileSize: result.fileSize || 0,
            duration: result.duration || 0,
            endedAt: new Date().toISOString(),
          });
          setCurrentRecording(null);
        }
        setRecordingState(false, false);
      } else {
        console.error("Failed to stop:", result.error);
        alert(`Không thể dừng: ${result.error}`);
      }
    } catch (error) {
      console.error("Error calling stop:", error);
      alert(`Lỗi khi dừng: ${error}`);
    } finally {
      setIsStopping(false);
    }
  };

  return (
    <div className="mini-toolbar-shell flex h-screen w-full items-start justify-center bg-transparent p-5">
      <div className="mini-toolbar-drag w-full max-w-[420px] rounded-[22px] bg-gray-900 px-4 pb-4 pt-3 text-white shadow-2xl">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
          <span className="text-sm font-medium">REC</span>
        </div>
        <div className="text-2xl font-mono font-bold">{formatTime(time)}</div>
      </div>

      <p className="mb-3 text-xs text-gray-300">
        Chế độ ổn định đang bật. Tạm thời chỉ hỗ trợ ghi và dừng để đảm bảo file
        video được lưu thành công.
      </p>

      <div className="mini-toolbar-no-drag flex gap-2">
        <button
          onClick={handleStop}
          disabled={isStopping}
          className="relative z-10 w-full cursor-pointer bg-red-600 hover:bg-red-700 disabled:opacity-60 disabled:cursor-not-allowed px-4 py-2 rounded-lg font-medium transition"
        >
          {isStopping ? "Đang dừng..." : "Dừng"}
        </button>
      </div>
      </div>
    </div>
  );
}
