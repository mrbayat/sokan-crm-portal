import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@/app/styles/index.css';
import App from './App.tsx';

async function enableMocking(): Promise<void> {
  const shouldEnableMocks =
    import.meta.env.VITE_ENABLE_MOCKS === 'true' ||
    (import.meta.env.DEV && import.meta.env.VITE_ENABLE_MOCKS !== 'false');

  if (!shouldEnableMocks) {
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
