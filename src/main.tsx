import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './interface/app.tsx';
import './interface/estilos.css';

const raiz = document.getElementById('root');
if (!raiz) throw new Error('Área principal do Studio indisponível.');
createRoot(raiz).render(<StrictMode><App /></StrictMode>);
