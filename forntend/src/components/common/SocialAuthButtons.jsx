import { useState, useEffect, useRef } from 'react';
import useAuth from '../../hooks/useAuth.js';
import ErrorMessage from './ErrorMessage.jsx';
import Button from './Button.jsx';
import { ExternalLink, X, AlertTriangle, ShieldCheck } from 'lucide-react';

export default function SocialAuthButtons({ onSuccess, onError }) {
  const { googleLogin } = useAuth();
  const [loading, setLoading] = useState(false);
  const [modal, setModal] = useState(null); // 'google_setup' | 'apple_notice' | null
  const googleBtnRef = useRef(null);

  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

  useEffect(() => {
    if (!googleClientId) return;

    // Check if Google script is loaded
    const checkGoogle = () => {
      if (window.google?.accounts?.id && googleBtnRef.current) {
        try {
          window.google.accounts.id.initialize({
            client_id: googleClientId,
            callback: handleGoogleCredentialResponse,
            auto_select: false,
            cancel_on_tap_outside: true,
          });

          window.google.accounts.id.renderButton(googleBtnRef.current, {
            type: 'standard',
            theme: 'outline',
            size: 'large',
            text: 'continue_with',
            shape: 'rectangular',
            width: googleBtnRef.current.offsetWidth || 380,
          });
        } catch (e) {
          console.warn('[google-auth] Failed to initialize Google button:', e);
        }
      } else {
        setTimeout(checkGoogle, 300);
      }
    };

    checkGoogle();
  }, [googleClientId]);

  const handleGoogleCredentialResponse = async (response) => {
    if (!response?.credential) {
      if (onError) onError('No credential received from Google.');
      return;
    }
    setLoading(true);
    try {
      const user = await googleLogin(response.credential);
      if (onSuccess) onSuccess(user);
    } catch (err) {
      if (onError) onError(err.message || 'Google verification failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleClick = () => {
    if (googleClientId) {
      if (window.google?.accounts?.id) {
        window.google.accounts.id.prompt();
      } else {
        if (onError) onError('Google Identity service is loading. Please wait a moment.');
      }
    } else {
      setModal('google_setup');
    }
  };

  const handleAppleClick = () => {
    setModal('apple_notice');
  };

  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', width: '100%' }}>
        {/* If Google Client ID is configured, render Google's official button */}
        {googleClientId ? (
          <div ref={googleBtnRef} style={{ width: '100%', minHeight: '44px', display: 'flex', justifyContent: 'center' }}></div>
        ) : (
          <button
            type="button"
            onClick={handleGoogleClick}
            disabled={loading}
            style={socialButtonStyle}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" style={{ minWidth: '20px' }}>
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
            </svg>
            <span>{loading ? 'Verifying with Google...' : 'Continue with Google'}</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleAppleClick}
          disabled={loading}
          style={{ ...socialButtonStyle, backgroundColor: '#000000', color: 'white', border: 'none' }}
        >
          <svg width="20" height="20" fill="currentColor" viewBox="0 0 24 24" style={{ minWidth: '20px' }}>
            <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 4.17c.66-.81 1.11-1.93.99-3.06-.96.04-2.13.64-2.82 1.45-.6.7-1.13 1.84-.99 2.94.1.08.2.12.31.12.91 0 2.03-.59 2.51-1.45z"/>
          </svg>
          <span>Continue with Apple ID</span>
        </button>
      </div>

      {/* Google Setup Guidance Modal (Shown when Client ID not set) */}
      {modal === 'google_setup' && (
        <div style={modalOverlayStyle}>
          <div style={modalContentStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--teal-dark)' }}>
                <ShieldCheck size={22} color="var(--teal-strong)" />
                <h3 style={{ margin: 0, fontSize: '1.2rem' }}>Real Google OAuth Setup</h3>
              </div>
              <button
                type="button"
                onClick={() => setModal(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted)' }}
              >
                <X size={20} />
              </button>
            </div>

            <p style={{ fontSize: '0.9rem', color: 'var(--text)', lineHeight: 1.5, margin: '0 0 1rem' }}>
              To allow users to log in directly with their <strong>real Gmail / Google accounts</strong>, your application needs a Google Cloud OAuth Client ID.
            </p>

            <div style={{ background: '#F8FAFC', border: '1px solid var(--line)', borderRadius: 'var(--r-sm)', padding: '1rem', fontSize: '0.85rem', marginBottom: '1rem' }}>
              <strong>How to connect Google Cloud (3 simple steps):</strong>
              <ol style={{ margin: '0.5rem 0 0', paddingLeft: '1.25rem', lineHeight: 1.6 }}>
                <li>Go to <a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--teal-strong)', textDecoration: 'underline' }}>Google Cloud Console</a> & create an OAuth 2.0 Client ID (Web Application).</li>
                <li>Add authorized JavaScript origin: <code style={{ background: '#E2E8F0', padding: '1px 4px', borderRadius: '3px' }}>http://localhost:5173</code></li>
                <li>Add your Client ID in <code style={{ background: '#E2E8F0', padding: '1px 4px', borderRadius: '3px' }}>frontend/.env</code> as:
                  <div style={{ background: '#1E293B', color: '#38BDF8', padding: '0.5rem', borderRadius: '4px', marginTop: '0.35rem', fontFamily: 'monospace' }}>
                    VITE_GOOGLE_CLIENT_ID=your-id.apps.googleusercontent.com
                  </div>
                </li>
              </ol>
            </div>

            <p style={{ fontSize: '0.88rem', color: 'var(--muted)', margin: '0 0 1.25rem' }}>
              In the meantime, you can create a real, fully-functional account with your own email and password using the form!
            </p>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <Button type="button" variant="primary" size="sm" onClick={() => setModal(null)}>
                Got it, Use Email Form
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Apple Notice Modal */}
      {modal === 'apple_notice' && (
        <div style={modalOverlayStyle}>
          <div style={modalContentStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#1E293B' }}>
                <AlertTriangle size={22} color="var(--warn)" />
                <h3 style={{ margin: 0, fontSize: '1.2rem' }}>Apple ID Configuration Required</h3>
              </div>
              <button
                type="button"
                onClick={() => setModal(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted)' }}
              >
                <X size={20} />
              </button>
            </div>

            <p style={{ fontSize: '0.9rem', color: 'var(--text)', lineHeight: 1.5, margin: '0 0 1rem' }}>
              Sign in with Apple on the web requires an active paid Apple Developer Account, a verified domain certificate, and a Services ID.
            </p>
            <p style={{ fontSize: '0.88rem', color: 'var(--muted)', margin: '0 0 1.25rem' }}>
              Please use <strong>Google Sign-In</strong> or register directly with your actual email address.
            </p>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <Button type="button" variant="primary" size="sm" onClick={() => setModal(null)}>
                Understood
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

const socialButtonStyle = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '12px',
  padding: '11px',
  fontSize: '0.95rem',
  fontWeight: '600',
  borderRadius: 'var(--r-sm)',
  border: '1.5px solid var(--line)',
  backgroundColor: '#fff',
  cursor: 'pointer',
  transition: 'background 0.15s, opacity 0.15s',
  width: '100%',
};

const modalOverlayStyle = {
  position: 'fixed',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  background: 'rgba(0, 0, 0, 0.45)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '1rem',
  zIndex: 1000,
};

const modalContentStyle = {
  background: '#fff',
  borderRadius: 'var(--r-md)',
  padding: '1.75rem',
  maxWidth: '480px',
  width: '100%',
  boxShadow: '0 20px 40px rgba(0, 0, 0, 0.2)',
  position: 'relative',
};
