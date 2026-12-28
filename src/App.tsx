import { useCallback, useState } from 'react';
import { CoverScreen } from './components/CoverScreen';
import { GameScreen } from './components/GameScreen';
import { HelpDialog } from './components/HelpDialog';
import { gameAudio } from './game/audio';

export default function App() {
  const [view, setView] = useState<'cover' | 'game'>('cover');
  const [runId, setRunId] = useState(0);
  const [helpOpen, setHelpOpen] = useState(false);
  const openHelp = useCallback(() => setHelpOpen(true), []);
  const closeHelp = useCallback(() => setHelpOpen(false), []);
  const startGame = useCallback(() => {
    gameAudio.unlock();
    setRunId((current) => current + 1);
    setHelpOpen(false);
    setView('game');
  }, []);
  const returnToCover = useCallback(() => {
    setView('cover');
  }, []);
  const retry = useCallback(() => {
    gameAudio.unlock();
    setRunId((current) => current + 1);
  }, []);

  return (
    <div className="app-shell">
      <div
        className="app-shell__content"
        aria-hidden={view === 'cover' && helpOpen}
        inert={view === 'cover' && helpOpen}
      >
        {view === 'cover' ? (
          <CoverScreen onOpenHelp={openHelp} onStart={startGame} />
        ) : (
          <GameScreen key={runId} onExit={returnToCover} onRetry={retry} />
        )}
      </div>
      {view === 'cover' && helpOpen ? <HelpDialog onClose={closeHelp} /> : null}
    </div>
  );
}
