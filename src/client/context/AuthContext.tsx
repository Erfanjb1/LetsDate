import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type {
  Gender,
  PresetQuestionDTO,
  ThemePalette,
  UserDTO,
} from '../../shared/types/domain';
import { DEFAULT_THEMES } from '../../shared/themes/themeRegistry';
import { apiClient, setStoredToken } from '../api/client';

interface PublicSettings {
  allowRegistration: boolean;
  maxQuestionsPerProject: number;
  platformAnnouncement: string;
  defaultThemeId: string;
}

interface AuthContextValue {
  user: UserDTO | null;
  loading: boolean;
  themes: ThemePalette[];
  presets: PresetQuestionDTO[];
  settings: PublicSettings;
  login: (email: string, password: string) => Promise<void>;
  register: (data: {
    name: string;
    email: string;
    password: string;
    gender?: Gender | null;
  }) => Promise<void>;
  logout: () => Promise<void>;
  refreshCatalog: () => Promise<void>;
  updateUserLocal: (user: UserDTO) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [themes, setThemes] = useState<ThemePalette[]>(DEFAULT_THEMES);
  const [presets, setPresets] = useState<PresetQuestionDTO[]>([]);
  const [settings, setSettings] = useState<PublicSettings>({
    allowRegistration: true,
    maxQuestionsPerProject: 10,
    platformAnnouncement: '',
    defaultThemeId: 'nasim-classic',
  });

  const refreshCatalog = useCallback(async () => {
    try {
      const boot = await apiClient.getBootstrap();
      if (boot.themes && boot.themes.length > 0) setThemes(boot.themes);
      setPresets(boot.presets || []);
      setSettings(boot.settings);
    } catch (err) {
      console.error('Bootstrap error:', err);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      await refreshCatalog();
      try {
        const me = await apiClient.getMe();
        if (mounted) setUser(me.user);
      } catch {
        setStoredToken(null);
        if (mounted) setUser(null);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [refreshCatalog]);

  const login = async (email: string, password: string) => {
    const res = await apiClient.login({ email, password });
    setStoredToken(res.token);
    setUser(res.user);
    await refreshCatalog();
  };

  const register = async (data: {
    name: string;
    email: string;
    password: string;
    gender?: Gender | null;
  }) => {
    const res = await apiClient.register(data);
    setStoredToken(res.token);
    setUser(res.user);
    await refreshCatalog();
  };

  const logout = async () => {
    try {
      await apiClient.logout();
    } catch {
      // ignore
    }
    setStoredToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        themes,
        presets,
        settings,
        login,
        register,
        logout,
        refreshCatalog,
        updateUserLocal: setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
