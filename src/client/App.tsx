import React, { useEffect, useState } from 'react';
import { Heart } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AuthView } from './components/AuthView';
import { Navbar, type ActiveTab } from './components/Navbar';
import { StudioBuilder } from './components/StudioBuilder';
import { MyProjectsView } from './components/MyProjectsView';
import { AdminPanelView } from './components/AdminPanelView';
import { SuperAdminPanelView } from './components/SuperAdminPanelView';
import { createDefaultInvitationConfig } from '../shared/presets/defaultPresets';
import type {
  InvitationConfig,
  InvitationProjectDTO,
  UserDTO,
} from '../shared/types/domain';

const draftStorageKey = (userId: number) => `letsdate_draft_v1_${userId}`;

function createFreshDraft(user: UserDTO | null): { title: string; config: InvitationConfig } {
  const firstName = user?.name?.trim().split(/\s+/)[0] || '';
  return {
    title: 'دعوت‌نامه جدید من',
    config: {
      ...createDefaultInvitationConfig('fa', 'other', firstName, ''),
      language: 'fa',
      textAlign: 'center',
    },
  };
}

const AppShell: React.FC = () => {
  const { user, loading } = useAuth();
  const [activeTab, setActiveTab] = useState<ActiveTab>('studio');
  const [activeProjectId, setActiveProjectId] = useState<number | null>(null);
  const [projectTitle, setProjectTitle] = useState('دعوت‌نامه جدید من');
  const [config, setConfig] = useState<InvitationConfig>(() =>
    createDefaultInvitationConfig('fa', 'male', '', '')
  );
  const [hydratedUserId, setHydratedUserId] = useState<number | null>(null);

  // Restore the user's last unsaved draft (or start a fresh one) when they sign in.
  useEffect(() => {
    if (!user) {
      setHydratedUserId(null);
      return;
    }

    let restored = false;
    try {
      const raw = localStorage.getItem(draftStorageKey(user.id));
      if (raw) {
        const draft = JSON.parse(raw) as {
          activeProjectId?: unknown;
          projectTitle?: unknown;
          config?: Partial<InvitationConfig>;
        };
        if (
          draft &&
          draft.config &&
          typeof draft.config === 'object' &&
          typeof draft.config.themeId === 'string' &&
          (!draft.config.language || draft.config.language === 'fa')
        ) {
          const fresh = createFreshDraft(user);
          setActiveProjectId(
            typeof draft.activeProjectId === 'number' ? draft.activeProjectId : null
          );
          setProjectTitle(
            typeof draft.projectTitle === 'string' && draft.projectTitle.trim()
              ? draft.projectTitle
              : fresh.title
          );
          setConfig({ ...fresh.config, ...(draft.config as InvitationConfig) });
          restored = true;
        }
      }
    } catch {
      restored = false;
    }

    if (!restored) {
      const fresh = createFreshDraft(user);
      setActiveProjectId(null);
      setProjectTitle(fresh.title);
      setConfig(fresh.config);
    }
    setHydratedUserId(user.id);
  }, [user?.id]);

  // Auto-save draft in this browser so a refresh never loses the user's work.
  useEffect(() => {
    if (!user || hydratedUserId !== user.id) return;
    try {
      localStorage.setItem(
        draftStorageKey(user.id),
        JSON.stringify({ activeProjectId, projectTitle, config })
      );
    } catch {
      // ignore storage errors
    }
  }, [user, hydratedUserId, activeProjectId, projectTitle, config]);

  if (loading || (user && hydratedUserId !== user.id)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-sand-50">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-burgundy text-sand-50 flex items-center justify-center mx-auto animate-pulse shadow-lg">
            <Heart className="w-6 h-6 fill-sand-50" />
          </div>
          <div className="text-sm font-extrabold text-burgundy">در حال آماده‌سازی LetsDate...</div>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthView />;
  }

  const handleResetToNewDraft = () => {
    const fresh = createFreshDraft(user);
    setActiveProjectId(null);
    setProjectTitle(fresh.title);
    setConfig(fresh.config);
    setActiveTab('studio');
  };

  const handleOpenProjectInStudio = (proj: InvitationProjectDTO) => {
    setActiveProjectId(proj.id);
    setProjectTitle(proj.title);
    setConfig(proj.config);
    setActiveTab('studio');
  };

  const handleProjectSaved = (saved: InvitationProjectDTO) => {
    setActiveProjectId(saved.id);
    setProjectTitle(saved.title);
  };

  return (
    <div className="min-h-screen flex flex-col bg-sand-50">
      <Navbar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onNewInvitation={handleResetToNewDraft}
      />

      <main className="flex-1">
        {activeTab === 'studio' && (
          <StudioBuilder
            activeProjectId={activeProjectId}
            projectTitle={projectTitle}
            config={config}
            onChangeConfig={setConfig}
            onChangeTitle={setProjectTitle}
            onProjectSaved={handleProjectSaved}
          />
        )}

        {activeTab === 'projects' && (
          <MyProjectsView
            onOpenProject={handleOpenProjectInStudio}
            onCreateNew={handleResetToNewDraft}
          />
        )}

        {activeTab === 'admin' &&
          (user.role === 'admin' || user.role === 'super_admin') && <AdminPanelView />}

        {activeTab === 'super_admin' && user.role === 'super_admin' && (
          <SuperAdminPanelView />
        )}
      </main>
    </div>
  );
};

export const App: React.FC = () => (
  <AuthProvider>
    <AppShell />
  </AuthProvider>
);
export default App;
