import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import {
  apiClient,
  ApiError,
  type ApiRequest,
  type ApiUser,
} from '../api/client';

type AuthStatus = 'restoring' | 'authenticated' | 'unauthenticated';

interface AuthContextValue {
  status: AuthStatus;
  user: ApiUser | null;
  request: ApiRequest;
  register: (name: string, email: string, password: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (name: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('restoring');
  const [user, setUser] = useState<ApiUser | null>(null);

  useEffect(() => {
    let active = true;
    apiClient
      .refreshSession()
      .then((result) => {
        if (active) {
          setUser(result.user);
          setStatus('authenticated');
        }
      })
      .catch(() => {
        apiClient.clearAccessToken();
        if (active) {
          setUser(null);
          setStatus('unauthenticated');
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      const result = await apiClient.register(name, email, password);
      setUser(result.user);
      setStatus('authenticated');
    },
    [],
  );

  const login = useCallback(async (email: string, password: string) => {
    const result = await apiClient.login(email, password);
    setUser(result.user);
    setStatus('authenticated');
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiClient.logout();
    } finally {
      apiClient.clearAccessToken();
      setUser(null);
      setStatus('unauthenticated');
    }
  }, []);

  const updateProfile = useCallback(async (name: string) => {
    const updated = await apiClient.updateProfile(name);
    setUser(updated);
  }, []);

  const request = useCallback<ApiRequest>(
    async <T,>(path: string, options?: RequestInit): Promise<T> => {
      try {
        return await apiClient.request<T>(path, options);
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          apiClient.clearAccessToken();
          setUser(null);
          setStatus('unauthenticated');
        }
        throw error;
      }
    },
    [],
  );

  const value = useMemo(
    () => ({
      status,
      user,
      request,
      register,
      login,
      logout,
      updateProfile,
    }),
    [status, user, request, register, login, logout, updateProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return context;
}
