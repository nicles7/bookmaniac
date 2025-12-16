import React, { useRef, useState } from 'react';
import { Upload, CheckCircle, Zap, BookOpen, User as UserIcon, LogOut } from 'lucide-react';
import { parseFile } from '../services/fileService';
import { Book as BookType } from '../types';
import { User } from '@supabase/supabase-js';
import Library from './Library';
import { supabase } from '../services/supabaseClient';

interface LandingPageProps {
  onBookLoaded: (book: BookType) => void;
  onNavigate: (view: 'home' | 'reader' | 'privacy' | 'terms' | 'donate' | 'login') => void;
  user: User | null;
}

// Custom Logo Component based on the new branding
const Logo = ({ className = "w-12 h-12" }: { className?: string }) => (
  <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <defs>
      <linearGradient id="goldGradient" x1="0" y1="0" x2="200" y2="200" gradientUnits="userSpaceOnUse">
        <stop offset="0.1" stopColor="#FCD34D" /> {/* amber-300 */}
        <stop offset="0.6" stopColor="#D97706" /> {/* amber-600 */}
        <stop offset="1.0" stopColor="#92400E" /> {/* amber-800 */}
      </linearGradient>
      <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="2" stdDeviation="2" floodOpacity="0.1" />
      </filter>
    </defs>

    <g filter="url(#shadow)">
      {/* Central Flame */}
      <path d="M100 135 C100 95 85 55 100 15 C115 55 100 95 100 135Z" fill="url(#goldGradient)" />
      {/* Left Flame */}
      <path d="M85 130 C75 100 45 80 55 45 C70 75 85 105 85 130Z" fill="url(#goldGradient)" />
      {/* Right Flame */}
      <path d="M115 130 C125 100 155 80 145 45 C130 75 115 105 115 130Z" fill="url(#goldGradient)" />
    </g>

    {/* Book Icon - Black Outline */}
    <g stroke="#1C1917" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path d="M25 135 Q 62 155 100 140 Q 138 155 175 135" />
      <path d="M25 135 L 20 155 Q 60 180 100 160 Q 140 180 180 155 L 175 135" strokeWidth="10" />
      <path d="M100 140 V 160" strokeWidth="8" />
    </g>
  </svg>
);

const LandingPage: React.FC<LandingPageProps> = ({ onBookLoaded, onNavigate, user }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleStartAction = () => {
    if (!user) {
      onNavigate('login');
    } else {
      fileInputRef.current?.click();
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!user) {
      onNavigate('login');
      return;
    }

    setIsProcessing(true);
    setError(null);
    try {
      const book = await parseFile(file);
      onBookLoaded(book);
    } catch (err) {
      console.error(err);
      setError("Could not parse file. Please ensure it is a valid text, PDF, or EPUB file.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  return (
    <div className="min-h-screen bg-[#fffdf0] text-stone-900 font-sans selection:bg-yellow-200 selection:text-yellow-900 overflow-x-hidden flex flex-col pb-20 animate-[fadeIn_0.5s_ease-out]">

      {/* Pineapple Ambient Background */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-20%] left-[20%] w-[70vw] h-[70vw] bg-yellow-300/20 rounded-full blur-[120px]" />
        <div className="absolute top-[40%] right-[-10%] w-[60vw] h-[60vw] bg-orange-300/20 rounded-full blur-[120px]" />
      </div>

      {/* Navigation */}
      <nav className="relative z-50 container mx-auto px-6 py-6 flex items-center justify-between">
        <div className="flex items-center gap-3 select-none cursor-default">
          <Logo className="w-14 h-14 drop-shadow-sm" />
          <div className="flex flex-col justify-center -space-y-1">
            <span className="font-serif font-bold text-2xl text-stone-900 tracking-widest leading-none">BOOK</span>
            <span className="font-serif font-medium text-2xl text-stone-900 tracking-[0.2em] leading-none">MANIAC</span>
          </div>
        </div>

        {/* Navigation links placeholder - Empty as requested */}
        <div className="hidden md:flex items-center gap-8 text-sm font-medium text-stone-600">
        </div>

        <div className="flex items-center gap-4">
          {user ? (
            <div className="flex items-center gap-3">
              <button onClick={() => onNavigate('profile')} className="hidden md:block text-sm font-semibold text-stone-600 hover:text-amber-600 transition">
                Hi, {user.user_metadata.full_name || user.email?.split('@')[0]}
              </button>
              <button
                onClick={handleLogout}
                className="bg-white text-stone-900 px-4 py-2 rounded-full text-sm font-bold shadow-sm border border-stone-200 hover:bg-stone-50 transition-all flex items-center gap-2"
              >
                <LogOut size={16} /> Logout
              </button>
              <button
                onClick={handleStartAction}
                className="bg-stone-900 text-white px-6 py-2.5 rounded-full text-sm font-bold shadow-xl hover:bg-stone-800 hover:scale-105 transition-all"
              >
                Start Reading
              </button>
            </div>
          ) : (
            <button
              onClick={() => onNavigate('login')}
              className="bg-stone-900 text-white px-6 py-2.5 rounded-full text-sm font-bold shadow-xl hover:bg-stone-800 hover:scale-105 transition-all flex items-center gap-2"
            >
              <UserIcon size={16} /> Log In
            </button>
          )}
        </div>
      </nav>

      {/* Main Content */}
      <main className="relative z-10 flex-1 flex flex-col">
        {user ? (
          <Library user={user} onBookSelect={onBookLoaded} />
        ) : (
          /* Hero Section for Guests */
          <div className="container mx-auto px-6 pt-12 md:pt-20 pb-20 flex flex-col items-center">
            <div className="max-w-5xl mx-auto text-center flex flex-col items-center">

              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-yellow-100 text-yellow-700 text-xs font-bold uppercase tracking-wider mb-8 border border-yellow-200">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-yellow-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-yellow-500"></span>
                </span>
                #1 Free Text to Speech Tool
              </div>

              <h1 className="text-5xl md:text-7xl font-extrabold text-stone-900 leading-[1.1] mb-8 font-serif tracking-tight">
                Turn PDF into <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-500 to-orange-600">Lifelike Speech.</span>
              </h1>

              <p className="text-xl text-stone-600 mb-10 leading-relaxed max-w-2xl mx-auto font-medium">
                The easiest way to <strong>listen to your documents</strong> online. Upload any PDF, EPUB, or text file and listen with natural, lifelike speech.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16 w-full max-w-md sm:max-w-none">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept=".txt,.pdf,.epub"
                  className="hidden"
                />

                <button
                  onClick={handleStartAction}
                  disabled={isProcessing}
                  className="w-full sm:w-auto px-10 py-5 bg-gradient-to-r from-yellow-500 to-orange-500 text-white rounded-2xl font-bold text-lg shadow-xl shadow-orange-500/30 hover:shadow-2xl hover:shadow-orange-500/40 hover:-translate-y-1 transition-all flex items-center justify-center gap-3"
                  aria-label="Upload file to listen to your book"
                >
                  {isProcessing ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Converting...
                    </>
                  ) : (
                    <>
                      <Upload size={24} />
                      Listen to PDF
                    </>
                  )}
                </button>
              </div>

              {!user && (
                <p className="text-stone-400 text-sm -mt-10 mb-10">
                  * Login required to upload files.
                </p>
              )}

              {error && (
                <div className="mb-8 p-4 bg-red-50 text-red-600 rounded-xl text-sm font-medium border border-red-100 flex items-center gap-2 justify-center max-w-lg mx-auto">
                  <Zap size={16} /> {error}
                </div>
              )}

              {/* Book Image Showcase */}
              <div className="relative w-full max-w-4xl mt-4 perspective-1500 group">
                {/* Decorative glow behind the image */}
                <div className="absolute inset-0 bg-gradient-to-t from-orange-200 to-yellow-100 blur-3xl opacity-50 -z-10 rounded-full transform translate-y-20 scale-90"></div>

                <div className="relative transform transition-transform duration-700 hover:scale-[1.02] hover:-rotate-1">
                  <img
                    src="https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?q=80&w=2000&auto=format&fit=crop"
                    alt="Listen to your PDF - Open book on a wooden table"
                    className="rounded-3xl shadow-2xl border-4 border-white/50 w-full object-cover h-[300px] md:h-[450px]"
                  />

                  {/* Floating Badge */}
                  <div className="absolute -bottom-6 -right-6 md:bottom-10 md:-right-10 bg-white p-4 rounded-2xl shadow-xl border border-stone-100 flex items-center gap-3 animate-bounce-slow">
                    <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center text-green-600">
                      <CheckCircle size={24} />
                    </div>
                    <div className="text-left">
                      <div className="text-xs font-bold text-stone-400 uppercase">Converter</div>
                      <div className="text-stone-800 font-bold">Ready to Read</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Features Grid */}
              <div className="mt-20 grid grid-cols-1 md:grid-cols-3 gap-8 w-full max-w-4xl">
                <div className="bg-white/60 backdrop-blur-sm p-6 rounded-2xl border border-white/50 shadow-sm hover:shadow-md transition">
                  <div className="w-12 h-12 bg-yellow-100 rounded-xl flex items-center justify-center text-yellow-600 mb-4">
                    <Upload size={24} />
                  </div>
                  <h3 className="text-lg font-bold text-stone-900 mb-2">Convert & Listen</h3>
                  <p className="text-stone-600 leading-relaxed">Drag and drop your PDF, EPUB, or text files to listen to documents instantly.</p>
                </div>
                <div className="bg-white/60 backdrop-blur-sm p-6 rounded-2xl border border-white/50 shadow-sm hover:shadow-md transition">
                  <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center text-orange-600 mb-4">
                    <Zap size={24} />
                  </div>
                  <h3 className="text-lg font-bold text-stone-900 mb-2">Natural Voices</h3>
                  <p className="text-stone-600 leading-relaxed">Listen to PDF with high-quality, lifelike narrators that sound just like human readers.</p>
                </div>
                <div className="bg-white/60 backdrop-blur-sm p-6 rounded-2xl border border-white/50 shadow-sm hover:shadow-md transition">
                  <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center text-green-600 mb-4">
                    <BookOpen size={24} />
                  </div>
                  <h3 className="text-lg font-bold text-stone-900 mb-2">Distraction Free Reader</h3>
                  <p className="text-stone-600 leading-relaxed">Enjoy a focused reading experience while you listen to your book.</p>
                </div>
              </div>

            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="py-12 border-t border-stone-100 bg-[#fffdf0] mb-12 md:mb-0">
        <div className="container mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex flex-col md:flex-row items-center gap-2 opacity-80">
            <Logo className="w-8 h-8" />
            <span className="text-sm font-semibold text-stone-600">© 2025 Book Maniac. The best tool to listen to your books.</span>
          </div>

          <div className="flex flex-wrap justify-center gap-8 text-sm font-bold text-stone-500">
            <button onClick={() => onNavigate('privacy')} className="hover:text-yellow-600 transition">Privacy Policy</button>
            <button onClick={() => onNavigate('donate')} className="hover:text-yellow-600 transition">Donate</button>
            <button onClick={() => onNavigate('terms')} className="hover:text-yellow-600 transition">Terms of Use</button>
          </div>
        </div>
      </footer>

      <style>{`
        @keyframes bounce-slow {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-10px); }
        }
        .animate-bounce-slow {
          animation: bounce-slow 3s infinite ease-in-out;
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
      `}</style>
    </div>
  );
};

export default LandingPage;