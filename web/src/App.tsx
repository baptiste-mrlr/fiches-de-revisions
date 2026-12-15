import { useState } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import rawIndex from './generated/content-index.json';
import type { ContentIndex, Fiche } from './types';
import { AuthProvider, useAuth } from './lib/auth';
import { useProgress } from './lib/storage';
import { useCloudFiches } from './lib/cloudFiches';
import { Layout } from './components/Layout';
import { AuthModal } from './components/AuthModal';
import { AdminEmailsModal } from './components/AdminEmailsModal';
import { FicheEditorModal, type EditorTab } from './components/FicheEditorModal';
import { DashboardPage } from './pages/DashboardPage';
import { MatierePage } from './pages/MatierePage';
import { FichePage } from './pages/FichePage';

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
    exportProgressJson,
    importProgressJson,
  } = useProgress(user);

  const {
    index: contentIndex,
    staticIds,
    saveFicheOverride,
    resetFicheToStatic,
    deleteFiche,
  } = useCloudFiches(baseContentIndex, isAdmin, user?.email);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [adminEmailsOpen, setAdminEmailsOpen] = useState(false);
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

  return (
    <HashRouter>
      <Layout
        fiches={contentIndex.fiches}
        matieres={contentIndex.matieres}
        syncState={syncState}
        onOpenAuth={() => setAuthModalOpen(true)}
        onOpenNewFiche={() => openNewFiche()}
        onOpenAdminEmails={() => setAdminEmailsOpen(true)}
      >
        <Routes>
          <Route
            path="/"
            element={
              <DashboardPage
                index={contentIndex}
                getFicheStatus={getFicheStatus}
                onExportProgress={exportProgressJson}
                onImportProgress={importProgressJson}
                isSignedIn={Boolean(user)}
                syncState={syncState}
                isAdmin={isAdmin}
                onOpenAuth={() => setAuthModalOpen(true)}
                onOpenNewFiche={() => openNewFiche()}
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
              />
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>

      <AuthModal open={authModalOpen} onClose={() => setAuthModalOpen(false)} />
      <AdminEmailsModal open={adminEmailsOpen} onClose={() => setAdminEmailsOpen(false)} />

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
