import React, { useState, useEffect, useRef } from 'react';
import { supabase } from './supabaseClient';
import Dashboard from './Dashboard';
import LoginPage from './LoginPage';
import ForgotPasswordPage from './ForgotPasswordPage';
import RegisterPage from './RegisterPage';
import OtpVerificationPage from './OtpVerificationPage';
import ResetPasswordPage from './ResetPasswordPage';

type AppPage =
  | 'login'
  | 'register'
  | 'forgot-password'
  | 'otp-verify'
  | 'reset-password'
  | 'dashboard';

function App() {
  const [currentPage, setCurrentPage] = useState<AppPage>('login');
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [resetEmail, setResetEmail] = useState('');
  const [showLogoutMessage, setShowLogoutMessage] = useState(false);
  const [showLoginMessage, setShowLoginMessage] = useState(false);

  const [registerSuccessEmail, setRegisterSuccessEmail] = useState<string | null>(null);

  const skipAutoRedirect = useRef(false);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setShowLogoutMessage(true);
    setShowLoginMessage(false);
    setCurrentPage('login');
  };

  useEffect(() => {
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        setCurrentPage('dashboard');
      }
      setIsCheckingSession(false);
    };
    checkSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        if (!skipAutoRedirect.current) {
          setCurrentPage('dashboard');
        }
      } else if (currentPage === 'dashboard') {
        setCurrentPage('login');
      }
    });

    return () => subscription.unsubscribe();
  }, [currentPage]);

  if (isCheckingSession) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-5 font-poppins">
        <div className="relative w-16 h-16">
          <div className="absolute inset-0 rounded-full border-4 border-accent" />
          <div className="absolute inset-0 rounded-full border-4 border-t-secondary animate-spin" />
        </div>
        <div className="text-center">
          <p className="text-primary font-semibold text-lg">AQUOS</p>
          <p className="text-secondary text-sm mt-1">Memeriksa sesi login...</p>
        </div>
      </div>
    );
  }

  switch (currentPage) {
    case 'register':
      return (
        <RegisterPage
          onBack={() => setCurrentPage('login')}
          onRegisterSuccess={(email) => {
            setRegisterSuccessEmail(email);
            setCurrentPage('login');
          }}
        />
      );

    case 'forgot-password':
      return (
        <ForgotPasswordPage
          onBack={() => setCurrentPage('login')}
          onCodeSent={(email) => {
            setResetEmail(email);
            setCurrentPage('otp-verify');
          }}
        />
      );

    case 'otp-verify':
      return (
        <OtpVerificationPage
          email={resetEmail}
          onBack={() => setCurrentPage('forgot-password')}
          onVerified={() => setCurrentPage('reset-password')}
        />
      );

    case 'reset-password':
      return (
        <ResetPasswordPage
          onSuccess={() => {
            setResetEmail('');
            setCurrentPage('login');
          }}
        />
      );

    case 'dashboard':
      return <Dashboard onLogout={handleLogout} />;

    default:
      return (
        <LoginPage
          showLogoutMessage={showLogoutMessage}
          registerSuccessEmail={registerSuccessEmail}
          onClearRegisterSuccess={() => setRegisterSuccessEmail(null)}
          onLoginSuccess={() => {
            setShowLogoutMessage(false);
            setShowLoginMessage(true);
            skipAutoRedirect.current = false;
            setCurrentPage('dashboard');
          }}
          onForgotPassword={() => setCurrentPage('forgot-password')}
          onRegister={() => setCurrentPage('register')}
        />
      );
  }
}

export default App;