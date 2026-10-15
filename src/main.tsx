import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/noto-sans-thai';
import './index.css';
import App from './ui/App';

if (import.meta.env.DEV) {
  const theme = new URLSearchParams(window.location.search).get('theme');
  if (theme) document.documentElement.dataset.theme = theme;
}

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
