import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { isMocksEnabled } from '@/app/config/env';
import '@/app/styles/index.css';
import App from './App.tsx';

async function enableMocking(): Promise<void> {
  if (!isMocksEnabled) {
    return;
  }
  const { worker } = await import('@/test/browserWorker');
  await worker.start({
    onUnhandledRequest: 'bypass',
  });
}

void enableMocking().then(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
