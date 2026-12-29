import './styles.css';
import { createApp } from './ui/app';

createApp(document.getElementById('app')!);

// Only in builds: a service worker would fight the dev server's hot reload.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => void navigator.serviceWorker.register('./sw.js'));
}
