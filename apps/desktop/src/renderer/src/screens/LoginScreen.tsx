import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore';

export function LoginScreen() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const setAuth = useAppStore((state) => state.setAuth);

  const handleLogin = async () => {
    setIsLoading(true);
    setError(null);

    if (!window.electronAPI?.auth?.login) {
      setError('Electron API chưa sẵn sàng. Vui lòng khởi động lại ứng dụng.');
      setIsLoading(false);
      return;
    }

    try {
      const result = await window.electronAPI.auth.login();

      if (result.success) {
        // Wait for auth callback - in real app, this would be handled by IPC event
        // For now, simulate successful auth
        setTimeout(() => {
          setAuth(
            {
              accessToken: 'mock-token',
              refreshToken: 'mock-refresh',
              expiresAt: Date.now() + 3600000,
            },
            { name: 'Giáo viên Mock', email: 'teacher@example.com' }
          );
          navigate('/home');
        }, 2000);
      } else {
        setError(result.error || 'Đăng nhập thất bại');
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // Mock login for development
  const handleMockLogin = () => {
    setAuth(
      {
        accessToken: 'mock-dev-token-' + Date.now(),
        refreshToken: 'mock-refresh-token',
        expiresAt: Date.now() + 3600000,
      },
      {
        name: 'Nguyễn Văn A (Dev)',
        email: 'dev@example.com'
      }
    );
    navigate('/home');
  };

  return (
    <div className="flex items-center justify-center h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="bg-white rounded-lg shadow-xl p-8 w-96">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">
            Teacher Recorder
          </h1>
          <p className="text-gray-600">Ghi lại bài giảng của bạn</p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        <button
          onClick={handleLogin}
          disabled={isLoading}
          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 px-4 rounded-lg transition duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isLoading ? 'Đang đăng nhập...' : 'Đăng nhập với tài khoản'}
        </button>

        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-300"></div>
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="px-2 bg-white text-gray-500">Hoặc</span>
          </div>
        </div>

        <button
          onClick={handleMockLogin}
          className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-3 px-4 rounded-lg transition duration-200"
        >
          🚀 Skip Login (Dev Mode)
        </button>

        <p className="text-center text-sm text-gray-500 mt-6">
          Skip login để test recording ngay
        </p>
      </div>
    </div>
  );
}
