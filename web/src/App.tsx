import { useState } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import rawIndex from './generated/content-index.json';
import type { ContentIndex, Fiche } from './types';
import { AuthProvider, useAuth } from './lib/auth';
import { useProgress } from './lib/storage';
import { useCloudFiches } from './lib/cloudFiches';
import { usePwaInstall } from './lib/pwa';
import { useRecentFiche } from './lib/recentFiche';
import { Layout } from './components/Layout';
import { AuthModal } from './components/AuthModal';
import { AdminEmailsModal } from './components/AdminEmailsModal';
import { InstallAppModal } from './components/InstallAppModal';
import { FicheEditorModal, type EditorTab } from './components/FicheEditorModal';
import { DashboardPage } from './pages/DashboardPage';
import { MatierePage } from './pages/MatierePage';
import { FichePage } from './pages/FichePage';
import { ProfilePage } from './pages/ProfilePage';
import { GlossaryPage } from './pages/GlossaryPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

const baseContentIndex = rawIndex as ContentIndex;

function AppShell() {
  const { user, isAdmin } = useAuth();
  const {
    progress,
    syncState,
    getFicheStatus,
    setFicheStatus,
    recordQcmScore,
    setFlashcardStatus,
    updateProfileInfo,
    recordStudyActivity,
    toggleFavorite,
    updatePreferences,
    setMatiereExamDate,
    markNewsSeen,
    exportProgressJson,
    importProgressJson,
    resetProgress,
  } = useProgress(user);

  const {
    index: contentIndex,
    staticIds,
    saveFicheOverride,
    resetFicheToStatic,
    deleteFiche,
  } = useCloudFiches(baseContentIndex, isAdmin, user?.email);

  const { lastVisitedFiche, fallbackResumeFiche } = useRecentFiche(contentIndex, getFicheStatus);

  const {
    canPromptInstall,
    isStandalone,
    isIos,
    isOnline,
    offlineCacheReady,
    updateAvailable,
    isUpdating,
    bannerDismissed,
    promptNativeInstall,
    applyAppUpdate,
    dismissBanner,
  } = usePwaInstall();

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [adminEmailsOpen, setAdminEmailsOpen] = useState(false);
  const [installModalOpen, setInstallModalOpen] = useState(false);
  const [editorState, setEditorState] = useState<{
    open: boolean;
    fiche: Fiche | null;
    defaultMatiereSlug?: string;
    initialTab?: EditorTab;
  }>({ open: false, fiche: null });

  const openNewFiche = (matiereSlug?: string) => {
    setEditorState({
      open: true,
      fiche: null,
      defaultMatiereSlug: matiereSlug,
      initialTab: 'infos',
    });
  };

  const openEditFiche = (fiche: Fiche, initialTab: EditorTab = 'cours') => {
    setEditorState({
      open: true,
      fiche,
      initialTab,
    });
  };

  const handleInstallClick = () => {
    if (canPromptInstall) {
      void promptNativeInstall().then((accepted) => {
        if (!accepted) setInstallModalOpen(true);
      });
    } else {
      setInstallModalOpen(true);
    }
  };

  return (
    <HashRouter>
      <Layout
        fiches={contentIndex.fiches}
        matieres={contentIndex.matieres}
        resumeFiche={fallbackResumeFiche}
        userProfile={progress.profile}
        preferences={progress.preferences}
        onUpdatePreferences={updatePreferences}
        lastSeenNewsAt={progress.lastSeenNewsAt}
        onMarkNewsSeen={markNewsSeen}
        syncState={syncState}
        isStandalone={isStandalone}
        isOnline={isOnline}
        offlineCacheReady={offlineCacheReady}
        updateAvailable={updateAvailable}
        isUpdating={isUpdating}
        onApplyAppUpdate={applyAppUpdate}
        onOpenAuth={() => setAuthModalOpen(true)}
        onOpenNewFiche={() => openNewFiche()}
        onOpenAdminEmails={() => setAdminEmailsOpen(true)}
        onOpenInstallApp={handleInstallClick}
      >
        <Routes>
          <Route
            path="/"
            element={
              <DashboardPage
                index={contentIndex}
                progress={progress}
                getFicheStatus={getFicheStatus}
                lastVisitedFiche={lastVisitedFiche}
                onSetMatiereExamDate={setMatiereExamDate}
                isSignedIn={Boolean(user)}
                displayName={user?.displayName}
                syncState={syncState}
                isAdmin={isAdmin}
                showInstallBanner={!isStandalone && !bannerDismissed}
                onOpenAuth={() => setAuthModalOpen(true)}
                onOpenNewFiche={() => openNewFiche()}
                onOpenInstallApp={handleInstallClick}
                onDismissInstallBanner={dismissBanner}
              />
            }
          />
          <Route
            path="/matiere/:matiereSlug"
            element={
              <MatierePage
                index={contentIndex}
                getFicheStatus={getFicheStatus}
                qcmScores={progress.qcmScores}
                isAdmin={isAdmin}
                onOpenNewFiche={(slug) => openNewFiche(slug)}
                favoriteFicheIds={progress.favorites?.fiches}
                examDatesByMatiere={progress.examDatesByMatiere}
              />
            }
          />
          <Route
            path="/matiere/:matiereSlug/:ficheSlug"
            element={
              <FichePage
                index={contentIndex}
                getFicheStatus={getFicheStatus}
                setFicheStatus={setFicheStatus}
                flashcardStatus={progress.flashcardStatus}
                setFlashcardStatus={setFlashcardStatus}
                qcmScores={progress.qcmScores}
                onRecordQcmScore={recordQcmScore}
                isAdmin={isAdmin}
                onEditFiche={openEditFiche}
                onOpenAuth={() => setAuthModalOpen(true)}
                onRecordStudyActivity={recordStudyActivity}
                favoriteFicheIds={progress.favorites?.fiches}
                favoriteCardIds={progress.favorites?.flashcards}
                favoriteQuestionIds={progress.favorites?.qcm}
                onToggleFavorite={toggleFavorite}
                targetGrade={progress.profile?.targetGrade}
                onUpdatePreferences={updatePreferences}
              />
            }
          />
          <Route path="/glossaire" element={<GlossaryPage index={contentIndex} />} />
          <Route
            path="/profil"
            element={
              <ProfilePage
                index={contentIndex}
                progress={progress}
                syncState={syncState}
                getFicheStatus={getFicheStatus}
                onUpdateProfile={updateProfileInfo}
                onToggleFavorite={toggleFavorite}
                onUpdatePreferences={updatePreferences}
                onSetMatiereExamDate={setMatiereExamDate}
                onExportProgress={exportProgressJson}
                onImportProgress={importProgressJson}
                onResetProgress={resetProgress}
                onOpenAuth={() => setAuthModalOpen(true)}
                onOpenNewFiche={() => openNewFiche()}
                onOpenAdminEmails={() => setAdminEmailsOpen(true)}
              />
            }
          />
          <Route
            path="/admin"
            element={
              <AdminDashboardPage
                index={contentIndex}
                staticIds={staticIds}
                onOpenAuth={() => setAuthModalOpen(true)}
                onOpenNewFiche={openNewFiche}
                onEditFiche={openEditFiche}
                onSaveFicheOverride={saveFicheOverride}
                onResetToStatic={resetFicheToStatic}
                onDeleteFiche={deleteFiche}
                onOpenAdminEmails={() => setAdminEmailsOpen(true)}
              />
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>

      <AuthModal open={authModalOpen} onClose={() => setAuthModalOpen(false)} />
      <AdminEmailsModal open={adminEmailsOpen} onClose={() => setAdminEmailsOpen(false)} />
      <InstallAppModal
        open={installModalOpen}
        onClose={() => setInstallModalOpen(false)}
        isIos={isIos}
        canPromptInstall={canPromptInstall}
        onPromptNative={promptNativeInstall}
      />

      {isAdmin ? (
        <FicheEditorModal
          open={editorState.open}
          matieres={contentIndex.matieres}
          initialFiche={editorState.fiche}
          defaultMatiereSlug={editorState.defaultMatiereSlug}
          initialTab={editorState.initialTab}
          isStaticOrigin={Boolean(editorState.fiche && staticIds.has(editorState.fiche.id))}
          onClose={() => setEditorState({ open: false, fiche: null })}
          onSave={saveFicheOverride}
          onResetToStatic={resetFicheToStatic}
          onDeleteFiche={deleteFiche}
        />
      ) : null}
    </HashRouter>
  );
}

export function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}

export default App;
