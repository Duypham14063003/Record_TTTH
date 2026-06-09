import { ReactNode, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAppStore } from "../store/useAppStore";

function BrandIcon() {
  return (
    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-500 shadow-[0_14px_30px_rgba(61,104,255,0.28)]">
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
          ? "bg-gradient-to-r from-blue-50 to-indigo-50 text-blue-600 shadow-[0_10px_35px_rgba(73,107,255,0.12)]"
          : "text-slate-500 hover:bg-white/80 hover:text-slate-700"
      }`}
    >
      <SidebarIcon>{icon}</SidebarIcon>
      <span className="text-base font-semibold">{label}</span>
    </button>
  );
}

function RecordingStatus({ syncStatus }: { syncStatus: string }) {
  return (
    <span
      className={`inline-flex w-fit items-center rounded-full px-4 py-2 text-sm font-semibold ${
        syncStatus === "uploaded"
          ? "bg-emerald-50 text-emerald-700"
          : syncStatus === "uploading"
            ? "bg-blue-50 text-blue-700"
            : syncStatus === "failed"
              ? "bg-red-50 text-red-700"
              : "bg-slate-100 text-slate-600"
      }`}
    >
      {syncStatus === "uploaded"
        ? "Đã tải lên"
        : syncStatus === "uploading"
          ? "Đang tải"
          : syncStatus === "failed"
            ? "Lỗi"
            : "Chờ tải"}
    </span>
  );
}

export function RecordingsScreen() {
  const navigate = useNavigate();
  const { recordings, outputDirectory, setRecordings, userInfo } =
    useAppStore();

  useEffect(() => {
    if (!window.electronAPI?.files?.listRecentRecordings) {
      return;
    }

    let isCancelled = false;

    const loadRecordings = async () => {
      const recentFiles = await window.electronAPI.files.listRecentRecordings(
        outputDirectory || undefined,
      );
      if (isCancelled) {
        return;
      }

      const currentRecordings = useAppStore.getState().recordings;
      const syncStatusByPath = new Map(
        currentRecordings.map((recording) => [
          recording.filePath,
          recording.syncStatus,
        ]),
      );

      setRecordings(
        recentFiles.map((file) => ({
          id: file.id,
          classId: "",
          className: file.className,
          lectureId: "",
          lectureName: file.lectureName,
          filePath: file.filePath,
          fileSize: file.fileSize,
          duration: 0,
          startedAt: file.startedAt,
          endedAt: file.startedAt,
          syncStatus: syncStatusByPath.get(file.filePath) || "queued",
        })),
      );
    };

    void loadRecordings();

    return () => {
      isCancelled = true;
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
    <div className="teacher-shell flex h-screen min-h-screen bg-[radial-gradient(circle_at_top,_rgba(109,150,255,0.16),_transparent_36%),linear-gradient(180deg,#f6f9ff_0%,#eef4ff_100%)] text-slate-900">
      <aside className="hidden w-[272px] shrink-0 border-r border-white/70 bg-white/72 px-5 py-8 backdrop-blur-xl xl:flex xl:flex-col">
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

        <div className="mt-auto rounded-[24px] border border-white/80 bg-white/85 p-4 shadow-[0_16px_40px_rgba(148,163,184,0.14)]">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-blue-100 to-indigo-100 text-blue-700">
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
          <div className="rounded-[36px] border border-white/70 bg-white/50 p-5 shadow-[0_25px_80px_rgba(125,145,190,0.16)] backdrop-blur-xl lg:p-7 xl:p-8">
            <header className="mb-8 flex flex-col gap-4 border-b border-white/70 pb-6 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h1 className="mt-2 text-[42px] font-bold tracking-[-0.04em] text-slate-950">
                  Video đã quay
                </h1>
                <p className="mt-3 text-lg text-slate-500">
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
                <div className="flex min-h-[280px] flex-col items-center justify-center rounded-[28px] bg-[linear-gradient(180deg,#fbfcff_0%,#f4f7ff_100%)] text-center">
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
                      className="flex flex-col gap-2  lg:flex-row lg:items-center lg:justify-between"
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
                          className="inline-flex items-center rounded-full bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-600 transition hover:bg-blue-100"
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
