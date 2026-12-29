import { Router, type NextFunction, type Request, type Response } from 'express';
import type { AppContainer } from './container';
import {
  clearSessionCookie,
  createAuthMiddleware,
  requireRoles,
  setPersistentSessionCookie,
} from './middleware';
import type { Gender, UserRole, UserStatus } from '../../shared/types/domain';

export function buildApiRouter(container: AppContainer): Router {
  const router = Router();
  const requireAuth = createAuthMiddleware(container.tokenService, container.authService);
  const requireAdminOrSuper = requireRoles('admin', 'super_admin');
  const requireSuperOnly = requireRoles('super_admin');

  // Health & Public Bootstrap
  router.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'letsdate' });
  });

  router.get('/catalog/bootstrap', (_req, res, next) => {
    try {
      res.json(container.catalogService.getPublicBootstrap());
    } catch (e) {
      next(e);
    }
  });

  // Auth Routes
  router.post('/auth/register', async (req, res, next) => {
    try {
      const { name, email, password, gender } = req.body;
      const result = await container.authService.register({
        name: String(name || ''),
        email: String(email || ''),
        password: String(password || ''),
        gender: gender || null,
      });
      setPersistentSessionCookie(res, result.token);
      res.status(201).json(result);
    } catch (e) {
      next(e);
    }
  });

  router.post('/auth/login', async (req, res, next) => {
    try {
      const { email, password } = req.body;
      const result = await container.authService.login({
        email: String(email || ''),
        password: String(password || ''),
      });
      setPersistentSessionCookie(res, result.token);
      res.json(result);
    } catch (e) {
      next(e);
    }
  });

  router.post('/auth/logout', (_req, res) => {
    clearSessionCookie(res);
    res.json({ ok: true });
  });

  router.get('/auth/me', requireAuth, (req, res) => {
    res.json({ user: req.user });
  });

  router.patch('/auth/profile', requireAuth, (req, res, next) => {
    try {
      const updated = container.authService.updateOwnProfile(req.user!.id, {
        name: req.body.name,
        gender: req.body.gender,
        telegramChatId: req.body.telegramChatId,
        notifyEmail:
          typeof req.body.notifyEmail === 'boolean' ? req.body.notifyEmail : undefined,
      });
      res.json({ user: updated });
    } catch (e) {
      next(e);
    }
  });

  router.post('/auth/change-password', requireAuth, async (req, res, next) => {
    try {
      await container.authService.changeOwnPassword(
        req.user!.id,
        String(req.body.currentPassword || ''),
        String(req.body.newPassword || '')
      );
      res.json({ ok: true });
    } catch (e) {
      next(e);
    }
  });

  // Invitation Projects & Standalone HTML Export
  router.get('/projects', requireAuth, (req, res, next) => {
    try {
      const items = container.projectService.listMyProjects(req.user!.id);
      res.json({ items });
    } catch (e) {
      next(e);
    }
  });

  router.get('/projects/:id', requireAuth, (req, res, next) => {
    try {
      const project = container.projectService.getProject(req.user!, Number(req.params.id));
      res.json({ project });
    } catch (e) {
      next(e);
    }
  });

  router.post('/projects', requireAuth, (req, res, next) => {
    try {
      const project = container.projectService.saveProject(req.user!, {
        id: req.body.id ? Number(req.body.id) : undefined,
        title: req.body.title,
        config: req.body.config,
      });
      res.json({ project });
    } catch (e) {
      next(e);
    }
  });

  router.delete('/projects/:id', requireAuth, (req, res, next) => {
    try {
      container.projectService.deleteProject(req.user!, Number(req.params.id));
      res.json({ ok: true });
    } catch (e) {
      next(e);
    }
  });

  router.post('/projects/export-html', requireAuth, (req, res, next) => {
    try {
      const out = container.projectService.exportStandaloneHtml(req.user!, {
        projectId: req.body.projectId ? Number(req.body.projectId) : undefined,
        config: req.body.config,
      });
      res.json(out);
    } catch (e) {
      next(e);
    }
  });

  // =========================================================================
  // SHARE LINKS, RESPONSES & ANALYTICS
  // =========================================================================
  router.post('/projects/:id/share', requireAuth, (req, res, next) => {
    try {
      const project = container.shareService.ensureShare(req.user!, Number(req.params.id));
      res.json({ project });
    } catch (e) {
      next(e);
    }
  });

  router.patch('/projects/:id/share', requireAuth, (req, res, next) => {
    try {
      const project = container.shareService.updateShareSettings(
        req.user!,
        Number(req.params.id),
        {
          dateAt: req.body.dateAt,
          dateLocation: req.body.dateLocation,
        }
      );
      res.json({ project });
    } catch (e) {
      next(e);
    }
  });

  router.get('/projects/:id/stats', requireAuth, (req, res, next) => {
    try {
      const stats = container.shareService.getStats(req.user!, Number(req.params.id));
      res.json({ stats });
    } catch (e) {
      next(e);
    }
  });

  // Public response submission from the shared invitation page
  router.post('/public/invitations/:slug/respond', async (req, res, next) => {
    try {
      const out = await container.shareService.submitPublicResponse(
        String(req.params.slug),
        req.body?.answers
      );
      res.json(out);
    } catch (e) {
      next(e);
    }
  });

  // =========================================================================
  // NOTIFICATIONS & REMINDERS
  // =========================================================================
  router.get('/notifications', requireAuth, (req, res, next) => {
    try {
      res.json(container.notificationService.listForUser(req.user!.id));
    } catch (e) {
      next(e);
    }
  });

  router.post('/notifications/read-all', requireAuth, (req, res, next) => {
    try {
      container.notificationService.markAllRead(req.user!.id);
      res.json({ ok: true });
    } catch (e) {
      next(e);
    }
  });

  const runReminders = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const cronSecret = process.env.CRON_SECRET?.trim();
      if (cronSecret && req.headers.authorization !== `Bearer ${cronSecret}`) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }
      const result = await container.shareService.dispatchDueReminders();
      res.json({ ok: true, ...result });
    } catch (e) {
      next(e);
    }
  };
  router.get('/cron/reminders', runReminders);
  router.post('/cron/reminders', runReminders);

  // =========================================================================
  // ADMIN & SUPER ADMIN ROUTES (User Management, Stats, Presets)
  // =========================================================================
  router.get('/admin/stats', requireAuth, requireAdminOrSuper, (_req, res, next) => {
    try {
      res.json(container.adminService.getDashboardStats());
    } catch (e) {
      next(e);
    }
  });

  router.get('/admin/users', requireAuth, requireAdminOrSuper, (req, res, next) => {
    try {
      const result = container.adminService.listUsers({
        search: req.query.search ? String(req.query.search) : undefined,
        role: (req.query.role as UserRole | 'all') || 'all',
        status: (req.query.status as UserStatus | 'all') || 'all',
        gender: (req.query.gender as Gender | 'all') || 'all',
        page: Number(req.query.page || 1),
        pageSize: Number(req.query.pageSize || 15),
      });
      res.json(result);
    } catch (e) {
      next(e);
    }
  });

  router.patch(
    '/admin/users/:id/status',
    requireAuth,
    requireAdminOrSuper,
    (req, res, next) => {
      try {
        const user = container.adminService.setUserStatus(
          req.user!,
          Number(req.params.id),
          req.body.status as UserStatus
        );
        res.json({ user });
      } catch (e) {
        next(e);
      }
    }
  );

  router.post(
    '/admin/users/:id/reset-password',
    requireAuth,
    requireAdminOrSuper,
    async (req, res, next) => {
      try {
        await container.adminService.resetUserPassword(
          req.user!,
          Number(req.params.id),
          String(req.body.newPassword || '')
        );
        res.json({ ok: true });
      } catch (e) {
        next(e);
      }
    }
  );

  router.get('/admin/projects', requireAuth, requireAdminOrSuper, (req, res, next) => {
    try {
      const result = container.adminService.listAllProjects(
        Number(req.query.page || 1),
        Number(req.query.pageSize || 12),
        req.query.search ? String(req.query.search) : undefined
      );
      res.json(result);
    } catch (e) {
      next(e);
    }
  });

  router.get('/admin/presets', requireAuth, requireAdminOrSuper, (_req, res, next) => {
    try {
      res.json({ items: container.catalogService.listAllPresetsForAdmin() });
    } catch (e) {
      next(e);
    }
  });

  router.post('/admin/presets', requireAuth, requireAdminOrSuper, (req, res, next) => {
    try {
      const preset = container.catalogService.createPreset(req.user!, req.body);
      res.status(201).json({ preset });
    } catch (e) {
      next(e);
    }
  });

  router.patch('/admin/presets/:id', requireAuth, requireAdminOrSuper, (req, res, next) => {
    try {
      const preset = container.catalogService.updatePreset(
        req.user!,
        Number(req.params.id),
        req.body
      );
      res.json({ preset });
    } catch (e) {
      next(e);
    }
  });

  router.delete('/admin/presets/:id', requireAuth, requireAdminOrSuper, (req, res, next) => {
    try {
      container.catalogService.deletePreset(req.user!, Number(req.params.id));
      res.json({ ok: true });
    } catch (e) {
      next(e);
    }
  });

  // =========================================================================
  // SUPER ADMIN 100% CAPABILITY EXCLUSIVE ROUTES
  // =========================================================================
  router.post('/super-admin/users', requireAuth, requireSuperOnly, async (req, res, next) => {
    try {
      const user = await container.adminService.createAccountBySuperAdmin(req.user!, req.body);
      res.status(201).json({ user });
    } catch (e) {
      next(e);
    }
  });

  router.patch(
    '/super-admin/users/:id/role',
    requireAuth,
    requireSuperOnly,
    (req, res, next) => {
      try {
        const user = container.adminService.changeUserRole(
          req.user!,
          Number(req.params.id),
          req.body.role as UserRole
        );
        res.json({ user });
      } catch (e) {
        next(e);
      }
    }
  );

  router.delete(
    '/super-admin/users/:id',
    requireAuth,
    requireSuperOnly,
    (req, res, next) => {
      try {
        container.adminService.deleteUserPermanently(req.user!, Number(req.params.id));
        res.json({ ok: true });
      } catch (e) {
        next(e);
      }
    }
  );

  router.get('/super-admin/themes', requireAuth, requireSuperOnly, (req, res, next) => {
    try {
      res.json({ items: container.adminService.listAllThemes(req.user!) });
    } catch (e) {
      next(e);
    }
  });

  router.patch(
    '/super-admin/themes/:themeId',
    requireAuth,
    requireSuperOnly,
    (req, res, next) => {
      try {
        const items = container.adminService.toggleThemeActive(
          req.user!,
          req.params.themeId,
          Boolean(req.body.isActive)
        );
        res.json({ items });
      } catch (e) {
        next(e);
      }
    }
  );

  router.get('/super-admin/settings', requireAuth, requireSuperOnly, (req, res, next) => {
    try {
      res.json({ settings: container.adminService.getSystemSettings(req.user!) });
    } catch (e) {
      next(e);
    }
  });

  router.put('/super-admin/settings', requireAuth, requireSuperOnly, (req, res, next) => {
    try {
      const settings = container.adminService.updateSystemSettings(req.user!, req.body);
      res.json({ settings });
    } catch (e) {
      next(e);
    }
  });

  router.get('/super-admin/audit-logs', requireAuth, requireSuperOnly, (req, res, next) => {
    try {
      const logs = container.adminService.getAuditLogs(
        req.user!,
        Number(req.query.page || 1),
        Number(req.query.pageSize || 25)
      );
      res.json(logs);
    } catch (e) {
      next(e);
    }
  });

  router.get('/super-admin/export-users-csv', requireAuth, requireSuperOnly, (req, res, next) => {
    try {
      const csv = container.adminService.exportUsersCsv(req.user!);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="users_export.csv"');
      res.send(csv);
    } catch (e) {
      next(e);
    }
  });

  return router;
}
