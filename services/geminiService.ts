import { GoogleGenAI, Modality } from "@google/genai";

// Cache audio buffers to prevent re-fetching the same sentence
const audioCache = new Map<string, AudioBuffer>();

export const generateSpeech = async (
  text: string, 
  voiceName: string, 
  context: AudioContext
): Promise<AudioBuffer> => {
  const cleanText = text.trim();
  
  // If text is empty or just punctuation, return silence immediately
  if (!cleanText || /^[^a-zA-Z0-9]+$/.test(cleanText)) {
    return createSilentBuffer(context);
  }

  const cacheKey = `${voiceName}-${cleanText}`;
  if (audioCache.has(cacheKey)) {
    return audioCache.get(cacheKey)!;
  }

  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key is missing. Please check your configuration.");
  }

  const ai = new GoogleGenAI({ apiKey });

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: cleanText }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName },
          },
        },
      },
    });

    const candidate = response.candidates?.[0];
    const base64Audio = candidate?.content?.parts?.[0]?.inlineData?.data;
    
    // Check if the model returned text instead (e.g., refusal or error message)
    if (!base64Audio) {
      console.warn(`Gemini TTS returned no audio for chunk: "${cleanText.substring(0, 20)}...". Returning silence.`);
      // Return silence so the reader skips this chunk instead of crashing
      const silentBuffer = createSilentBuffer(context);
      audioCache.set(cacheKey, silentBuffer);
      return silentBuffer;
    }

    const rawAudioBytes = base64ToBytes(base64Audio);
    
    // Gemini TTS returns raw PCM (16-bit, 24kHz, Mono usually)
    const audioBuffer = await pcmToAudioBuffer(rawAudioBytes, context, 24000, 1);
    
    audioCache.set(cacheKey, audioBuffer);
    return audioBuffer;

  } catch (error: any) {
    console.error("Error generating speech for text:", cleanText.substring(0, 20) + "...", error);
    
    // If it's an API Key error, we must throw to alert the user
    if (error.toString().includes("API Key") || error.status === 403) {
        throw error;
    }

    // For other errors (content safety, model refusal, 500s), fallback to silence
    // to keep the reading flow uninterrupted.
    return createSilentBuffer(context);
  }
};

function createSilentBuffer(ctx: AudioContext): AudioBuffer {
  // Create a 0.5 second silent buffer
  return ctx.createBuffer(1, 12000, 24000); 
}

// Convert base64 string to Uint8Array
function base64ToBytes(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

// Manually decode raw PCM 16-bit integers to float32 AudioBuffer
async function pcmToAudioBuffer(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer, data.byteOffset, data.length / 2);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      // Normalize 16-bit PCM to [-1.0, 1.0]
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}