import { StrictMode, useState } from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import SplashScreen from './SplashScreen';
import { AuthProvider } from './auth/AuthContext';
import './styles.css';

function Root() {
  const [showSplash, setShowSplash] = useState(true);

  return (
    <>
      <AuthProvider>
        <App />
      </AuthProvider>
      {showSplash && <SplashScreen onFinished={() => setShowSplash(false)} />}
    </>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <StrictMode><Root /></StrictMode>
);
