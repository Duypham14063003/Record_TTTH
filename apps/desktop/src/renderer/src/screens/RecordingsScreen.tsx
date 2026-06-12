import { ReactNode, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppStore } from "../store/useAppStore";
import {
  createUploadJob,
  uploadToBunny,
  completeUpload,
  deleteRecording,
  renameRecording,
} from "../services/upload-api";
import { SessionExpiredError } from "../services/catalog-api";

function BrandIcon() {
  return (
    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#d84a3a] via-[#bf3b2f] to-[#a22920] shadow-[0_14px_30px_rgba(171,62,44,0.24)]">
      <svg
        viewBox="0 0 24 24"
        className="h-7 w-7 text-white"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <rect
          x="3"
          y="7"
          width="11"
          height="10"
          rx="2"
          fill="currentColor"
          stroke="none"
        />
        <path d="M14 10.5 20 7v10l-6-3.5" fill="currentColor" stroke="none" />
      </svg>
    </div>
  );
}

function SidebarIcon({ children }: { children: ReactNode }) {
  return (
    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/70 text-current shadow-sm">
      {children}
    </span>
  );
}

function NavItem({
  active = false,
  label,
  icon,
  onClick,
}: {
  active?: boolean;
  label: string;
  icon: ReactNode;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left transition ${
        active
          ? "bg-gradient-to-r from-[#fff2e8] to-[#f9e7dc] text-[#bf3b2f] shadow-[0_10px_30px_rgba(171,88,62,0.12)]"
          : "text-[#6d5b50] hover:bg-white/70 hover:text-[#47372d]"
      }`}
    >
      <SidebarIcon>{icon}</SidebarIcon>
      <span className="text-base font-semibold">{label}</span>
    </button>
  );
}

function RecordingStatus({ syncStatus }: { syncStatus: string }) {
  const statusConfig = {
    queued: {
      bg: "bg-yellow-50",
      text: "text-yellow-700",
      label: "Chưa đồng bộ",
    },
    uploading: {
      bg: "bg-blue-50",
      text: "text-blue-700",
      label: "Đang tải lên",
    },
    uploaded: {
      bg: "bg-emerald-50",
      text: "text-emerald-700",
      label: "Đã tải lên",
    },
    failed: {
      bg: "bg-red-50",
      text: "text-red-700",
      label: "Đồng bộ thất bại",
    },
    expired_local_file: {
      bg: "bg-gray-50",
      text: "text-gray-700",
      label: "Chỉ trên server",
    },
  };

  const config =
    statusConfig[syncStatus as keyof typeof statusConfig] ||
    statusConfig.queued;

  return (
    <span
      className={`inline-flex w-fit items-center rounded-full px-4 py-2 text-sm font-semibold ${config.bg} ${config.text}`}
    >
      {config.label}
    </span>
  );
}

function getRecordingDisplayName(recording: {
  name?: string;
  className?: string;
  lectureName?: string;
}) {
  if (recording.name?.trim()) {
    return recording.name;
  }
  console.log("Recording:", recording);

  const className = recording.className?.trim() || "Chưa rõ lớp học";
  const lectureName = recording.lectureName?.trim() || "Chưa rõ bài giảng";
  return `${className} - ${lectureName}`;
}

export function RecordingsScreen() {
  const navigate = useNavigate();
  const {
    recordings,
    outputDirectory,
    setRecordings,
    userInfo,
    accessToken,
    clearAuth,
  } = useAppStore();
  const currentTeacherId =
    userInfo?.id || userInfo?.userId || userInfo?.email || "";
  const [uploadingIds, setUploadingIds] = useState<Set<string>>(new Set());
  const [deletingIds, setDeletingIds] = useState<Set<string>>(new Set());
  const [renamingIds, setRenamingIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!window.electronAPI?.recordings?.fetchAll) {
      return;
    }

    let isCancelled = false;

    const loadRecordings = async () => {
      const merged = await window.electronAPI.recordings.fetchAll(
        outputDirectory || undefined,
        currentTeacherId || undefined,
      );
      if (isCancelled) {
        return;
      }

      setRecordings(merged);
    };

    void loadRecordings();

    // Listen for sync events
    const unsubscribe = window.electronAPI.recordings.onSynced(
      ({ filePath, recordingId, syncStatus }) => {
        const currentRecordings = useAppStore.getState().recordings;
        setRecordings(
          currentRecordings.map((rec) =>
            rec.filePath === filePath
              ? {
                  ...rec,
                  backendRecordingId: recordingId,
                  syncStatus,
                }
              : rec,
          ),
        );
      },
    );

    return () => {
      isCancelled = true;
      unsubscribe();
    };
  }, [currentTeacherId, outputDirectory, setRecordings]);

  const handleOpenRecording = async (filePath: string) => {
    const result = await window.electronAPI.files.openRecording(filePath);
    if (!result.success) {
      alert(result.error || "Không thể mở video.");
    }
  };

  const handleUpload = async (recording: any) => {
    if (!accessToken || uploadingIds.has(recording.id)) return;

    setUploadingIds((prev) => new Set(prev).add(recording.id));

    try {
      const fileBuffer = await window.electronAPI.files.readFile(
        recording.filePath,
      );
      const file = new Blob([fileBuffer]);
      const fileName = recording.filePath.split("/").pop() || "recording.mp4";

      const job = await createUploadJob(
        accessToken,
        recording.backendRecordingId || recording.id,
        fileName,
        file.size,
      );

      await uploadToBunny(
        job.uploadUrl,
        import.meta.env.VITE_BUNNY_ACCESS_KEY || "",
        file,
      );

      const LIBRARY_ID = import.meta.env.VITE_BUNNY_LIBRARY_ID || "";
      await completeUpload(
        accessToken,
        job.id,
        job.videoId,
        `https://iframe.mediadelivery.net/embed/${LIBRARY_ID}/${job.videoId}`,
      );

      setRecordings(
        recordings.map((r) =>
          r.id === recording.id ? { ...r, syncStatus: "uploaded" } : r,
        ),
      );
      alert("Upload thành công!");
    } catch (error) {
      console.error("Upload failed:", error);
      alert(
        "Upload thất bại: " +
          (error instanceof Error ? error.message : "Unknown error"),
      );
    } finally {
      setUploadingIds((prev) => {
        const next = new Set(prev);
        next.delete(recording.id);
        return next;
      });
    }
  };

  const handleDelete = async (recording: any) => {
    if (!accessToken || deletingIds.has(recording.id)) return;

    const confirmed = window.confirm(
      "Bạn có chắc muốn xóa video này khỏi thiết bị không?",
    );
    if (!confirmed) return;

    setDeletingIds((prev) => new Set(prev).add(recording.id));

    try {
      console.log(
        "[delete-recording] Starting delete for recording:",
        recording.id,
      );

      // Call backend to delete metadata
      let backendDeleted = false;
      let localRelativePath: string | null = null;

      try {
        const result = await deleteRecording(
          accessToken,
          recording.backendRecordingId || recording.id,
        );
        console.log("[delete-recording] Backend delete success:", result);
        backendDeleted = true;
        localRelativePath = result.localRelativePath;
      } catch (error: any) {
        if (error.response?.status === 404) {
          console.log(
            "[delete-recording] Backend metadata not found (404), continuing with local delete",
          );
          backendDeleted = true; // Continue with local delete
        } else if (error.response?.status === 401) {
          console.error("[delete-recording] Session expired (401)");
          clearAuth();
          alert("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
          navigate("/");
          return;
        } else {
          throw error;
        }
      }

      // Delete local file
      if (backendDeleted) {
        try {
          const filePathToDelete = recording.filePath;
          console.log(
            "[delete-recording] Attempting to delete local file:",
            filePathToDelete,
          );

          const deleteResult =
            await window.electronAPI.files.deleteFile(filePathToDelete);

          if (deleteResult.success) {
            console.log(
              "[delete-recording] Local file deleted successfully:",
              filePathToDelete,
            );
          } else {
            console.error(
              "[delete-recording] Failed to delete local file:",
              deleteResult.error,
            );
            alert(
              `Đã xóa metadata trên server nhưng không thể xóa file local:\n${deleteResult.error}\nPath: ${filePathToDelete}`,
            );
          }
        } catch (error: any) {
          console.error("[delete-recording] Error deleting local file:", error);
          alert(
            `Đã xóa metadata trên server nhưng lỗi khi xóa file local:\n${error.message}`,
          );
        }
      }

      // Update UI - remove from list
      setRecordings(recordings.filter((r) => r.id !== recording.id));
      console.log("[delete-recording] Recording removed from UI");
    } catch (error: any) {
      console.error("[delete-recording] Delete failed:", error);
      alert(
        "Xóa thất bại: " +
          (error.response?.data?.message || error.message || "Unknown error"),
      );
    } finally {
      setDeletingIds((prev) => {
        const next = new Set(prev);
        next.delete(recording.id);
        return next;
      });
    }
  };

  const handleRename = async (recording: any) => {
    if (!accessToken || renamingIds.has(recording.id)) return;

    const currentName =
      recording.name || `${recording.className} - ${recording.lectureName}`;
    const nextName = window.prompt("Nhập tên video mới", currentName)?.trim();

    if (!nextName || nextName === currentName) {
      return;
    }

    setRenamingIds((prev) => new Set(prev).add(recording.id));

    try {
      const result = await renameRecording(
        accessToken,
        recording.backendRecordingId || recording.id,
        nextName,
      );

      setRecordings(
        useAppStore
          .getState()
          .recordings.map((item) =>
            item.id === recording.id
              ? { ...item, name: result.name || nextName }
              : item,
          ),
      );
    } catch (error: any) {
      if (
        error.response?.status === 401 ||
        error instanceof SessionExpiredError
      ) {
        clearAuth();
        alert("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
        navigate("/");
        return;
      }

      console.error("[rename-recording] Rename failed:", error);
      alert(
        "Đổi tên thất bại: " +
          (error.response?.data?.message || error.message || "Unknown error"),
      );
    } finally {
      setRenamingIds((prev) => {
        const next = new Set(prev);
        next.delete(recording.id);
        return next;
      });
    }
  };

  const userName = userInfo?.name || "Giáo viên";
  const initials = userName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part: string) => part[0]?.toUpperCase())
    .join("");

  return (
    <div className="teacher-shell flex h-screen min-h-screen text-[#3f3029]">
      <aside className=" hidden w-[272px] shrink-0 px-5 py-8  xl:flex xl:flex-col">
        <div className="flex items-center gap-4">
          <BrandIcon />
          <div>
            <p className="text-[15px] font-semibold leading-6 text-slate-950">
              Teacher Desktop
            </p>
            <p className="text-[15px] font-semibold leading-6 text-slate-950">
              Recorder
            </p>
          </div>
        </div>

        <nav className="mt-10 space-y-3">
          <NavItem
            label="Trang chủ"
            onClick={() => navigate("/home")}
            icon={
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
                <path d="M12 4.5 4 11v8a1 1 0 0 0 1 1h4.5v-5h5v5H19a1 1 0 0 0 1-1v-8l-8-6.5Z" />
              </svg>
            }
          />
          <NavItem
            active
            label="Video đã quay"
            onClick={() => navigate("/recordings")}
            icon={
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <rect x="3" y="5" width="13" height="14" rx="2" />
                <path d="m16 10 5-3v10l-5-3" />
              </svg>
            }
          />
          <NavItem
            label="Cài đặt"
            icon={
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M12 8.5A3.5 3.5 0 1 0 12 15.5A3.5 3.5 0 1 0 12 8.5z" />
                <path d="m19.4 15 1.1 1.9-2 3.4-2.2-.7a7.9 7.9 0 0 1-1.6.9l-.5 2.2H9.8l-.5-2.2a7.9 7.9 0 0 1-1.6-.9l-2.2.7-2-3.4L4.6 15a8.9 8.9 0 0 1 0-2l-1.1-1.9 2-3.4 2.2.7a7.9 7.9 0 0 1 1.6-.9l.5-2.2h4.4l.5 2.2a7.9 7.9 0 0 1 1.6.9l2.2-.7 2 3.4-1.1 1.9a8.9 8.9 0 0 1 0 2Z" />
              </svg>
            }
          />
          <NavItem
            label="Hướng dẫn"
            icon={
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M9.1 9a3 3 0 1 1 5.8 1c-.5 1.2-1.9 1.6-2.4 2.7" />
                <circle
                  cx="12"
                  cy="17"
                  r="1"
                  fill="currentColor"
                  stroke="none"
                />
              </svg>
            }
          />
          <NavItem
            label="Thông tin"
            icon={
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M12 10v6" />
                <circle
                  cx="12"
                  cy="7"
                  r="1"
                  fill="currentColor"
                  stroke="none"
                />
              </svg>
            }
          />
        </nav>

        <div className="theme-card mt-auto rounded-[24px] p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-[#fde6dc] to-[#f7d9cd] text-[#bf3b2f]">
              <span className="text-sm font-bold">{initials || "GV"}</span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-900">
                {userName}
              </p>
              <p className="text-sm text-slate-500">Giáo viên</p>
            </div>
          </div>
        </div>
      </aside>

      <main className="min-w-0 flex-1 overflow-auto">
        <div className="w-full px-4 py-4 lg:px-6 xl:px-8">
          <div className="p-5  lg:p-7 xl:p-8">
            <header className="mb-8 flex flex-col gap-4 border-b border-[#ecddcd] pb-6 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h1 className="mt-2 text-[42px] font-bold tracking-[-0.04em] text-[#3f3029]">
                  Video đã quay
                </h1>
                <p className="mt-3 text-lg text-[#7a685d]">
                  Xem toàn bộ video đã lưu và mở nhanh từng file.
                </p>
              </div>

              {/* <button
                type="button"
                onClick={() => navigate("/home")}
                className="inline-flex items-center justify-center rounded-2xl border border-blue-100 bg-white/90 px-5 py-3 text-base font-semibold text-blue-600 shadow-[0_12px_28px_rgba(59,130,246,0.08)]"
              >
                Quay lại trang chủ
              </button> */}
            </header>

            <section>
              {recordings.length === 0 ? (
                <div className="theme-soft-card flex min-h-[280px] flex-col items-center justify-center rounded-[28px] text-center">
                  <p className="text-2xl font-semibold text-slate-900">
                    Chưa có video nào
                  </p>
                  <p className="mt-2 text-base text-slate-500">
                    Các video đã quay sẽ xuất hiện ở đây khi bạn bắt đầu sử
                    dụng.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {recordings.map((recording) => (
                    <div
                      key={recording.id}
                      className="theme-soft-card flex flex-col gap-2 p-5 lg:flex-row lg:items-center lg:justify-between"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-lg font-semibold text-slate-900">
                          {getRecordingDisplayName(recording)}
                        </p>
                        <p className="mt-2 text-sm text-slate-500">
                          {new Date(recording.startedAt).toLocaleString(
                            "vi-VN",
                          )}
                        </p>
                        {/* <p className="mt-1 truncate text-sm text-slate-400">
                          {recording.filePath}
                        </p> */}
                      </div>

                      <div className="flex items-center gap-3 self-start lg:self-auto">
                        <RecordingStatus syncStatus={recording.syncStatus} />
                        <button
                          type="button"
                          onClick={() => void handleRename(recording)}
                          disabled={
                            renamingIds.has(recording.id) ||
                            deletingIds.has(recording.id) ||
                            uploadingIds.has(recording.id)
                          }
                          className="inline-flex items-center rounded-full bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-700 transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {renamingIds.has(recording.id)
                            ? "Đang đổi tên..."
                            : "Đổi tên"}
                        </button>
                        {recording.syncStatus !== "uploaded" && (
                          <button
                            type="button"
                            onClick={() => void handleUpload(recording)}
                            disabled={
                              uploadingIds.has(recording.id) ||
                              deletingIds.has(recording.id)
                            }
                            className="inline-flex items-center rounded-full bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {uploadingIds.has(recording.id)
                              ? "Đang tải..."
                              : "Tải lên Bunny"}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            void handleOpenRecording(recording.filePath)
                          }
                          disabled={
                            !recording.filePath || deletingIds.has(recording.id)
                          }
                          className="theme-status-action inline-flex items-center rounded-full px-4 py-2 text-sm font-semibold transition hover:bg-[#f1dfcf] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          Xem video
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(recording)}
                          disabled={
                            deletingIds.has(recording.id) ||
                            uploadingIds.has(recording.id)
                          }
                          className="inline-flex items-center rounded-full bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {deletingIds.has(recording.id)
                            ? "Đang xóa..."
                            : "Xóa"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
