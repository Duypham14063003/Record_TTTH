import { ReactNode, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppStore } from "../store/useAppStore";
import {
  fetchClasses,
  fetchLectures,
  SessionExpiredError,
} from "../services/catalog-api";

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

function HeaderIcon({ children }: { children: ReactNode }) {
  return (
    <button
      type="button"
      className="flex h-11 w-11 items-center justify-center rounded-full border border-[#e7d7c6] bg-white/80 text-[#7f685a] shadow-[0_10px_25px_rgba(120,83,61,0.06)] backdrop-blur transition hover:text-[#47372d]"
    >
      {children}
    </button>
  );
}

function SectionCard({
  title,
  accent,
  icon,
  children,
}: {
  title: string;
  accent: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      className={`theme-card rounded-[10px] border p-6 backdrop-blur ${accent}`}
    >
      <div className="mb-4 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white shadow-sm">
          {icon}
        </div>
        <h3 className="text-[28px] font-semibold tracking-[-0.02em] text-[#3f3029]">
          {title}
        </h3>
      </div>
      {children}
    </section>
  );
}

function TipItem({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="flex gap-4 py-4 first:pt-0 last:pb-0">
      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#fbefe5] text-[#bf3b2f]">
        {icon}
      </div>
      <div>
        <h4 className="text-lg font-semibold text-[#3f3029]">{title}</h4>
        <p className="mt-1 text-sm leading-6 text-[#7a685d]">{description}</p>
      </div>
    </div>
  );
}

function formatDuration(seconds: number) {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  return `${hrs.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
}

export function RecorderHomeScreen() {
  const navigate = useNavigate();
  const {
    accessToken,
    userInfo,
    classes,
    lectures,
    selectedClass,
    selectedLecture,
    clearAuth,
    setClasses,
    setLectures,
    selectClass,
    selectLecture,
    isRecording,
    isPaused,
    recordingDuration,
    recordings,
    outputDirectory,
    setOutputDirectory,
    setRecordingState,
    setCurrentRecording,
    setRecordings,
  } = useAppStore();

  const [outputPath, setOutputPath] = useState("");
  const [isLoadingClasses, setIsLoadingClasses] = useState(false);
  const [isLoadingLectures, setIsLoadingLectures] = useState(false);
  const currentTeacherId =
    userInfo?.id || userInfo?.userId || userInfo?.email || "";

  const handleSessionExpired = () => {
    clearAuth();
    alert("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
    navigate("/");
  };

  useEffect(() => {
    if (!accessToken) {
      setClasses([]);
      setLectures([]);
      return;
    }

    let isCancelled = false;

    const loadClasses = async () => {
      setIsLoadingClasses(true);

      try {
        const nextClasses = await fetchClasses(accessToken);
        if (isCancelled) {
          return;
        }

        setClasses(nextClasses);
      } catch (error) {
        if (isCancelled) {
          return;
        }

        if (error instanceof SessionExpiredError) {
          handleSessionExpired();
          return;
        }

        console.error("Failed to load classes:", error);
        alert("Không thể tải danh sách lớp học.");
      } finally {
        if (!isCancelled) {
          setIsLoadingClasses(false);
        }
      }
    };

    void loadClasses();

    return () => {
      isCancelled = true;
    };
  }, [accessToken, clearAuth, navigate, setClasses, setLectures]);

  useEffect(() => {
    if (selectedClass && selectedLecture) {
      const baseDir = outputDirectory || "~/TeacherRecordings";
      const path = `${baseDir}/${selectedClass.name}/${selectedLecture.name}/${new Date().toISOString().replace(/:/g, "-")}.mp4`;
      setOutputPath(path);
    }
  }, [selectedClass, selectedLecture, outputDirectory]);

  useEffect(() => {
    if (!window.electronAPI?.recording?.onStateChange) {
      return;
    }

    return window.electronAPI.recording.onStateChange((state) => {
      setRecordingState(state.isRecording, state.isPaused);
    });
  }, [setRecordingState]);

  useEffect(() => {
    if (!window.electronAPI?.recordings?.fetchAll) {
      return;
    }

    let isCancelled = false;

    const loadRecentRecordings = async () => {
      const merged = await window.electronAPI.recordings.fetchAll(
        outputDirectory || undefined,
        currentTeacherId || undefined,
      );
      if (isCancelled) {
        return;
      }

      // Only show the 3 most recent recordings
      setRecordings(merged.slice(0, 3));
    };

    void loadRecentRecordings();

    return () => {
      isCancelled = true;
    };
  }, [currentTeacherId, outputDirectory, setRecordings]);

  const handleSelectFolder = async () => {
    const result = await window.electronAPI.dialog.selectFolder();
    if (!result.canceled && result.filePaths.length > 0) {
      setOutputDirectory(result.filePaths[0]);
    }
  };

  const handleStartRecording = async () => {
    if (!selectedClass || !selectedLecture) {
      alert("Vui lòng chọn lớp học và bài giảng");
      return;
    }

    if (!window.electronAPI?.recording?.start) {
      alert(
        "Lỗi: Electron API chưa sẵn sàng. Vui lòng khởi động lại ứng dụng.",
      );
      console.error("window.electronAPI is not available:", window.electronAPI);
      return;
    }

    const result = await window.electronAPI.recording.start({
      classId: selectedClass.id,
      className: selectedClass.name,
      classExternalId: selectedClass.externalId,
      lectureId: selectedLecture.id,
      lectureName: selectedLecture.name,
      lectureExternalId: selectedLecture.externalId,
      teacherId: currentTeacherId,
      outputPath,
    });

    if (!result.success) {
      alert(`Lỗi: ${result.error}`);
      return;
    }

    const startedAt = new Date().toISOString();
    setCurrentRecording({
      id: startedAt,
      classId: selectedClass.id,
      className: selectedClass.name,
      lectureId: selectedLecture.id,
      lectureName: selectedLecture.name,
      filePath: result.outputPath || outputPath,
      fileSize: 0,
      duration: 0,
      startedAt,
      endedAt: "",
      syncStatus: "queued",
    });
    setRecordingState(true, false);
  };

  const handleOpenRecording = async (filePath: string) => {
    if (!window.electronAPI?.files?.openRecording) {
      alert("Lỗi: Electron API chưa sẵn sàng.");
      return;
    }

    const result = await window.electronAPI.files.openRecording(filePath);
    if (!result.success) {
      alert(result.error || "Không thể mở video.");
    }
  };

  const handleClassChange = async (classId: string) => {
    const classInfo = classes.find((item) => item.id === classId) || null;
    selectClass(classInfo);

    if (!classInfo || !accessToken) {
      setLectures([]);
      return;
    }

    setIsLoadingLectures(true);

    try {
      const nextLectures = await fetchLectures(accessToken, classInfo.id);
      setLectures(nextLectures);
    } catch (error) {
      if (error instanceof SessionExpiredError) {
        handleSessionExpired();
        return;
      }

      console.error("Failed to load lectures:", error);
      setLectures([]);
      alert("Không thể tải danh sách bài giảng.");
    } finally {
      setIsLoadingLectures(false);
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
      <aside className=" hidden w-[272px] shrink-0 px-5 py-8 xl:flex xl:flex-col">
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
            active
            label="Trang chủ"
            onClick={() => navigate("/home")}
            icon={
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
                <path d="M12 4.5 4 11v8a1 1 0 0 0 1 1h4.5v-5h5v5H19a1 1 0 0 0 1-1v-8l-8-6.5Z" />
              </svg>
            }
          />
          <NavItem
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

        <div className="mt-auto">
          <div className="theme-card rounded-[24px] p-4">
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
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4 text-slate-400"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </div>
          </div>
        </div>
      </aside>

      <main className="min-w-0 flex-1 overflow-auto">
        <div className="w-full px-4 py-4 lg:px-6 xl:px-8">
          <div className=" lg:p-7 xl:p-8">
            <header className="mb-8 flex flex-col gap-5  pb-6 xl:flex-row xl:items-start xl:justify-between xl:gap-8">
              <div className="min-w-0 flex-1">
                <h1 className="max-w-[880px] text-[44px] font-bold leading-[1.04] tracking-[-0.04em] text-[#3f3029] 2xl:max-w-none 2xl:text-5xl">
                  Xin chào,{" "}
                  <span className="inline-block bg-gradient-to-r from-[#c94436] to-[#a12c22] bg-clip-text text-transparent">
                    {userName}
                  </span>
                </h1>
                <p className="mt-3 text-xl text-[#7a685d]">
                  Sẵn sàng ghi hình bài giảng của bạn 👋
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 xl:max-w-[560px] xl:justify-end">
                <HeaderIcon>
                  <svg
                    viewBox="0 0 24 24"
                    className="h-5 w-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M3 12a9 9 0 1 0 3-6.7" />
                    <path d="M3 4v5h5" />
                    <path d="M12 7v5l3 2" />
                  </svg>
                </HeaderIcon>
                <HeaderIcon>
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
                </HeaderIcon>

                <div className="flex items-center gap-3 rounded-full border border-[#ecddcd] bg-white/88 px-4 py-2 shadow-[0_12px_28px_rgba(120,83,61,0.06)]">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#fde6dc] to-[#f7d9cd] text-[#bf3b2f]">
                    <span className="text-sm font-bold">
                      {initials || "GV"}
                    </span>
                  </div>
                  <span className="max-w-[220px] truncate text-base font-semibold text-[#47372d]">
                    {userName}
                  </span>
                  <svg
                    viewBox="0 0 24 24"
                    className="h-4 w-4 text-slate-400"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </div>

                <button
                  type="button"
                  disabled
                  className="theme-warm-button flex items-center gap-3 rounded-2xl px-5 py-3 text-base font-semibold disabled:cursor-default disabled:opacity-100"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="h-5 w-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M10 17l5-5-5-5" />
                    <path d="M15 12H4" />
                    <path d="M20 4h-8a2 2 0 0 0-2 2v2" />
                    <path d="M20 20h-8a2 2 0 0 1-2-2v-2" />
                  </svg>
                  Đăng xuất
                </button>
              </div>
            </header>

            <section className="grid gap-6 2xl:grid-cols-[minmax(0,1fr)_360px]">
              <div className="space-y-6">
                <div className="grid gap-6 xl:grid-cols-2">
                  <SectionCard
                    title="Lớp học"
                    accent="border-violet-100/80 shadow-[0_16px_45px_rgba(167,139,250,0.12)]"
                    icon={
                      <svg
                        viewBox="0 0 24 24"
                        className="h-6 w-6 text-violet-500"
                        fill="currentColor"
                      >
                        <path d="M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm8 1a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM3.5 18.5A4.5 4.5 0 0 1 8 14h1a4.5 4.5 0 0 1 4.5 4.5V19H3.5v-.5ZM14 19v-.5A3.5 3.5 0 0 1 17.5 15h.5a3.5 3.5 0 0 1 3.5 3.5V19H14Z" />
                      </svg>
                    }
                  >
                    <div className="space-y-4">
                      <select
                        className="teacher-select"
                        value={selectedClass?.id || ""}
                        onChange={(e) => {
                          void handleClassChange(e.target.value);
                        }}
                        disabled={isLoadingClasses}
                      >
                        <option value="">
                          {isLoadingClasses
                            ? "-- Đang tải lớp học --"
                            : "-- Chọn lớp học --"}
                        </option>
                        {classes.map((classItem) => (
                          <option key={classItem.id} value={classItem.id}>
                            {classItem.name}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={handleSelectFolder}
                        className="flex h-14 w-full items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-100"
                      >
                        {outputDirectory || "Chọn thư mục lưu video"}
                      </button>
                    </div>
                  </SectionCard>

                  <SectionCard
                    title="Bài giảng"
                    accent="border-emerald-100/80 shadow-[0_16px_45px_rgba(52,211,153,0.10)]"
                    icon={
                      <svg
                        viewBox="0 0 24 24"
                        className="h-6 w-6 text-emerald-500"
                        fill="currentColor"
                      >
                        <path d="M5 4.5A2.5 2.5 0 0 0 2.5 7v10A2.5 2.5 0 0 0 5 19.5h5.8a3 3 0 0 1 2.2.97 3 3 0 0 1 2.2-.97H21A.5.5 0 0 0 21.5 19V7A2.5 2.5 0 0 0 19 4.5h-4.25c-.92 0-1.8.36-2.45 1a3.49 3.49 0 0 0-2.45-1H5Z" />
                      </svg>
                    }
                  >
                    <div className="space-y-4">
                      <select
                        className="teacher-select"
                        value={selectedLecture?.id || ""}
                        onChange={(e) => {
                          const lecture = lectures.find(
                            (l) => l.id === e.target.value,
                          );
                          selectLecture(lecture || null);
                        }}
                        disabled={!selectedClass || isLoadingLectures}
                      >
                        <option value="">
                          {isLoadingLectures
                            ? "-- Đang tải bài giảng --"
                            : "-- Chọn bài giảng --"}
                        </option>
                        {lectures.map((lecture) => (
                          <option key={lecture.id} value={lecture.id}>
                            {lecture.name}
                          </option>
                        ))}
                      </select>

                      {outputPath ? (
                        <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 px-4 py-3">
                          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-600">
                            Đường dẫn file
                          </p>
                          <p className="mt-2 truncate text-sm text-slate-600">
                            {outputPath}
                          </p>
                        </div>
                      ) : (
                        <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-3 text-sm text-slate-400">
                          Chọn lớp và bài giảng để tạo đường dẫn lưu video.
                        </div>
                      )}
                    </div>
                  </SectionCard>
                </div>

                <section className="theme-recorder-panel overflow-hidden rounded-[12px]">
                  <div className="theme-recorder-top relative overflow-hidden px-6 py-8 text-white lg:px-10 lg:py-10">
                    <div className="absolute -left-10 top-8 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
                    <div className="absolute bottom-0 left-0 right-0 h-20 bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.18),transparent_68%)]" />
                    <div className="absolute bottom-0 left-0 right-0 h-16 bg-[linear-gradient(180deg,transparent,rgba(255,255,255,0.12))]" />

                    <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
                      <div className="flex items-center gap-6">
                        <div className="flex h-28 w-28 items-center justify-center rounded-full bg-white/15 shadow-[inset_0_0_0_14px_rgba(255,255,255,0.08)]">
                          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-white shadow-[0_0_0_12px_rgba(255,255,255,0.1)]">
                            <div
                              className={`h-7 w-7 rounded-full ${isRecording ? "bg-red-500 shadow-[0_0_20px_rgba(239,68,68,0.7)]" : "bg-red-500"}`}
                            />
                          </div>
                        </div>

                        <div>
                          <h2 className="text-3xl font-bold tracking-[-0.03em]">
                            {isRecording
                              ? isPaused
                                ? "Đang tạm dừng"
                                : "Đang ghi hình"
                              : "Sẵn sàng ghi hình"}
                          </h2>
                          <p className="mt-3 text-lg text-[#ffe4d4]">
                            {selectedClass && selectedLecture
                              ? `${selectedClass.name} • ${selectedLecture.name}`
                              : "Chọn lớp và bài giảng để bắt đầu"}
                          </p>
                        </div>
                      </div>

                      <div className=" px-8 py-6 text-center ">
                        <p className="text-base text-[#ffe4d4]">
                          Thời gian ghi
                        </p>
                        <p className="mt-2 text-5xl font-semibold tracking-[0.04em]">
                          {formatDuration(recordingDuration)}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="theme-recorder-bottom flex flex-col gap-4 px-6 py-6 lg:flex-row lg:items-center lg:justify-center lg:px-10">
                    <button
                      onClick={handleStartRecording}
                      disabled={
                        !selectedClass || !selectedLecture || isRecording
                      }
                      className="theme-primary-button flex h-16 min-w-[220px] items-center justify-center gap-3 rounded-lg px-8 text-xl font-semibold text-white transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <span className="h-4 w-4 rounded-full bg-white" />
                      {isRecording ? "Đang ghi hình..." : "Bắt đầu quay"}
                    </button>

                    {/* <button
                      type="button"
                      disabled
                      className="flex h-16 min-w-[180px] items-center justify-center gap-3 rounded-full border border-slate-200 bg-white px-8 text-xl font-semibold text-slate-400 shadow-[0_10px_24px_rgba(148,163,184,0.12)]"
                    >
                      <span className="text-2xl leading-none">II</span>
                      Tạm dừng
                    </button> */}

                    {/* <button
                      type="button"
                      disabled
                      className="flex h-16 min-w-[170px] items-center justify-center gap-3 rounded-full border border-slate-200 bg-white px-8 text-xl font-semibold text-slate-400 shadow-[0_10px_24px_rgba(148,163,184,0.12)]"
                    >
                      <span className="text-lg leading-none">■</span>
                      Dừng
                    </button> */}
                  </div>
                </section>

                {/* <section className="rounded-[32px] border border-white/80 bg-white/88 p-6 shadow-[0_22px_55px_rgba(148,163,184,0.12)]">
                  <div className="mb-6 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-50 text-violet-500">
                        <svg
                          viewBox="0 0 24 24"
                          className="h-6 w-6"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                        >
                          <rect x="4" y="4" width="12" height="16" rx="2" />
                          <path d="m16 10 4-2v8l-4-2" />
                        </svg>
                      </div>
                      <h3 className="text-[28px] font-semibold tracking-[-0.03em] text-slate-950">
                        Video đã quay gần đây
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate("/recordings")}
                      className="text-base font-semibold text-[#bf3b2f]"
                    >
                      Xem tất cả
                    </button>
                  </div>

                  {recordings.length === 0 ? (
                    <div className="theme-soft-card flex min-h-[240px] flex-col items-center justify-center rounded-[28px] text-center">
                      <div className="mb-5 flex h-24 w-24 items-center justify-center rounded-[28px] bg-gradient-to-br from-[#fde6dc] to-[#f7d9cd] text-[#bf3b2f] shadow-[0_18px_35px_rgba(171,88,62,0.16)]">
                        <svg
                          viewBox="0 0 24 24"
                          className="h-12 w-12"
                          fill="currentColor"
                        >
                          <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h5.38a2.5 2.5 0 0 1 1.77.73l1.62 1.62c.47.47 1.1.73 1.77.73H17.5A2.5 2.5 0 0 1 20 9.58v7.92A2.5 2.5 0 0 1 17.5 20h-11A2.5 2.5 0 0 1 4 17.5v-11ZM10 9.75v4.5l4-2.25-4-2.25Z" />
                        </svg>
                      </div>
                      <p className="text-2xl font-semibold text-slate-900">
                        Chưa có video nào
                      </p>
                      <p className="mt-2 text-base text-slate-500">
                        Các video đã quay sẽ xuất hiện ở đây
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {recordings.slice(0, 5).map((recording) => (
                        <button
                          key={recording.id}
                          type="button"
                          onClick={() =>
                            void handleOpenRecording(recording.filePath)
                          }
                          className="theme-soft-card flex w-full flex-col gap-4 rounded-[24px] p-5 text-left transition hover:-translate-y-0.5 hover:border-[#d8b9a5] hover:shadow-[0_18px_35px_rgba(134,86,58,0.12)] lg:flex-row lg:items-center lg:justify-between"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-lg font-semibold text-slate-900">
                              {recording.className} - {recording.lectureName}
                            </p>
                            <p className="mt-1 text-sm text-slate-500">
                              {new Date(recording.startedAt).toLocaleString(
                                "vi-VN",
                              )}
                            </p>
                          </div>
                          <div className="flex items-center gap-3 self-start lg:self-auto">
                            <span
                              className={`inline-flex w-fit items-center rounded-full px-4 py-2 text-sm font-semibold ${
                                recording.syncStatus === "uploaded"
                                  ? "bg-emerald-50 text-emerald-700"
                                  : recording.syncStatus === "uploading"
                                    ? "bg-blue-50 text-blue-700"
                                    : recording.syncStatus === "failed"
                                      ? "bg-red-50 text-red-700"
                                      : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {recording.syncStatus === "uploaded"
                                ? "Đã tải lên"
                                : recording.syncStatus === "uploading"
                                  ? "Đang tải"
                                  : recording.syncStatus === "failed"
                                    ? "Lỗi"
                                    : "Chờ tải"}
                            </span>
                            <span className="theme-status-action inline-flex items-center rounded-full px-4 py-2 text-sm font-semibold">
                              Xem video
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </section> */}
              </div>

              {/* <aside className="rounded-[32px] border border-white/80 bg-white/88 p-6 shadow-[0_22px_55px_rgba(148,163,184,0.12)]">
                <div className="mb-6 flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 text-amber-500">
                    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor">
                      <path d="M12 3a7 7 0 0 0-4.38 12.46c.53.43.88 1.04.98 1.72l.06.44A1.5 1.5 0 0 0 10.15 19h3.7a1.5 1.5 0 0 0 1.49-1.38l.06-.44c.1-.68.45-1.29.98-1.72A7 7 0 0 0 12 3Zm-2 18h4a2 2 0 0 1-4 0Z" />
                    </svg>
                  </div>
                  <h3 className="text-[28px] font-semibold tracking-[-0.03em] text-slate-950">Mẹo sử dụng</h3>
                </div>

                <div className="divide-y divide-slate-100">
                  <TipItem
                    icon={
                      <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="3" y="4" width="18" height="12" rx="2" />
                        <path d="M8 20h8" />
                        <path d="M12 16v4" />
                      </svg>
                    }
                    title="Kiểm tra trước khi quay"
                    description="Đảm bảo màn hình, âm thanh và micro hoạt động tốt trước khi bắt đầu ghi hình."
                  />
                  <TipItem
                    icon={
                      <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />
                      </svg>
                    }
                    title="Lưu trữ hợp lý"
                    description="Đặt tên bài giảng rõ ràng để dễ dàng tìm kiếm và quản lý video sau này."
                  />
                  <TipItem
                    icon={
                      <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="m5 12 4 4L19 6" />
                      </svg>
                    }
                    title="Chất lượng tốt nhất"
                    description="Đóng các ứng dụng nặng không cần thiết để video ghi mượt và ổn định hơn."
                  />
                </div>
              </aside> */}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
