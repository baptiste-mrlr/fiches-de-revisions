import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import rawIndex from './generated/content-index.json';
import type { ContentIndex } from './types';
import { useProgress } from './lib/storage';
import { Layout } from './components/Layout';
import { DashboardPage } from './pages/DashboardPage';
import { MatierePage } from './pages/MatierePage';
import { FichePage } from './pages/FichePage';

const contentIndex = rawIndex as ContentIndex;

export function App() {
  const {
    progress,
    getFicheStatus,
    setFicheStatus,
    recordQcmScore,
    setFlashcardStatus,
    exportProgressJson,
    importProgressJson,
  } = useProgress();

  return (
    <HashRouter>
      <Layout fiches={contentIndex.fiches} matieres={contentIndex.matieres}>
        <Routes>
          <Route
            path="/"
            element={
              <DashboardPage
                index={contentIndex}
                getFicheStatus={getFicheStatus}
                onExportProgress={exportProgressJson}
                onImportProgress={importProgressJson}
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
              />
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </HashRouter>
  );
}

export default App;
