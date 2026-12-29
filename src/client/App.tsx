import React, { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AuthView } from './components/AuthView';
import { Navbar, type ActiveTab } from './components/Navbar';
import { StudioBuilder } from './components/StudioBuilder';
import { MyProjectsView } from './components/MyProjectsView';
import { AdminPanelView } from './components/AdminPanelView';
import { SuperAdminPanelView } from './components/SuperAdminPanelView';
import { createDefaultInvitationConfig } from '../shared/presets/defaultPresets';
import type { InvitationConfig, InvitationProjectDTO } from '../shared/types/domain';

const AppShell: React.FC = () => {
  const { user, loading } = useAuth();
  const [activeTab, setActiveTab] = useState<ActiveTab>('studio');
  const [activeProjectId, setActiveProjectId] = useState<number | null>(null);
  const [projectTitle, setProjectTitle] = useState('سورپرایز قرار عاشقانه ✨');
  const [config, setConfig] = useState<InvitationConfig>(() =>
    createDefaultInvitationConfig('fa', 'male', 'عرفان', 'نسیم')
  );

  // Sync user's name and gender into a fresh draft when user logs in
  useEffect(() => {
    if (user && activeProjectId === null) {
      setConfig((prev) => ({
        ...prev,
        senderGender: user.gender || prev.senderGender,
        senderName: user.name.split(' ')[0] || prev.senderName,
      }));
    }
  }, [user, activeProjectId]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-sand-50">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-burgundy text-sand-50 flex items-center justify-center mx-auto animate-pulse text-xl">
            ✨
          </div>
          <div className="text-sm font-extrabold text-burgundy">
            در حال بازیابی نشست پایدار شما...
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthView />;
  }

  const handleResetToNewDraft = () => {
    setActiveProjectId(null);
    setProjectTitle('دعوت‌نامه جدید من ✨');
    setConfig(
      createDefaultInvitationConfig(
        'fa',
        user.gender || 'male',
        user.name.split(' ')[0] || 'عرفان',
        'نسیم'
      )
    );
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
