import React, { useState, useEffect } from 'react';
import LandingPage from './components/LandingPage';
import Reader from './components/Reader';
import PrivacyPolicy from './components/PrivacyPolicy';
import Terms from './components/Terms';
import Donate from './components/Donate';
import BottomNav from './components/BottomNav';
import Auth from './components/Auth';
import { Book } from './types';
import { supabase } from './services/supabaseClient';
import { User } from '@supabase/supabase-js';

import Profile from './components/Profile';

type ViewState = 'home' | 'reader' | 'privacy' | 'terms' | 'donate' | 'login' | 'profile';

const App: React.FC = () => {
  const [currentBook, setCurrentBook] = useState<Book | null>(null);
  const [view, setView] = useState<ViewState>('home');
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    // Check active session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    // Listen for changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleBookLoaded = (book: Book) => {
    setCurrentBook(book);
    setView('reader');
  };

  const handleExitReader = () => {
    setCurrentBook(null);
    setView('home');
  };

  const handleAuthSuccess = () => {
    setView('home');
  };

  return (
    <div className="antialiased min-h-screen bg-[#fffdf0]">
      {view === 'reader' && currentBook ? (
        <Reader book={currentBook} onExit={handleExitReader} user={user} />
      ) : view === 'login' ? (
        <Auth onBack={() => setView('home')} onSuccess={handleAuthSuccess} />
      ) : view === 'profile' && user ? (
        <Profile onBack={() => setView('home')} user={user} />
      ) : (
        <>
          {view === 'home' && (
            <LandingPage
              onBookLoaded={handleBookLoaded}
              onNavigate={setView}
              user={user}
            />
          )}
          {view === 'privacy' && <PrivacyPolicy onBack={() => setView('home')} />}
          {view === 'terms' && <Terms onBack={() => setView('home')} />}
          {view === 'donate' && <Donate onBack={() => setView('home')} />}

          {/* Bottom Navigation for Non-Reader Views */}
          <BottomNav currentView={view} onNavigate={setView} />
        </>
      )}
    </div>
  );
};

export default App;