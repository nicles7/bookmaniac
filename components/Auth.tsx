import React, { useState } from 'react';
import { supabase } from '../services/supabaseClient';
import { ArrowLeft, Mail, Lock, User, Phone, Globe, Loader2, AlertCircle, CheckCircle, KeyRound } from 'lucide-react';

interface AuthProps {
  onBack: () => void;
  onSuccess: () => void;
}

const COUNTRY_CODES = [
  { code: '+1', country: 'US/CA' },
  { code: '+44', country: 'UK' },
  { code: '+91', country: 'IN' },
  { code: '+61', country: 'AU' },
  { code: '+81', country: 'JP' },
  { code: '+49', country: 'DE' },
  { code: '+33', country: 'FR' },
  { code: '+86', country: 'CN' },
  { code: '+55', country: 'BR' },
  { code: '+7', country: 'RU' },
  { code: '+27', country: 'ZA' },
];

const GoogleIcon = () => (
  <svg className="w-5 h-5" viewBox="0 0 24 24">
    <path
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      fill="#4285F4"
    />
    <path
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      fill="#34A853"
    />
    <path
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.84z"
      fill="#FBBC05"
    />
    <path
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      fill="#EA4335"
    />
  </svg>
);

type AuthMode = 'login' | 'signup' | 'forgot_password';

const Auth: React.FC<AuthProps> = ({ onBack, onSuccess }) => {
  const [mode, setMode] = useState<AuthMode>('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phoneCode, setPhoneCode] = useState('+1');
  const [phoneNumber, setPhoneNumber] = useState('');

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        onSuccess();
      } else if (mode === 'signup') {
        // Trigger handles profile creation now
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName,
              // We can pass phone in metadata for trigger to pick up if needed, 
              // currently trigger expects it in raw_user_meta_data for simple proxy
              // adapting trigger might be needed if phone logic is complex, 
              // but standard user_metadata works.
            }
          }
        });

        if (signUpError) throw signUpError;

        if (data.user && !data.session) {
          setSuccess("Account created! Please check your email to confirm your signup.");
          setLoading(false);
          return;
        }
        onSuccess();

      } else if (mode === 'forgot_password') {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin + '/reset-password', // Handled by app if route existed, or just generic link
        });
        if (error) throw error;
        setSuccess("Password reset link sent! Please check your email inbox.");
        setLoading(false);
      }

    } catch (err: any) {
      console.error(err);
      setError(err.message || 'An error occurred during authentication.');
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      setLoading(true);
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin
        }
      });
      if (error) throw error;
    } catch (err: any) {
      setError(err.message || 'Error signing in with Google');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fffdf0] flex items-center justify-center p-4 animate-[fadeIn_0.5s_ease-out]">
      <div className="bg-white/90 backdrop-blur-md w-full max-w-md p-8 rounded-3xl shadow-2xl border border-stone-100 relative overflow-hidden">

        {/* Background Decorations */}
        <div className="absolute top-[-20%] left-[-20%] w-40 h-40 bg-yellow-200 rounded-full blur-3xl opacity-30 pointer-events-none" />
        <div className="absolute bottom-[-20%] right-[-20%] w-40 h-40 bg-orange-200 rounded-full blur-3xl opacity-30 pointer-events-none" />

        <button onClick={onBack} className="absolute top-6 left-6 text-stone-400 hover:text-stone-800 transition">
          <ArrowLeft size={20} />
        </button>

        <div className="text-center mb-6 mt-4">
          <h2 className="text-3xl font-serif font-bold text-stone-900 mb-2">
            {mode === 'login' ? 'Welcome Back' : mode === 'signup' ? 'Join Book Maniac' : 'Reset Password'}
          </h2>
          <p className="text-stone-500 text-sm">
            {mode === 'login' ? 'Log in to access your library.' :
              mode === 'signup' ? 'Create an account to start listening.' :
                'Enter your email to receive a reset link.'}
          </p>
        </div>

        {error && (
          <div className="mb-6 p-3 bg-red-50 text-red-600 text-sm rounded-xl flex items-center gap-2 border border-red-100">
            <AlertCircle size={16} className="shrink-0" /> <span className="flex-1">{error}</span>
          </div>
        )}

        {success && (
          <div className="mb-6 p-3 bg-green-50 text-green-600 text-sm rounded-xl flex items-center gap-2 border border-green-100">
            <CheckCircle size={16} className="shrink-0" /> <span className="flex-1">{success}</span>
          </div>
        )}

        {/* Google Login Button - Hide in Forgot Password mode */}
        {mode !== 'forgot_password' && (
          <button
            onClick={handleGoogleLogin}
            type="button"
            disabled={loading}
            className="w-full py-3 bg-white border border-stone-200 rounded-xl text-stone-700 font-semibold shadow-sm hover:bg-stone-50 hover:border-stone-300 transition-all flex items-center justify-center gap-3 mb-6"
          >
            {loading ? (
              <Loader2 size={20} className="animate-spin text-stone-400" />
            ) : (
              <>
                <GoogleIcon />
                <span>Sign in with Google</span>
              </>
            )}
          </button>
        )}

        {mode !== 'forgot_password' && (
          <div className="flex items-center gap-4 mb-6">
            <div className="h-px bg-stone-200 flex-1"></div>
            <span className="text-xs text-stone-400 font-medium uppercase tracking-wider">Or continue with email</span>
            <div className="h-px bg-stone-200 flex-1"></div>
          </div>
        )}

        <form onSubmit={handleAuth} className="space-y-4">

          {mode === 'signup' && (
            <div className="space-y-4">
              {/* Full Name */}
              <div className="relative">
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400">
                  <User size={18} />
                </div>
                <input
                  type="text"
                  placeholder="Full Name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-amber-400 outline-none transition text-stone-800"
                />
              </div>

              {/* Phone Number Group */}
              <div className="flex gap-2">
                <div className="relative w-28">
                  <div className="absolute left-2 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none">
                    <Globe size={16} />
                  </div>
                  <select
                    value={phoneCode}
                    onChange={(e) => setPhoneCode(e.target.value)}
                    className="w-full pl-8 pr-2 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-amber-400 outline-none transition text-stone-800 text-sm appearance-none"
                  >
                    {COUNTRY_CODES.map(c => (
                      <option key={c.code} value={c.code}>{c.code} {c.country}</option>
                    ))}
                  </select>
                </div>
                <div className="relative flex-1">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400">
                    <Phone size={18} />
                  </div>
                  <input
                    type="tel"
                    placeholder="Phone (Optional)"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-amber-400 outline-none transition text-stone-800"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Email */}
          <div className="relative">
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400">
              <Mail size={18} />
            </div>
            <input
              type="email"
              placeholder="Email Address"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-amber-400 outline-none transition text-stone-800"
            />
          </div>

          {/* Password - Hide in Forgot Password mode */}
          {mode !== 'forgot_password' && (
            <div className="relative">
              <div className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400">
                <Lock size={18} />
              </div>
              <input
                type="password"
                placeholder="Password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-amber-400 outline-none transition text-stone-800"
              />
            </div>
          )}

          {/* Forgot Password Link - Only in Login mode */}
          {mode === 'login' && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setMode('forgot_password');
                  setError(null);
                  setSuccess(null);
                }}
                className="text-xs font-semibold text-stone-500 hover:text-amber-600 transition"
              >
                Forgot Password?
              </button>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-gradient-to-r from-amber-500 to-orange-600 text-white font-bold rounded-xl shadow-lg shadow-orange-500/30 hover:shadow-orange-500/50 hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2"
          >
            {loading ? (
              <Loader2 size={20} className="animate-spin" />
            ) : (
              mode === 'login' ? 'Log In' :
                mode === 'signup' ? 'Sign Up' :
                  'Send Reset Link'
            )}
          </button>
        </form>

        <div className="mt-6 text-center text-sm text-stone-500">
          {mode === 'login' ? (
            <>
              Don't have an account?{' '}
              <button onClick={() => { setMode('signup'); setError(null); }} className="text-amber-600 font-bold hover:underline">Sign Up</button>
            </>
          ) : mode === 'signup' ? (
            <>
              Already have an account?{' '}
              <button onClick={() => { setMode('login'); setError(null); }} className="text-amber-600 font-bold hover:underline">Log In</button>
            </>
          ) : (
            <button onClick={() => { setMode('login'); setError(null); }} className="text-amber-600 font-bold hover:underline flex items-center justify-center gap-1 mx-auto">
              <ArrowLeft size={16} /> Back to Log In
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default Auth;