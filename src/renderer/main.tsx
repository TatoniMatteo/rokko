import React from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles/controls.css';
import './styles/shell.css';
import './styles/pages.css';

const root = createRoot(document.getElementById('root')!);
if (import.meta.env.DEV && new URLSearchParams(location.search).has('components')) {
  void import('./components/ui/ComponentCatalog').then(({ default: ComponentCatalog }) => {
    root.render(<React.StrictMode><ComponentCatalog/></React.StrictMode>);
  });
} else {
  root.render(<React.StrictMode><App/></React.StrictMode>);
}
