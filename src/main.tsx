import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { arcadeAudio } from './game/audio.ts';
import './index.css';

arcadeAudio.installAutoUnlock();

createRoot(document.getElementById('root')!).render(<App />);
