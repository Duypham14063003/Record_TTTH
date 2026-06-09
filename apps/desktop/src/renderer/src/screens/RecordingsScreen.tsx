import { ReactNode, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAppStore } from "../store/useAppStore";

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
    synced: { bg: "bg-green-50", text: "text-green-700", label: "Đã đồng bộ" },
    pending: {
      bg: "bg-yellow-50",
      text: "text-yellow-700",
      label: "Chờ đồng bộ",
    },
    failed: { bg: "bg-red-50", text: "text-red-700", label: "Lỗi đồng bộ" },
    uploaded: { bg: "bg-blue-50", text: "text-blue-700", label: "Đã tải lên" },
    expired_local_file: {
      bg: "bg-gray-50",
      text: "text-gray-700",
      label: "Chỉ trên server",
    },
    queued: { bg: "bg-slate-100", text: "text-slate-600", label: "Chờ tải" },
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

export function RecordingsScreen() {
  const navigate = useNavigate();
  const { recordings, outputDirectory, setRecordings, userInfo } =
    useAppStore();

  useEffect(() => {
    if (!window.electronAPI?.recordings?.fetchAll) {
      return;
    }

    let isCancelled = false;

    const loadRecordings = async () => {
      const merged = await window.electronAPI.recordings.fetchAll(
        outputDirectory || undefined,
      );
      if (isCancelled) {
        return;
      }

      setRecordings(merged);
    };

    void loadRecordings();

    // Listen for sync events
    const unsubscribe = window.electronAPI.recordings.onSynced(
      ({
        filePath,
        recordingId,
      }: {
        filePath: string;
        recordingId: string;
      }) => {
        const currentRecordings = useAppStore.getState().recordings;
        setRecordings(
          currentRecordings.map((rec) =>
            rec.filePath === filePath
              ? {
                  ...rec,
                  backendRecordingId: recordingId,
                  syncStatus: "synced",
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
  }, [outputDirectory, setRecordings]);

  const handleOpenRecording = async (filePath: string) => {
    const result = await window.electronAPI.files.openRecording(filePath);
    if (!result.success) {
      alert(result.error || "Không thể mở video.");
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
                          {recording.className} - {recording.lectureName}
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
                          onClick={() =>
                            void handleOpenRecording(recording.filePath)
                          }
                          className="theme-status-action inline-flex items-center rounded-full px-4 py-2 text-sm font-semibold transition hover:bg-[#f1dfcf]"
                        >
                          Xem video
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
