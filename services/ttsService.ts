
// Global reference to prevent garbage collection of the utterance during playback
// This fixes the "audio stops after a few seconds" bug common in browsers
let activeUtterance: SpeechSynthesisUtterance | null = null;

export const getSystemVoices = (): Promise<SpeechSynthesisVoice[]> => {
  return new Promise((resolve) => {
    const voices = window.speechSynthesis.getVoices();
    if (voices.length > 0) {
      resolve(voices);
      return;
    }
    
    // Chrome loads voices asynchronously
    window.speechSynthesis.onvoiceschanged = () => {
      const updatedVoices = window.speechSynthesis.getVoices();
      resolve(updatedVoices);
    };
  });
};

export const speakText = (
  text: string,
  voiceName: string,
  rate: number,
  pitch: number,
  onEnd: () => void,
  onError: (e: any) => void
) => {
  // 1. Cancel any current speech
  window.speechSynthesis.cancel();

  // 2. Safety check for empty text
  if (!text || text.trim().length === 0) {
    setTimeout(onEnd, 50);
    return;
  }

  // 3. Use a small timeout to allow the browser audio engine to reset 
  // before starting the new utterance. This prevents "dropped" audio calls.
  setTimeout(() => {
    const utterance = new SpeechSynthesisUtterance(text);
    
    // Store reference to prevent GC
    activeUtterance = utterance;
    
    const voices = window.speechSynthesis.getVoices();
    // Try to find selected voice, otherwise fallback to the first English voice, otherwise default
    const selectedVoice = voices.find(v => v.name === voiceName) || 
                          voices.find(v => v.lang.startsWith('en')) ||
                          voices[0];
    
    if (selectedVoice) {
      utterance.voice = selectedVoice;
    }
    
    utterance.rate = rate;
    utterance.pitch = pitch;
    
    utterance.onend = () => {
      // Clear reference
      if (activeUtterance === utterance) {
        activeUtterance = null;
      }
      onEnd();
    };

    utterance.onerror = (event) => {
      // 'canceled' or 'interrupted' happen when we manually stop/skip.
      if (event.error === 'canceled' || event.error === 'interrupted') {
        return;
      }
      console.error("TTS Error:", event.error);
      // Even on error, we usually want to proceed to the next chunk so reading doesn't hang
      activeUtterance = null;
      onError(event);
    };

    window.speechSynthesis.speak(utterance);
    
    // Resume workaround for Chrome bug where speech pauses if window is backgrounded
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }
  }, 10);
};

export const stopSpeaking = () => {
  window.speechSynthesis.cancel();
  activeUtterance = null;
};
