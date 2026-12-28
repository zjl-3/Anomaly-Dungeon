import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles/base.css';
import './styles/cover.css';
import './styles/game.css';
import './styles/help.css';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('找不到应用挂载节点 #root');
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
