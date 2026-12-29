import { SqliteDatabase } from '../infrastructure/database/SqliteDatabase';
import { DatabaseSeeder } from '../infrastructure/database/DatabaseSeeder';
import { ScryptPasswordHasher } from '../infrastructure/security/ScryptPasswordHasher';
import { HmacTokenService } from '../infrastructure/security/HmacTokenService';
import { SqliteUserRepository } from '../infrastructure/repositories/SqliteUserRepository';
import { SqliteProjectRepository } from '../infrastructure/repositories/SqliteProjectRepository';
import { SqlitePresetQuestionRepository } from '../infrastructure/repositories/SqlitePresetQuestionRepository';
import {
  SqliteAuditLogRepository,
  SqliteSystemSettingsRepository,
  SqliteThemeRepository,
  StandaloneHtmlExporter,
} from '../infrastructure/repositories/SqliteMetaRepositories';
import { SqliteNotificationRepository } from '../infrastructure/repositories/SqliteNotificationRepository';
import { AuthService } from '../services/AuthService';
import { InvitationProjectService } from '../services/InvitationProjectService';
import { CatalogService } from '../services/CatalogService';
import { AdminManagementService } from '../services/AdminManagementService';
import { NotificationService } from '../services/NotificationService';
import { ProjectShareService } from '../services/ProjectShareService';

/**
 * Dependency Injection Composition Root (SOLID - DIP)
 * Wires concrete SQLite repositories & crypto adapters into domain-driven services.
 */
export async function buildContainer() {
  const sqlite = new SqliteDatabase();
  const db = sqlite.getConnection();

  const passwordHasher = new ScryptPasswordHasher();
  const tokenService = new HmacTokenService();

  const userRepo = new SqliteUserRepository(db);
  const projectRepo = new SqliteProjectRepository(db);
  const presetRepo = new SqlitePresetQuestionRepository(db);
  const themeRepo = new SqliteThemeRepository(db);
  const settingsRepo = new SqliteSystemSettingsRepository(db);
  const auditRepo = new SqliteAuditLogRepository(db);
  const notificationRepo = new SqliteNotificationRepository(db);
  const htmlExporter = new StandaloneHtmlExporter(themeRepo);

  const seeder = new DatabaseSeeder(
    userRepo,
    projectRepo,
    presetRepo,
    themeRepo,
    auditRepo,
    passwordHasher
  );
  await seeder.seedIfNeeded();

  const authService = new AuthService(
    userRepo,
    passwordHasher,
    tokenService,
    settingsRepo,
    auditRepo
  );
  const projectService = new InvitationProjectService(
    projectRepo,
    userRepo,
    settingsRepo,
    htmlExporter
  );
  const catalogService = new CatalogService(
    themeRepo,
    presetRepo,
    settingsRepo,
    auditRepo
  );
  const adminService = new AdminManagementService(
    userRepo,
    projectRepo,
    themeRepo,
    settingsRepo,
    auditRepo,
    passwordHasher
  );
  const notificationService = new NotificationService(notificationRepo, userRepo);
  const shareService = new ProjectShareService(
    projectRepo,
    htmlExporter,
    notificationService
  );

  return {
    tokenService,
    authService,
    projectService,
    catalogService,
    adminService,
    notificationService,
    shareService,
  };
}

export type AppContainer = Awaited<ReturnType<typeof buildContainer>>;
