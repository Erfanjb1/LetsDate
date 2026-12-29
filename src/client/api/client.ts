import type {
  AuditLogDTO,
  Gender,
  InvitationConfig,
  InvitationProjectDTO,
  InvitationProjectStatsDTO,
  NotificationDTO,
  PaginatedResult,
  PlatformStatsDTO,
  PresetQuestionDTO,
  QuestionOption,
  QuestionType,
  SystemSettingsDTO,
  TemplateLanguage,
  ThemePalette,
  UserDTO,
  UserRole,
  UserStatus,
} from '../../shared/types/domain';

const TOKEN_STORAGE_KEY = 'letsdate_auth_token_v1';
const LEGACY_TOKEN_STORAGE_KEY = 'delnameh_persistent_auth_token_v1';

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY) || localStorage.getItem(LEGACY_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
      localStorage.removeItem(LEGACY_TOKEN_STORAGE_KEY);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(LEGACY_TOKEN_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> | undefined),
  };

  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(path, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (!res.ok) {
    let errMsg = 'خطا در ارتباط با سرور';
    try {
      const errJson = await res.json();
      if (errJson && errJson.error) errMsg = errJson.error;
    } catch {
      // ignore parse failure
    }
    throw new Error(errMsg);
  }

  return (await res.json()) as T;
}

export const apiClient = {
  getBootstrap() {
    return request<{
      themes: ThemePalette[];
      presets: PresetQuestionDTO[];
      settings: {
        allowRegistration: boolean;
        maxQuestionsPerProject: number;
        platformAnnouncement: string;
        defaultThemeId: string;
      };
    }>('/api/catalog/bootstrap');
  },

  register(data: { name: string; email: string; password: string; gender?: Gender | null }) {
    return request<{ user: UserDTO; token: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  login(data: { email: string; password: string }) {
    return request<{ user: UserDTO; token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  logout() {
    return request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
  },

  getMe() {
    return request<{ user: UserDTO }>('/api/auth/me');
  },

  updateProfile(data: {
    name?: string;
    gender?: Gender | null;
    telegramChatId?: string | null;
    notifyEmail?: boolean;
  }) {
    return request<{ user: UserDTO }>('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  changePassword(currentPassword: string, newPassword: string) {
    return request<{ ok: boolean }>('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },

  listMyProjects() {
    return request<{ items: InvitationProjectDTO[] }>('/api/projects');
  },

  saveProject(data: { id?: number; title?: string; config: InvitationConfig }) {
    return request<{ project: InvitationProjectDTO }>('/api/projects', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  deleteProject(id: number) {
    return request<{ ok: boolean }>(`/api/projects/${id}`, { method: 'DELETE' });
  },

  exportHtml(data: { projectId?: number; config?: InvitationConfig }) {
    return request<{ filename: string; html: string }>('/api/projects/export-html', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // Sharing, public link, responses & notifications
  ensureShare(projectId: number) {
    return request<{ project: InvitationProjectDTO }>(`/api/projects/${projectId}/share`, {
      method: 'POST',
    });
  },

  updateShareSettings(
    projectId: number,
    data: { dateAt?: string | null; dateLocation?: string | null }
  ) {
    return request<{ project: InvitationProjectDTO }>(`/api/projects/${projectId}/share`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  getProjectStats(projectId: number) {
    return request<{ stats: InvitationProjectStatsDTO }>(`/api/projects/${projectId}/stats`);
  },

  getNotifications() {
    return request<{
      items: NotificationDTO[];
      unread: number;
      channels?: { email: boolean; telegram: boolean };
    }>('/api/notifications');
  },

  markNotificationsRead() {
    return request<{ ok: boolean }>('/api/notifications/read-all', { method: 'POST' });
  },

  // Admin & User Management
  getAdminStats() {
    return request<PlatformStatsDTO>('/api/admin/stats');
  },

  listUsers(params: {
    search?: string;
    role?: string;
    status?: string;
    gender?: string;
    page?: number;
    pageSize?: number;
  }) {
    const qs = new URLSearchParams();
    if (params.search) qs.set('search', params.search);
    if (params.role) qs.set('role', params.role);
    if (params.status) qs.set('status', params.status);
    if (params.gender) qs.set('gender', params.gender);
    qs.set('page', String(params.page || 1));
    qs.set('pageSize', String(params.pageSize || 15));
    return request<PaginatedResult<UserDTO>>(`/api/admin/users?${qs.toString()}`);
  },

  setUserStatus(userId: number, status: UserStatus) {
    return request<{ user: UserDTO }>(`/api/admin/users/${userId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  resetUserPassword(userId: number, newPassword: string) {
    return request<{ ok: boolean }>(`/api/admin/users/${userId}/reset-password`, {
      method: 'POST',
      body: JSON.stringify({ newPassword }),
    });
  },

  listAllProjects(page = 1, pageSize = 12, search = '') {
    const qs = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
    });
    if (search) qs.set('search', search);
    return request<PaginatedResult<InvitationProjectDTO>>(`/api/admin/projects?${qs.toString()}`);
  },

  listAdminPresets() {
    return request<{ items: PresetQuestionDTO[] }>('/api/admin/presets');
  },

  createPreset(data: {
    category: string;
    language: TemplateLanguage;
    emoji: string;
    title: string;
    subtitle: string;
    type: QuestionType;
    options: QuestionOption[];
  }) {
    return request<{ preset: PresetQuestionDTO }>('/api/admin/presets', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  updatePreset(id: number, data: Partial<PresetQuestionDTO>) {
    return request<{ preset: PresetQuestionDTO }>(`/api/admin/presets/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  deletePreset(id: number) {
    return request<{ ok: boolean }>(`/api/admin/presets/${id}`, { method: 'DELETE' });
  },

  // Super Admin Exclusive
  createAccountBySuperAdmin(data: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    gender?: Gender | null;
  }) {
    return request<{ user: UserDTO }>('/api/super-admin/users', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  changeUserRole(userId: number, role: UserRole) {
    return request<{ user: UserDTO }>(`/api/super-admin/users/${userId}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    });
  },

  deleteUserPermanently(userId: number) {
    return request<{ ok: boolean }>(`/api/super-admin/users/${userId}`, {
      method: 'DELETE',
    });
  },

  listAllThemesSuperAdmin() {
    return request<{ items: ThemePalette[] }>('/api/super-admin/themes');
  },

  toggleThemeSuperAdmin(themeId: string, isActive: boolean) {
    return request<{ items: ThemePalette[] }>(`/api/super-admin/themes/${themeId}`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive }),
    });
  },

  getSystemSettings() {
    return request<{ settings: SystemSettingsDTO }>('/api/super-admin/settings');
  },

  updateSystemSettings(settings: Partial<SystemSettingsDTO>) {
    return request<{ settings: SystemSettingsDTO }>('/api/super-admin/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    });
  },

  getAuditLogs(page = 1, pageSize = 25) {
    return request<PaginatedResult<AuditLogDTO>>(
      `/api/super-admin/audit-logs?page=${page}&pageSize=${pageSize}`
    );
  },

  async downloadUsersCsv(): Promise<void> {
    const token = getStoredToken();
    const res = await fetch('/api/super-admin/export-users-csv', {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      credentials: 'include',
    });
    if (!res.ok) throw new Error('خطا در دریافت فایل CSV کاربران');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `users_report_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
};

/**
 * Compresses & smart-resizes user uploaded photo to crisp Base64 JPEG
 * so exported standalone HTML files stay lightweight and work 100% offline.
 */
export function compressImageFileToBase64(file: File, maxDim = 640): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('خطا در خواندن فایل تصویر'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('فرمت تصویر معتبر نیست'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.86));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function triggerHtmlDownload(filename: string, htmlContent: string): void {
  const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.html') ? filename : `${filename}.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
