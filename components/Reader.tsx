
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Book, PlaybackState, ReaderSettings, ThemeMode, Bookmark } from '../types';
import { getSystemVoices, speakText, stopSpeaking } from '../services/ttsService';
import { Play, Pause, ChevronLeft, ChevronRight, Settings as SettingsIcon, Type, X, Bookmark as BookmarkIcon, RotateCcw, Search, List, Check } from 'lucide-react';
import { User } from '@supabase/supabase-js';
import { supabase } from '../services/supabaseClient';

interface ReaderProps {
  book: Book;
  onExit: () => void;
  user: User | null;
}

// Themes Configuration
const THEMES = {
  [ThemeMode.LIGHT]: {
    bg: 'bg-[#e2e2e2]',
    bookCover: 'bg-[#5d4037]',
    page: 'bg-white',
    text: 'text-slate-900',
  },
  [ThemeMode.SEPIA]: {
    bg: 'bg-[#f5f1e8]',
    bookCover: 'bg-[#3e2723]', // Deep Leather brown
    page: 'bg-[#fdfbf7]', // Cream
    text: 'text-[#2d1b18]',
  },
  [ThemeMode.DARK]: {
    bg: 'bg-[#111111]',
    bookCover: 'bg-[#000000]',
    page: 'bg-[#1e1e1e]',
    text: 'text-gray-300',
  },
  [ThemeMode.SLATE]: {
    bg: 'bg-[#0f172a]',
    bookCover: 'bg-[#1e293b]',
    page: 'bg-[#334155]',
    text: 'text-blue-50',
  }
};

const BASE_WIDTH = 1200;
const BASE_HEIGHT = 800;
const PAGE_WIDTH = BASE_WIDTH / 2;

const Reader: React.FC<ReaderProps> = ({ book, onExit, user }) => {
  // --- State ---
  const [settings, setSettings] = useState<ReaderSettings>(() => {
    // Load settings from localStorage
    const saved = localStorage.getItem(`reader-settings-${book.fileName}`);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Failed to load settings", e);
      }
    }
    return {
      voiceName: '',
      speed: 1.0,
      pitch: 1.0,
      theme: ThemeMode.SEPIA,
      brightness: 1.0,
      fontSize: 20
    };
  });

  const [tempSettings, setTempSettings] = useState<ReaderSettings>(settings);

  const [playback, setPlayback] = useState<PlaybackState>({
    currentChunkIndex: 0,
    isPlaying: false,
    isLoadingAudio: false
  });

  const [pages, setPages] = useState<string[][]>([]);
  const [displayedSpread, setDisplayedSpread] = useState(0);

  // 3D Flip States
  const [isFlipping, setIsFlipping] = useState(false);
  const [flipDirection, setFlipDirection] = useState<'next' | 'prev'>('next');

  // Panels
  const [showSettings, setShowSettings] = useState(false);
  const [showBookmarks, setShowBookmarks] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [showGoToPage, setShowGoToPage] = useState(false);

  // Search Data
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<number[]>([]);
  const [currentSearchIndex, setCurrentSearchIndex] = useState(0);
  const [goToPageInput, setGoToPageInput] = useState("1");

  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);

  // Responsive Scale
  const [scale, setScale] = useState(1);

  // Refs
  const bookContainerRef = useRef<HTMLDivElement>(null);
  const flipTimerRef = useRef<number | null>(null);

  // Immersive Mode Ref/State
  const [immersiveMode, setImmersiveMode] = useState(false);
  const mouseTimer = useRef<number | null>(null);

  // Mobile Controls Visibility
  const [showControls, setShowControls] = useState(true);
  const controlsTimer = useRef<number | null>(null);

  // --- Initialization ---

  // Handle Resize
  useEffect(() => {
    const handleResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const xMargin = w < 768 ? 10 : 40;
      const yMargin = 140;
      const scaleX = (w - xMargin) / BASE_WIDTH;
      const scaleY = (h - yMargin) / BASE_HEIGHT;
      const newScale = Math.min(1.1, Math.min(scaleX, scaleY));
      setScale(newScale);
    };
    window.addEventListener('resize', handleResize);
    handleResize();
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Load Voices
  useEffect(() => {
    getSystemVoices().then(voices => {
      setAvailableVoices(voices);
      if (voices.length > 0 && !settings.voiceName) {
        const defaultVoice = voices.find(v => v.lang.startsWith('en')) || voices[0];
        setSettings(s => ({ ...s, voiceName: defaultVoice.name }));
        setTempSettings(s => ({ ...s, voiceName: defaultVoice.name }));
      }
    });
  }, []);

  // Sync temp settings
  useEffect(() => {
    if (showSettings) {
      setTempSettings(settings);
    }
  }, [showSettings, settings]);

  // Cleanup
  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  // Load Bookmarks (Local)
  useEffect(() => {
    const saved = localStorage.getItem(`bookmarks-${book.fileName}`);
    if (saved) {
      try {
        setBookmarks(JSON.parse(saved));
      } catch (e) { console.error("Failed to load bookmarks", e); }
    }
  }, [book.fileName]);

  // --- Cloud Sync ---
  const saveProgress = useCallback(async (index: number) => {
    if (!book.id || !user) return;

    const { error } = await supabase
      .from('reading_progress')
      .upsert({
        user_id: user.id,
        book_id: book.id,
        current_chunk_index: index,
        last_read_at: new Date().toISOString()
      }, { onConflict: 'user_id, book_id' }); // Explicit conflict definition

    if (error) console.error("Error saving progress:", error);
  }, [book.id, user]);

  // 1. Fetch Progress on Mount
  useEffect(() => {
    if (!book.id || !user) return;

    const fetchProgress = async () => {
      const { data, error } = await supabase
        .from('reading_progress')
        .select('current_chunk_index')
        .match({ user_id: user.id, book_id: book.id })
        .maybeSingle();

      if (data) {
        console.log("Restoring progress:", data.current_chunk_index);
        setPlayback(p => ({ ...p, currentChunkIndex: data.current_chunk_index }));
      }
    };
    fetchProgress();
  }, [book.id, user]);

  // 2. Save Progress (Debounced + On Change)
  useEffect(() => {
    if (!book.id || !user) return;

    const timeout = setTimeout(() => {
      saveProgress(playback.currentChunkIndex);
    }, 2000);

    return () => clearTimeout(timeout);
  }, [playback.currentChunkIndex, saveProgress]);

  // 3. Force Save on Unmount/Exit
  const handleExit = async () => {
    // Force save synchronous-like (fire and forget)
    saveProgress(playback.currentChunkIndex);
    onExit();
  };

  // --- Logic Functions (Hoisted for use in Effects) ---
  // Defined before effects that use them if they were stable, but here we use simple function refs or closure.

  // --- Pagination Logic ---
  useEffect(() => {
    paginateBook();
  }, [book, settings.fontSize]);

  const paginateBook = () => {
    const baseSize = 20;
    const baseCapacity = 850;
    const ratio = baseSize / settings.fontSize;
    const capacity = Math.floor(baseCapacity * (ratio * ratio));

    const newPages: string[][] = [];
    let currentPage: string[] = [];
    let currentCount = 0;

    book.content.forEach(sentence => {
      if (currentCount + sentence.length > capacity && currentPage.length > 0) {
        newPages.push(currentPage);
        currentPage = [];
        currentCount = 0;
      }
      currentPage.push(sentence);
      currentCount += sentence.length;
    });
    if (currentPage.length > 0) newPages.push(currentPage);

    if (newPages.length % 2 !== 0) {
      newPages.push([]);
    }
    setPages(newPages);
  };

  const getPageForChunk = (chunkIndex: number) => {
    let count = 0;
    for (let i = 0; i < pages.length; i++) {
      const pageLength = pages[i].length;
      if (chunkIndex < count + pageLength) {
        return i;
      }
      count += pageLength;
    }
    return Math.max(0, pages.length - 1);
  };

  const getChunkIndexForPage = (pageIndex: number) => {
    let chunkCount = 0;
    for (let i = 0; i < pageIndex; i++) {
      if (pages[i]) chunkCount += pages[i].length;
    }
    return chunkCount;
  };

  const jumpToChunk = (chunkIndex: number) => {
    stopSpeaking();
    setPlayback(p => ({ ...p, currentChunkIndex: chunkIndex, isPlaying: false }));

    const pageIdx = getPageForChunk(chunkIndex);
    const spread = pageIdx % 2 === 0 ? pageIdx : pageIdx - 1;
    setDisplayedSpread(spread);
  };

  // --- Playback Control ---

  const playChunk = useCallback((index: number, overrideSettings?: ReaderSettings) => {
    if (index >= book.content.length) {
      setPlayback(p => ({ ...p, isPlaying: false }));
      return;
    }

    setPlayback(p => ({ ...p, currentChunkIndex: index, isPlaying: true, isLoadingAudio: false }));
    const currentSettings = overrideSettings || settings;

    speakText(
      book.content[index],
      currentSettings.voiceName,
      currentSettings.speed,
      currentSettings.pitch,
      () => {
        playChunk(index + 1, overrideSettings);
      },
      (err) => {
        console.warn("Skipping chunk due to error", err);
        playChunk(index + 1, overrideSettings);
      }
    );
  }, [book.content, settings]);

  const togglePlay = useCallback(() => {
    // Check current state in a reliable way or just use setPlayback functional update if needed,
    // but here we need to call external functions.
    // relying on closure `playback` might be stale if not in dep array.
    // Re-implemented to be safe for effect usage.
    // Actually, `playback` in dependencies restarts effect.
    // Better to use a ref for isPlaying or just let it re-bind.
    console.log("Toggle play");
  }, []);

  // Real Toggle Play (Non-memoized for click handlers, but logic needed for effect)
  const handleTogglePlay = () => {
    if (playback.isPlaying) {
      stopSpeaking();
      setPlayback(p => ({ ...p, isPlaying: false }));
    } else {
      playChunk(playback.currentChunkIndex);
    }
  };


  // --- 3D Flip Logic ---
  const handleNextPage = (manual = true) => {
    if (isFlipping || displayedSpread >= pages.length - 2) return;

    if (manual) {
      stopSpeaking();
      setPlayback(p => ({ ...p, isPlaying: false }));
    }

    setFlipDirection('next');
    setIsFlipping(true);

    if (flipTimerRef.current) clearTimeout(flipTimerRef.current);

    flipTimerRef.current = window.setTimeout(() => {
      setDisplayedSpread(prev => prev + 2);
      setIsFlipping(false);
    }, 900);
  };

  const handlePrevPage = (manual = true) => {
    if (isFlipping || displayedSpread === 0) return;

    if (manual) {
      stopSpeaking();
      setPlayback(p => ({ ...p, isPlaying: false }));
    }

    setFlipDirection('prev');
    setIsFlipping(true);

    if (flipTimerRef.current) clearTimeout(flipTimerRef.current);

    flipTimerRef.current = window.setTimeout(() => {
      setDisplayedSpread(prev => prev - 2);
      setIsFlipping(false);
    }, 900);
  };


  // --- Audio Sync & Auto-Turn ---
  useEffect(() => {
    if (!playback.isPlaying) return;

    const pageIndex = getPageForChunk(playback.currentChunkIndex);
    const currentRightPage = displayedSpread + 1;

    if (pageIndex > currentRightPage) {
      handleNextPage(false);
    }
    else if (pageIndex < displayedSpread) {
      handlePrevPage(false);
    }
  }, [playback.currentChunkIndex, pages, displayedSpread]); // Dependencies


  // --- Immersive Mode & Shortcuts ---
  useEffect(() => {
    const handleInteraction = () => {
      setImmersiveMode(false);
      setShowControls(true);

      if (mouseTimer.current) clearTimeout(mouseTimer.current);
      if (controlsTimer.current) clearTimeout(controlsTimer.current);

      // Hide controls after 3 seconds of inactivity
      controlsTimer.current = window.setTimeout(() => {
        if (!showSettings && !showBookmarks && !showSearch && !playback.isPlaying) {
          setShowControls(false);
        }
      }, 3000);

      mouseTimer.current = window.setTimeout(() => {
        if (!showSettings && !showBookmarks && !showSearch) {
          setImmersiveMode(true);
        }
      }, 3000);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        if (playback.isPlaying) {
          stopSpeaking();
          setPlayback(p => ({ ...p, isPlaying: false }));
        } else {
          playChunk(playback.currentChunkIndex);
        }

      } else if (e.code === 'ArrowRight') {
        if (!isFlipping && displayedSpread < pages.length - 2) {
          stopSpeaking();
          setPlayback(p => ({ ...p, isPlaying: false }));
          setFlipDirection('next');
          setIsFlipping(true);
          setTimeout(() => {
            setDisplayedSpread(prev => prev + 2);
            setIsFlipping(false);
          }, 900);
        }

      } else if (e.code === 'ArrowLeft') {
        if (!isFlipping && displayedSpread > 0) {
          stopSpeaking();
          setPlayback(p => ({ ...p, isPlaying: false }));
          setFlipDirection('prev');
          setIsFlipping(true);
          setTimeout(() => {
            setDisplayedSpread(prev => prev - 2);
            setIsFlipping(false);
          }, 900);
        }
      }
    };

    window.addEventListener('mousemove', handleInteraction);
    window.addEventListener('touchstart', handleInteraction);
    window.addEventListener('keydown', handleKeyDown);

    handleInteraction();

    return () => {
      window.removeEventListener('mousemove', handleInteraction);
      window.removeEventListener('touchstart', handleInteraction);
      window.removeEventListener('keydown', handleKeyDown);
      if (mouseTimer.current) clearTimeout(mouseTimer.current);
      if (controlsTimer.current) clearTimeout(controlsTimer.current);
    };
  }, [playback.isPlaying, showSettings, showBookmarks, showSearch, displayedSpread, pages.length, isFlipping]);


  // --- Analytics ---
  // Simple session tracking: Update DB every minute
  useEffect(() => {
    if (!playback.isPlaying || !user) return;

    const interval = setInterval(async () => {
      const today = new Date().toISOString().split('T')[0];

      // 1. Get current stats
      const { data, error: fetchError } = await supabase
        .from('daily_analytics')
        .select('*')
        .eq('user_id', user.id)
        .eq('date', today)
        .maybeSingle();

      if (fetchError && fetchError.code !== 'PGRST116') {
        console.error("Error fetching analytics", fetchError);
        return;
      }

      if (data) {
        // 2. Update existing
        await supabase
          .from('daily_analytics')
          .update({ minutes_listened: data.minutes_listened + 1 })
          .eq('id', data.id);
      } else {
        // 3. Insert new
        await supabase
          .from('daily_analytics')
          .insert({ user_id: user.id, date: today, minutes_listened: 1 });
      }
    }, 60000); // Every 60 seconds

    return () => clearInterval(interval);
  }, [playback.isPlaying, user]);


  const applySettings = () => {
    setSettings(tempSettings);
    // Save to localStorage
    localStorage.setItem(`reader-settings-${book.fileName}`, JSON.stringify(tempSettings));
    setShowSettings(false);
    if (playback.isPlaying) {
      stopSpeaking();
      setTimeout(() => {
        playChunk(playback.currentChunkIndex, tempSettings);
      }, 50);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    const results: number[] = [];
    book.content.forEach((chunk, idx) => {
      if (chunk.toLowerCase().includes(searchQuery.toLowerCase())) {
        results.push(idx);
      }
    });
    setSearchResults(results);
    setCurrentSearchIndex(0);
    if (results.length > 0) {
      jumpToChunk(results[0]);
    }
  };

  const nextSearchResult = () => {
    if (searchResults.length === 0) return;
    const nextIdx = (currentSearchIndex + 1) % searchResults.length;
    setCurrentSearchIndex(nextIdx);
    jumpToChunk(searchResults[nextIdx]);
  };

  const prevSearchResult = () => {
    if (searchResults.length === 0) return;
    const prevIdx = (currentSearchIndex - 1 + searchResults.length) % searchResults.length;
    setCurrentSearchIndex(prevIdx);
    jumpToChunk(searchResults[prevIdx]);
  };

  const handleGoToPage = (e: React.FormEvent) => {
    e.preventDefault();
    const pageNum = parseInt(goToPageInput);
    if (isNaN(pageNum) || pageNum < 1 || pageNum > pages.length) return;
    const pageIdx = pageNum - 1;
    const spread = pageIdx % 2 === 0 ? pageIdx : pageIdx - 1;
    setDisplayedSpread(spread);
    const chunkIdx = getChunkIndexForPage(pageIdx);
    setPlayback(p => ({ ...p, currentChunkIndex: chunkIdx, isPlaying: false }));
    stopSpeaking();
    setShowGoToPage(false);
  };

  const saveBookmark = () => {
    const newBookmark: Bookmark = {
      id: Date.now().toString(),
      chunkIndex: playback.currentChunkIndex,
      preview: book.content[playback.currentChunkIndex]?.substring(0, 40) + "...",
      timestamp: Date.now()
    };
    const updated = [newBookmark, ...bookmarks];
    setBookmarks(updated);
    localStorage.setItem(`bookmarks-${book.fileName}`, JSON.stringify(updated));
  };

  const loadBookmark = (b: Bookmark) => {
    jumpToChunk(b.chunkIndex);
    setShowBookmarks(false);
  };

  const deleteBookmark = (id: string) => {
    const updated = bookmarks.filter(b => b.id !== id);
    setBookmarks(updated);
    localStorage.setItem(`bookmarks-${book.fileName}`, JSON.stringify(updated));
  };

  const renderPageContent = (pageIdx: number) => {
    if (pageIdx >= pages.length) return null;
    const pageContent = pages[pageIdx];
    let startChunk = getChunkIndexForPage(pageIdx);

    return (
      <div className="flex flex-col h-full">
        <div className="text-center text-[10px] uppercase tracking-widest opacity-40 mb-6 font-sans select-none">
          {book.title}
        </div>
        <div
          className="flex-1 overflow-hidden select-text text-justify"
          style={{ hyphens: 'auto', WebkitHyphens: 'auto' }}
        >
          {pageContent.map((sentence, localIdx) => {
            const absIndex = startChunk + localIdx;
            const isActive = absIndex === playback.currentChunkIndex;
            const isSearchResult = searchResults.includes(absIndex);

            return (
              <span
                key={localIdx}
                onClick={(e) => {
                  e.stopPropagation();
                  playChunk(absIndex);
                }}
                className={`transition-colors duration-300 rounded px-0.5 cursor-pointer hover:bg-black/5
                  ${isActive ? 'bg-yellow-200/50 text-slate-900 font-semibold' : ''}
                  ${isSearchResult && !isActive ? 'bg-blue-200/50' : ''}
                `}
              >
                {sentence}{" "}
              </span>
            );
          })}
        </div>
        <div className="mt-auto pt-6 text-center text-xs opacity-50 font-serif italic border-t border-black/5 select-none">
          Page {pageIdx + 1}
        </div>
      </div>
    );
  };

  const currentTheme = THEMES[settings.theme];

  return (
    <div className={`fixed inset-0 flex flex-col items-center justify-center overflow-hidden transition-colors duration-700 ${currentTheme.bg} ${immersiveMode ? 'cursor-none' : ''}`}>

      {/* --- Top Control Bar --- */}
      <div className={`absolute top-0 w-full p-3 md:p-6 flex justify-between items-center z-50 transition-opacity duration-500 ${settings.theme === ThemeMode.DARK ? 'text-white' : 'text-slate-800'} ${(immersiveMode || !showControls) ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
        <button onClick={handleExit} className="flex items-center gap-2 px-3 md:px-4 py-2 rounded-full hover:bg-black/5 transition backdrop-blur-sm shadow-sm border border-black/5 bg-white/10">
          <ChevronLeft size={20} /> <span className="font-medium hidden sm:inline">Library</span>
        </button>

        <div className="flex gap-2">
          <button onClick={() => setShowSearch(!showSearch)} className={`p-2 md:p-3 rounded-full hover:bg-black/5 transition backdrop-blur-sm ${showSearch ? 'bg-black/10' : ''}`}>
            <Search size={20} />
          </button>
          <button onClick={() => setShowBookmarks(!showBookmarks)} className="p-2 md:p-3 rounded-full hover:bg-black/5 transition backdrop-blur-sm relative">
            <BookmarkIcon size={20} />
            {bookmarks.length > 0 && <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>}
          </button>
          <button onClick={() => setShowSettings(!showSettings)} className="p-2 md:p-3 rounded-full hover:bg-black/5 transition backdrop-blur-sm">
            <SettingsIcon size={20} />
          </button>
        </div>
      </div>

      {/* --- Search Panel --- */}
      {showSearch && (
        <div className="absolute top-16 md:top-20 right-2 md:right-4 w-[calc(100vw-1rem)] md:w-80 max-w-md bg-white/95 backdrop-blur shadow-2xl rounded-2xl z-[60] p-4 animate-[slideIn_0.2s_ease-out]">
          <form onSubmit={handleSearch} className="flex gap-2 mb-4">
            <input
              autoFocus
              type="text"
              placeholder="Find in book..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 px-3 py-2 bg-slate-100 rounded-lg text-sm outline-none focus:ring-2 focus:ring-amber-500 text-slate-900"
            />
            <button type="submit" className="p-2 bg-amber-500 text-white rounded-lg hover:bg-amber-600"><Search size={16} /></button>
          </form>

          {searchResults.length > 0 ? (
            <div className="flex items-center justify-between text-sm text-slate-600">
              <span>{currentSearchIndex + 1} of {searchResults.length} matches</span>
              <div className="flex gap-1">
                <button onClick={prevSearchResult} className="p-1 hover:bg-slate-200 rounded"><ChevronLeft size={16} /></button>
                <button onClick={nextSearchResult} className="p-1 hover:bg-slate-200 rounded"><ChevronRight size={16} /></button>
              </div>
            </div>
          ) : searchQuery && (
            <div className="text-center text-sm text-slate-400 py-2">No matches found</div>
          )}
        </div>
      )}

      {/* --- Go To Page Modal --- */}
      {showGoToPage && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={() => setShowGoToPage(false)}>
          <div className="bg-white p-6 rounded-2xl shadow-2xl w-64" onClick={e => e.stopPropagation()}>
            <h3 className="font-bold text-slate-800 mb-4">Go to Page</h3>
            <form onSubmit={handleGoToPage} className="flex gap-2">
              <input
                autoFocus
                type="number"
                min="1"
                max={pages.length}
                value={goToPageInput}
                onChange={e => setGoToPageInput(e.target.value)}
                className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:ring-2 focus:ring-amber-500 outline-none"
              />
              <button type="submit" className="px-4 py-2 bg-amber-500 text-white rounded-lg font-medium hover:bg-amber-600">Go</button>
            </form>
            <div className="text-xs text-slate-400 mt-2 text-center">
              Max page: {pages.length}
            </div>
          </div>
        </div>
      )}


      {/* --- 3D Book Container --- */}
      <div
        className="relative transition-transform duration-300 ease-out"
        style={{ transform: `scale(${scale})` }}
      >
        <div
          className="relative perspective-1500"
          style={{ width: BASE_WIDTH, height: BASE_HEIGHT }}
          ref={bookContainerRef}
        >
          {/* Leather Cover Backing */}
          <div className={`absolute -inset-4 rounded-2xl shadow-2xl ${currentTheme.bookCover} border border-white/10`}></div>

          {/* --- The Static Pages (Bottom Layer) --- */}

          {/* Left Page */}
          <div className={`absolute top-0 left-0 ${currentTheme.page} rounded-l-lg z-10 flex flex-col p-12 md:p-16 ${currentTheme.text} overflow-hidden shadow-sm`}
            style={{ width: PAGE_WIDTH, height: BASE_HEIGHT }}>
            <div className="absolute right-0 top-0 bottom-0 w-24 bg-gradient-to-l from-black/20 via-black/5 to-transparent pointer-events-none mix-blend-multiply z-20"></div>
            <div className="absolute left-0 top-1 bottom-1 w-1 bg-gradient-to-r from-black/20 to-transparent pointer-events-none z-20"></div>

            <div style={{ fontSize: `${settings.fontSize}px`, lineHeight: '1.8' }} className="font-serif h-full relative z-10">
              {renderPageContent(displayedSpread)}
            </div>
          </div>

          {/* Right Page */}
          <div className={`absolute top-0 right-0 ${currentTheme.page} rounded-r-lg z-10 flex flex-col p-12 md:p-16 ${currentTheme.text} overflow-hidden shadow-sm`}
            style={{ width: PAGE_WIDTH, height: BASE_HEIGHT }}>
            <div className="absolute left-0 top-0 bottom-0 w-24 bg-gradient-to-r from-black/20 via-black/5 to-transparent pointer-events-none mix-blend-multiply z-20"></div>
            <div className="absolute right-0 top-1 bottom-1 w-[3px] border-r border-black/10 bg-gray-100/50 pointer-events-none z-20"></div>

            <div style={{ fontSize: `${settings.fontSize}px`, lineHeight: '1.8' }} className="font-serif h-full relative z-10">
              {renderPageContent(displayedSpread + 1)}
            </div>
          </div>


          {/* --- The Flipping Page (Next) --- */}
          {isFlipping && flipDirection === 'next' && (
            <div className="absolute top-0 right-0 preserve-3d origin-left z-50 animate-[flipLeft_0.9s_ease-in-out_forwards]"
              style={{ width: PAGE_WIDTH, height: BASE_HEIGHT }}>
              <div className={`absolute inset-0 ${currentTheme.page} rounded-r-lg backface-hidden p-12 md:p-16 ${currentTheme.text} overflow-hidden`}>
                <div style={{ fontSize: `${settings.fontSize}px`, lineHeight: '1.8' }} className="font-serif h-full">
                  {renderPageContent(displayedSpread + 1)}
                </div>
                <div className="absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-black/20 to-transparent pointer-events-none mix-blend-multiply" />
              </div>

              <div className={`absolute inset-0 ${currentTheme.page} rounded-l-lg rotate-y-180 backface-hidden p-12 md:p-16 ${currentTheme.text} overflow-hidden shadow-2xl`}>
                <div style={{ fontSize: `${settings.fontSize}px`, lineHeight: '1.8' }} className="font-serif h-full">
                  {renderPageContent(displayedSpread + 2)}
                </div>
                <div className="absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-black/20 to-transparent pointer-events-none mix-blend-multiply" />
              </div>
            </div>
          )}

          {/* --- The Flipping Page (Prev) --- */}
          {isFlipping && flipDirection === 'prev' && (
            <div className="absolute top-0 left-0 preserve-3d origin-right z-50 animate-[flipRight_0.9s_ease-in-out_forwards]"
              style={{ width: PAGE_WIDTH, height: BASE_HEIGHT }}>
              <div className={`absolute inset-0 ${currentTheme.page} rounded-l-lg backface-hidden p-12 md:p-16 ${currentTheme.text} overflow-hidden`}>
                <div style={{ fontSize: `${settings.fontSize}px`, lineHeight: '1.8' }} className="font-serif h-full">
                  {renderPageContent(displayedSpread)}
                </div>
                <div className="absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-black/20 to-transparent pointer-events-none mix-blend-multiply" />
              </div>

              <div className={`absolute inset-0 ${currentTheme.page} rounded-r-lg rotate-y-180 backface-hidden p-12 md:p-16 ${currentTheme.text} overflow-hidden shadow-2xl`}>
                <div style={{ fontSize: `${settings.fontSize}px`, lineHeight: '1.8' }} className="font-serif h-full">
                  {renderPageContent(displayedSpread - 1)}
                </div>
                <div className="absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-black/20 to-transparent pointer-events-none mix-blend-multiply" />
              </div>
            </div>
          )}

          {/* Navigation Click Zones */}
          <button
            onClick={() => handlePrevPage(true)}
            disabled={isFlipping || displayedSpread === 0}
            className="absolute left-[-100px] top-0 bottom-0 w-24 hidden lg:flex items-center justify-center text-white/30 hover:text-white transition disabled:opacity-0 z-40 group"
          >
            <div className="p-3 rounded-full group-hover:bg-white/10 backdrop-blur-sm"><ChevronLeft size={48} /></div>
          </button>
          <button
            onClick={() => handleNextPage(true)}
            disabled={isFlipping || displayedSpread >= pages.length - 2}
            className="absolute right-[-100px] top-0 bottom-0 w-24 hidden lg:flex items-center justify-center text-white/30 hover:text-white transition disabled:opacity-0 z-40 group"
          >
            <div className="p-3 rounded-full group-hover:bg-white/10 backdrop-blur-sm"><ChevronRight size={48} /></div>
          </button>

        </div>
      </div>

      {/* --- Controls Footer (Floating) --- */}
      <div className={`fixed bottom-4 md:bottom-8 flex items-center gap-2 md:gap-4 px-3 md:px-6 py-2 md:py-4 bg-black/80 backdrop-blur-md rounded-full shadow-2xl z-50 border border-white/10 text-white transition-all duration-500 hover:scale-105 ${(immersiveMode || !showControls) ? 'translate-y-24 opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'}`}>
        <button
          onClick={() => handlePrevPage(true)}
          disabled={isFlipping || displayedSpread === 0}
          className="p-2 hover:bg-white/10 rounded-full disabled:opacity-30 transition"
          title="Previous Page"
        >
          <ChevronLeft size={18} className="md:w-5 md:h-5" />
        </button>

        <div className="h-6 w-px bg-white/20 mx-1"></div>

        <button onClick={() => playChunk(Math.max(0, playback.currentChunkIndex - 1))} className="hover:text-amber-400 transition" title="Previous Sentence">
          <RotateCcw size={16} className="md:w-5 md:h-5" />
        </button>

        <button onClick={handleTogglePlay} className="w-10 h-10 md:w-14 md:h-14 bg-white text-black rounded-full flex items-center justify-center hover:bg-amber-400 transition-colors shadow-lg mx-1 md:mx-2">
          {playback.isPlaying ? <Pause size={18} fill="currentColor" className="md:w-6 md:h-6" /> : <Play size={18} fill="currentColor" className="ml-0.5 md:ml-1 md:w-6 md:h-6" />}
        </button>

        <button onClick={() => setShowGoToPage(true)} className="flex flex-col items-center hover:text-amber-400 transition group min-w-[45px] md:min-w-[60px]">
          <span className="text-[9px] md:text-[10px] font-bold text-white/70 group-hover:text-amber-400">PAGE</span>
          <span className="text-xs md:text-sm font-mono">{displayedSpread + 1} / {pages.length}</span>
        </button>

        <div className="h-6 w-px bg-white/20 mx-1"></div>

        <button
          onClick={() => handleNextPage(true)}
          disabled={isFlipping || displayedSpread >= pages.length - 2}
          className="p-2 hover:bg-white/10 rounded-full disabled:opacity-30 transition"
          title="Next Page"
        >
          <ChevronRight size={18} className="md:w-5 md:h-5" />
        </button>
      </div>

      {/* --- Settings Panel --- */}
      {showSettings && (
        <div className="fixed inset-y-0 right-0 w-full md:w-96 lg:w-[400px] bg-white/95 backdrop-blur shadow-2xl z-[100] p-4 md:p-6 flex flex-col gap-4 md:gap-6 transform transition-transform animate-[slideIn_0.3s_ease-out] overflow-y-auto">
          <div className="flex justify-between items-center pb-3 md:pb-4 border-b border-slate-100">
            <h2 className="text-lg md:text-xl font-bold text-slate-900 font-serif">Preferences</h2>
            <button onClick={() => setShowSettings(false)} className="p-2 hover:bg-slate-100 rounded-full">
              <X size={20} />
            </button>
          </div>

          {/* Voice Selection */}
          <div className="space-y-2 md:space-y-3">
            <label className="text-sm font-semibold text-slate-500">Narrator Voice</label>
            <select
              className="w-full p-3 bg-slate-100 rounded-xl text-sm border-none focus:ring-2 focus:ring-amber-500 outline-none text-slate-800"
              value={tempSettings.voiceName}
              onChange={(e) => setTempSettings({ ...tempSettings, voiceName: e.target.value })}
            >
              {availableVoices.length === 0 && <option>Loading voices...</option>}
              {availableVoices.map(v => (
                <option key={v.name} value={v.name}>{v.name} ({v.lang})</option>
              ))}
            </select>
            <p className="text-xs text-slate-400">Choose your preferred narrator voice</p>
          </div>

          {/* Font Size */}
          <div className="space-y-2 md:space-y-3">
            <div className="flex justify-between text-sm font-semibold text-slate-500">
              <span>Font Size</span>
              <span>{tempSettings.fontSize}px</span>
            </div>
            <input
              type="range" min="16" max="32" step="1"
              value={tempSettings.fontSize}
              onChange={(e) => setTempSettings({ ...tempSettings, fontSize: Number(e.target.value) })}
              className="w-full accent-amber-600 h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer"
            />
          </div>

          {/* Speed & Pitch */}
          <div className="grid grid-cols-2 gap-3 md:gap-4">
            <div className="space-y-2 md:space-y-3">
              <div className="text-sm font-semibold text-slate-500">Speed: {tempSettings.speed}x</div>
              <input
                type="range" min="0.5" max="2" step="0.1"
                value={tempSettings.speed}
                onChange={(e) => setTempSettings({ ...tempSettings, speed: Number(e.target.value) })}
                className="w-full accent-amber-600 h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer"
              />
            </div>
            <div className="space-y-2 md:space-y-3">
              <div className="text-sm font-semibold text-slate-500">Pitch: {tempSettings.pitch}</div>
              <input
                type="range" min="0.5" max="2" step="0.1"
                value={tempSettings.pitch}
                onChange={(e) => setTempSettings({ ...tempSettings, pitch: Number(e.target.value) })}
                className="w-full accent-amber-600 h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer"
              />
            </div>
          </div>

          {/* Themes */}
          <div className="space-y-2 md:space-y-3">
            <label className="text-sm font-semibold text-slate-500">Reading Theme</label>
            <div className="grid grid-cols-4 gap-2">
              {[ThemeMode.LIGHT, ThemeMode.SEPIA, ThemeMode.DARK, ThemeMode.SLATE].map(t => (
                <button
                  key={t}
                  onClick={() => setTempSettings({ ...tempSettings, theme: t })}
                  className={`h-12 md:h-10 rounded-lg border-2 transition ${tempSettings.theme === t ? 'border-amber-500 scale-105' : 'border-transparent hover:border-slate-300'} ${t === ThemeMode.LIGHT ? 'bg-white border-slate-200' : t === ThemeMode.SEPIA ? 'bg-[#f5f1e8]' : t === ThemeMode.DARK ? 'bg-[#2a2a2a]' : 'bg-[#334155]'}`}
                  title={t}
                />
              ))}
            </div>
          </div>

          {/* Apply Button */}
          <div className="pt-3 md:pt-4 mt-auto sticky bottom-0 bg-white/95 backdrop-blur">
            <button
              onClick={applySettings}
              className="w-full py-3 md:py-3 bg-amber-600 text-white rounded-xl font-bold shadow-lg shadow-amber-600/20 hover:bg-amber-700 active:scale-95 transition flex items-center justify-center gap-2"
            >
              <Check size={18} /> Apply Changes
            </button>
          </div>
        </div>
      )}

      {/* --- Bookmarks Panel --- */}
      {showBookmarks && (
        <div className="fixed inset-y-0 left-0 w-full md:w-96 lg:w-[400px] bg-white/95 backdrop-blur shadow-2xl z-[100] p-4 md:p-6 flex flex-col gap-4 md:gap-6 transform transition-transform animate-[slideInLeft_0.3s_ease-out]">
          <div className="flex justify-between items-center">
            <h2 className="text-lg md:text-xl font-bold text-slate-900 font-serif">Bookmarks</h2>
            <button onClick={() => setShowBookmarks(false)} className="p-2 hover:bg-slate-100 rounded-full"><X size={20} /></button>
          </div>

          <button onClick={saveBookmark} className="w-full py-3 bg-amber-100 text-amber-800 rounded-xl font-semibold hover:bg-amber-200 transition flex items-center justify-center gap-2">
            <BookmarkIcon size={18} className="fill-current" />
            Add Bookmark
          </button>

          <div className="flex-1 overflow-y-auto space-y-3 pr-2">
            {bookmarks.length === 0 && <div className="text-center text-slate-400 text-sm mt-10">No bookmarks yet.</div>}
            {bookmarks.map(b => (
              <div key={b.id} className="p-4 bg-slate-50 rounded-xl border border-slate-100 hover:border-amber-200 hover:bg-amber-50/50 transition group relative">
                <div onClick={() => loadBookmark(b)} className="cursor-pointer">
                  <div className="text-xs text-slate-400 mb-1">{new Date(b.timestamp).toLocaleString()}</div>
                  <div className="text-sm text-slate-700 font-medium line-clamp-2 leading-relaxed">"{b.preview}"</div>
                </div>
                <button onClick={() => deleteBookmark(b.id)} className="absolute top-2 right-2 p-1.5 text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition">
                  <X size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* --- Global Styles for Animations --- */}
      <style>{`
        @keyframes flipLeft {
          0% { transform: rotateY(0deg); }
          100% { transform: rotateY(-180deg); }
        }
        @keyframes flipRight {
          0% { transform: rotateY(0deg); }
          100% { transform: rotateY(180deg); }
        }
        @keyframes slideIn {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        @keyframes slideInLeft {
            from { transform: translateX(-100%); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
        }
      `}</style>
    </div>
  );
};

export default Reader;

