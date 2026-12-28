import { useCallback, useState } from 'react';
import { CoverBackdrop } from './components/CoverBackdrop';
import { CoverScreen } from './components/CoverScreen';
import { HelpDialog } from './components/HelpDialog';

export default function App() {
  const [helpOpen, setHelpOpen] = useState(false);
  const openHelp = useCallback(() => setHelpOpen(true), []);
  const closeHelp = useCallback(() => setHelpOpen(false), []);

  return (
    <div className="app-shell">
      <CoverBackdrop />
      <div className="app-shell__wash" aria-hidden="true" />
      <div className="app-shell__content" aria-hidden={helpOpen} inert={helpOpen}>
        <CoverScreen onOpenHelp={openHelp} />
      </div>
      {helpOpen ? <HelpDialog onClose={closeHelp} /> : null}
    </div>
  );
}
