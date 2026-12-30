export type UserRole = 'user' | 'admin' | 'super_admin';
export type UserStatus = 'active' | 'suspended';
export type Gender = 'male' | 'female' | 'other';
export type TemplateLanguage = 'fa' | 'en';

export type ButtonMechanicType =
  | 'classic-grow'
  | 'runaway-dodge'
  | 'magic-flip-clones'
  | 'broken-hinge-parachute'
  | 'ice-melt'
  | 'magnet-pull'
  | 'countdown-fate'
  | 'balloon-pop'
  | 'spin-orbit';

export type QuestionType = 'single' | 'multiple' | 'text';

export interface QuestionOption {
  id: string;
  label: string;
  emoji: string;
}

export interface PostYesQuestion {
  id: string;
  title: string;
  subtitle?: string;
  emoji: string;
  type: QuestionType;
  required: boolean;
  allowCustomNote?: boolean;
  placeholder?: string;
  options: QuestionOption[];
}

export type NoPhotoFallbackMode = 'monogram' | 'minimal-heart';

export interface PhotoLayoutItem {
  x: number;
  y: number;
  w: number;
  rot: number;
  z: number;
}

export interface PhotoLayoutConfig {
  preset: string;
  items: Record<string, PhotoLayoutItem>;
}

export interface InvitationConfig {
  language: TemplateLanguage;
  senderGender: Gender;
  senderName: string;
  partnerName: string;
  senderPhotoBase64?: string | null;
  partnerPhotoBase64?: string | null;
  noPhotoFallback: NoPhotoFallbackMode;
  themeId: string;
  mechanic: ButtonMechanicType;
  badgeText: string;
  headline: string;
  description: string;
  perks: string[];
  yesButtonText: string;
  noButtonText: string;
  celebrationTitle: string;
  celebrationMessage: string;
  passCodeLabel: string;
  questions: PostYesQuestion[];
  // Optional extras (kept optional so older stored configs remain valid)
  galleryPhotos?: string[];
  musicUrl?: string | null;
  musicBase64?: string | null;
  musicName?: string | null;
  musicPreset?: string | null;
  occasion?: string | null;
  visualEffect?: string | null;
  photoLayout?: PhotoLayoutConfig | null;
  textAlign?: 'center' | 'right' | 'left';
  showPerks?: boolean;
  topPhotoIds?: string[];
  albumPhotoIds?: string[];
}

export interface ThemePalette {
  id: string;
  nameFa: string;
  nameEn: string;
  descriptionFa: string;
  badgeEmoji: string;
  isDark: boolean;
  isFeatured?: boolean;
  isActive: boolean;
  // CSS variables for standalone output
  bgGradient: string;
  bgBase: string;
  blob1: string;
  blob2: string;
  blob3: string;
  cardBg: string;
  cardBorder: string;
  cardShadow: string;
  primary: string;
  primaryHover: string;
  primaryGradient: string;
  accentSecondary: string;
  textMain: string;
  textMuted: string;
  textLight: string;
  particleHue: number;
  particleStyle: 'hearts-stars' | 'stars-gold' | 'petals' | 'bubbles' | 'embers';
  previewSwatches: [string, string, string];
}

export interface UserDTO {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  gender: Gender | null;
  projectsCount?: number;
  downloadsCount?: number;
  lastLoginAt: string | null;
  createdAt: string;
  telegramChatId?: string | null;
  notifyEmail?: boolean;
}

export interface InvitationProjectDTO {
  id: number;
  userId: number;
  userName?: string;
  userEmail?: string;
  title: string;
  senderName: string;
  partnerName: string;
  themeId: string;
  mechanic: ButtonMechanicType;
  downloadsCount: number;
  config: InvitationConfig;
  shareSlug?: string | null;
  viewsCount?: number;
  yesCount?: number;
  responsesCount?: number;
  dateAt?: string | null;
  dateLocation?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SavedAnswer {
  title: string;
  answer: string | string[];
}

export interface InvitationResponseDTO {
  id: number;
  projectId: number;
  answers: Record<string, SavedAnswer>;
  createdAt: string;
}

export interface InvitationProjectStatsDTO {
  projectId: number;
  title: string;
  partnerName: string;
  shareSlug: string | null;
  views: number;
  yesCount: number;
  responsesCount: number;
  conversionRate: number;
  dateAt: string | null;
  dateLocation: string | null;
  responses: InvitationResponseDTO[];
}

export interface NotificationDTO {
  id: number;
  userId: number;
  projectId: number | null;
  type: string;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;
}

export interface PresetQuestionDTO {
  id: number;
  category: string;
  language: TemplateLanguage;
  emoji: string;
  title: string;
  subtitle: string;
  type: QuestionType;
  options: QuestionOption[];
  isActive: boolean;
  createdAt: string;
}

export interface AuditLogDTO {
  id: number;
  actorId: number | null;
  actorName: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string | null;
  details: string;
  createdAt: string;
}

export interface SystemSettingsDTO {
  allowRegistration: boolean;
  maxProjectsPerUser: number;
  maxQuestionsPerProject: number;
  platformAnnouncement: string;
  defaultThemeId: string;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface PlatformStatsDTO {
  totalUsers: number;
  activeUsers: number;
  suspendedUsers: number;
  totalAdmins: number;
  totalSuperAdmins: number;
  totalProjects: number;
  totalDownloads: number;
  popularThemes: Array<{ themeId: string; count: number }>;
  recentUsers: UserDTO[];
}
