import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { StoreProvider } from './store';
import { AuthProvider, useAuth } from './auth';
import { AuthScreen, HouseSetup } from './pages/Setup';
import './index.css';

/** Giriş yoksa giriş ekranı, ev yoksa ev kurma/katılma, ikisi de varsa uygulama */
function Gate() {
  const { session, loading } = useAuth();
  if (loading)
    return (
      <div className="center-screen">
        <div className="spinner" aria-label="Yükleniyor" />
      </div>
    );
  if (!session) return <AuthScreen />;
  const house = session.houses[0];
  if (!house) return <HouseSetup />;
  return (
    <StoreProvider key={house.id} houseId={house.id}>
      <App />
    </StoreProvider>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <Gate />
    </AuthProvider>
  </StrictMode>,
);
