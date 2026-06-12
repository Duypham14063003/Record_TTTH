import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAppStore } from "../store/useAppStore";

function LoginBrandIcon() {
  return (
    <div className="flex h-20 w-20 items-center justify-center rounded-[26px] bg-gradient-to-br from-[#d84a3a] via-[#bf3b2f] to-[#a22920] shadow-[0_18px_40px_rgba(171,62,44,0.26)]">
      <svg
        viewBox="0 0 24 24"
        className="h-10 w-10 text-white"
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

export function LoginScreen() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const setAuth = useAppStore((state) => state.setAuth);

  useEffect(() => {
    console.log("🎧 LoginScreen: Setting up auth listeners...");

    // Listen for auth success event from main process
    const unsubscribeSuccess = window.electronAPI.auth.onSuccess(
      (data: any) => {
        console.log("✅ LoginScreen: Auth success received!", data);

        setAuth(
          {
            accessToken: data.accessToken,
            refreshToken: data.refreshToken,
            expiresAt: data.expiresAt,
          },
          {
            id: data.teacherInfo?.id,
            userId: data.teacherInfo?.userId,
            name: data.teacherInfo?.name || "Giáo viên",
            email: data.teacherInfo?.email || "",
          },
        );

        console.log("🚀 LoginScreen: Navigating to /home...");
        navigate("/home");
      },
    );

    const unsubscribeError = window.electronAPI.auth.onError(
      (data: { error: string }) => {
        console.error("❌ LoginScreen: Auth error received:", data.error);
        setError(data.error);
        setIsLoading(false);
      },
    );

    console.log("✅ LoginScreen: Listeners registered");

    return () => {
      console.log("🧹 LoginScreen: Cleaning up listeners");
      unsubscribeSuccess();
      unsubscribeError();
    };
  }, [navigate, setAuth]);

  const handleLogin = async () => {
    setIsLoading(true);
    setError(null);

    console.log("🔐 LoginScreen: Initiating login...");

    if (!window.electronAPI?.auth?.login) {
      setError("Electron API chưa sẵn sàng. Vui lòng khởi động lại ứng dụng.");
      setIsLoading(false);
      return;
    }

    try {
      console.log("🔐 LoginScreen: Calling electron API login...");
      const result = await window.electronAPI.auth.login();

      if (result.success) {
        // Browser đã mở, đợi user đăng nhập trên web
        // Không navigate ngay - sẽ navigate khi nhận được callback
        setIsLoading(false);
        setError(null);
      } else {
        console.log(result.error || "Đăng nhập thất bại");
        setIsLoading(false);
      }
    } catch (err: any) {
      setError(err.message);
      console.log("Login failed:", err);
      setIsLoading(false);
    }
  };

  const handleMockLogin = () => {
    setAuth(
      {
        accessToken: "mock-dev-token-" + Date.now(),
        refreshToken: "mock-refresh-token",
        expiresAt: Date.now() + 3600000,
      },
      {
        id: "mock-teacher-id",
        userId: "mock-teacher-id",
        name: "Nguyễn Văn A (Dev)",
        email: "dev@example.com",
      },
    );
    navigate("/home");
  };

  return (
    <div className="teacher-shell flex min-h-screen items-center justify-center px-6 py-10 text-[#3f3029]">
      <div className="relative w-full max-w-[1180px] overflow-hidden rounded-[42px] border border-[#eadbca] bg-[rgba(255,250,244,0.74)] shadow-[0_32px_90px_rgba(110,72,45,0.12)] backdrop-blur">
        <div className="absolute left-0 top-0 h-full w-[36%] bg-[linear-gradient(180deg,rgba(255,252,248,0.88),rgba(247,237,226,0.74))]" />
        <div className="absolute left-[5%] top-[14%] h-48 w-48 rounded-full bg-[radial-gradient(circle,rgba(217,105,84,0.16),transparent_68%)] blur-2xl" />
        <div className="absolute bottom-[8%] left-[12%] h-36 w-36 rounded-full bg-[radial-gradient(circle,rgba(166,48,33,0.12),transparent_68%)] blur-2xl" />

        <div className="relative grid min-h-[720px] gap-10 lg:grid-cols-[0.95fr_1.05fr]">
          <section className="flex flex-col justify-between px-8 py-10 lg:px-10 lg:py-12">
            <div>
              <div className="flex items-center gap-5">
                <LoginBrandIcon />
                <div>
                  <h1 className="text-[38px] font-bold tracking-[-0.04em] text-[#3f3029]">
                    Teacher Recorder
                  </h1>
                  <p className="mt-2 text-lg text-[#7a685d]">
                    Ghi lại bài giảng theo phong cách trang nhã, tập trung và dễ
                    dùng.
                  </p>
                </div>
              </div>

              <div className="mt-12 max-w-[460px]">
                <p className="text-sm font-semibold uppercase tracking-[0.28em] text-[#bf3b2f]">
                  Teaching Studio
                </p>
                <h2 className="mt-4 text-[48px] font-bold leading-[1.08] tracking-[-0.05em] text-[#3f3029]">
                  Xin chào, sẵn sàng vào lớp.
                </h2>
                <p className="mt-5 text-lg leading-8 text-[#7a685d]">
                  Không gian ghi hình lấy cảm hứng từ giấy ngà và mực son, giúp
                  giáo viên bắt đầu bài giảng với cảm giác nhẹ nhàng và chuyên
                  nghiệp.
                </p>
              </div>
            </div>

            <div className="rounded-[28px] border border-[#eadbca] bg-[rgba(255,252,248,0.84)] p-6 shadow-[0_18px_50px_rgba(118,84,59,0.08)]">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#fbebe1] text-[#bf3b2f]">
                  <svg
                    viewBox="0 0 24 24"
                    className="h-6 w-6"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M5 12h14" />
                    <path d="M12 5v14" />
                  </svg>
                </div>
                <div>
                  <p className="text-base font-semibold text-[#3f3029]">
                    Truy cập nhanh cho giáo viên
                  </p>
                  <p className="mt-2 text-sm leading-7 text-[#7a685d]">
                    Dùng tài khoản chính thức để vào hệ thống, hoặc chọn chế độ
                    dev để kiểm tra nhanh toàn bộ luồng ghi hình.
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className="flex items-center justify-center px-8 py-10 lg:px-10 lg:py-12">
            <div className="w-full max-w-[520px] rounded-[34px] border border-[#eadbca] bg-[rgba(255,252,248,0.9)] p-8 shadow-[0_28px_70px_rgba(120,83,61,0.12)] backdrop-blur">
              <div className="text-center">
                <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[linear-gradient(180deg,#fff2e8,#f8e5d6)] text-[#bf3b2f] shadow-[0_12px_24px_rgba(171,88,62,0.12)]">
                  <svg
                    viewBox="0 0 24 24"
                    className="h-8 w-8"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M12 3v18" />
                    <path d="M7 8.5C7 5.5 9.2 4 12 4s5 1.5 5 4.5S14.8 13 12 13s-5 1.5-5 4.5S9.2 22 12 22s5-1.5 5-4.5" />
                  </svg>
                </div>
                <h3 className="text-[42px] font-bold tracking-[-0.04em] text-[#3f3029]">
                  Đăng nhập
                </h3>
                <p className="mt-3 text-lg text-[#7a685d]">
                  Bắt đầu phiên ghi bài giảng của bạn
                </p>
              </div>

              {error && (
                <div className="mt-8 rounded-2xl border border-[#e7b2a6] bg-[#fff0eb] px-4 py-3 text-sm font-medium text-[#b33628]">
                  {error}
                </div>
              )}

              <div className="mt-8 space-y-5">
                <button
                  onClick={handleLogin}
                  disabled={isLoading}
                  className="w-full rounded-2xl bg-[linear-gradient(180deg,#d54536_0%,#b63125_100%)] px-5 py-4 text-lg font-semibold text-white shadow-[0_20px_34px_rgba(173,54,39,0.24)] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isLoading ? "Đang đăng nhập..." : "Đăng nhập với tài khoản"}
                </button>

                <div className="relative py-2">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-[#e8d8c8]"></div>
                  </div>
                  <div className="relative flex justify-center text-sm">
                    <span className="bg-[rgba(255,252,248,0.95)] px-4 text-[#927d6d]">
                      Hoặc
                    </span>
                  </div>
                </div>

                <button
                  onClick={handleMockLogin}
                  className="w-full rounded-2xl border border-[#eadbca] bg-[linear-gradient(180deg,#fffdfa_0%,#f7ede4_100%)] px-5 py-4 text-lg font-semibold text-[#6c584d] shadow-[0_14px_28px_rgba(123,88,63,0.06)] transition hover:border-[#dbbda8] hover:bg-[linear-gradient(180deg,#fff8f3_0%,#f6e6da_100%)]"
                >
                  Skip Login (Dev Mode)
                </button>
              </div>

              <div className="mt-8 rounded-[24px] bg-[#fbf2e9] px-5 py-4 text-center">
                <p className="text-sm leading-7 text-[#8b7566]">
                  Chế độ dev giúp test recording ngay mà không cần đợi luồng xác
                  thực hoàn chỉnh.
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
