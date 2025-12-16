export interface Book {
  id?: string; // Optional because local file uploads might not have DB ID immediately (though now we aim to save all)
  title: string;
  content: string[]; // Content split into processable chunks (sentences/paragraphs)
  fileName: string;
}

export enum ThemeMode {
  LIGHT = 'light',   // Snow
  SEPIA = 'sepia',   // Classic
  DARK = 'dark',     // Midnight
  SLATE = 'slate'    // Modern Blue
}

export interface Bookmark {
  id: string;
  chunkIndex: number;
  preview: string;
  timestamp: number;
}

export interface ReaderSettings {
  voiceName: string;
  speed: number; // 0.5x to 2.0x
  pitch: number; // 0 to 2
  theme: ThemeMode;
  brightness: number; // 0.2 to 1.0 (opacity overlay)
  fontSize: number;
}

export interface PlaybackState {
  currentChunkIndex: number;
  isPlaying: boolean;
  isLoadingAudio: boolean;
}

// Database Interfaces
export interface DBBook {
  id: string;
  user_id: string;
  title: string;
  author?: string;
  content: string[]; // Stored as jsonb in DB, mapped to string[] in app
  created_at: string;
}

export interface ReadingProgress {
  user_id: string;
  book_id: string;
  current_chunk_index: number;
  last_read_at: string;
}

export interface DailyAnalytics {
  id: string;
  user_id: string;
  date: string;
  minutes_listened: number;
  pages_read: number;
}