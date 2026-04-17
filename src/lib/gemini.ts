import { GoogleGenAI, Modality } from "@google/genai";
import * as lamejs from "lamejs";

// Initialize the Gemini AI client
// In this environment, process.env.GEMINI_API_KEY is automatically injected and managed.
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

/**
 * Transforms raw PCM16 data into a playable WAV Blob URL.
 */
function pcmToWavUrl(base64Pcm: string, sampleRate: number = 24000): string {
  const binaryString = window.atob(base64Pcm);
  const len = binaryString.length;
  const buffer = new ArrayBuffer(44 + len);
  const view = new DataView(buffer);
  
  // RIFF header
  view.setUint32(0, 0x52494646, false); // "RIFF"
  view.setUint32(4, 36 + len, true);    // length
  view.setUint32(8, 0x57415645, false); // "WAVE"
  
  // fmt chunk
  view.setUint32(12, 0x666d7420, false); // "fmt "
  view.setUint16(16, 16, true);          // length
  view.setUint16(20, 1, true);           // PCM format (1 = raw)
  view.setUint16(22, 1, true);           // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // Byte rate
  view.setUint16(32, 2, true);           // Block align
  view.setUint16(34, 16, true);          // Bits per sample
  
  // data chunk
  view.setUint32(36, 0x64617461, false); // "data"
  view.setUint32(40, len, true);         // length
  
  // Write PCM data
  for (let i = 0; i < len; i++) {
    view.setUint8(44 + i, binaryString.charCodeAt(i));
  }
  
  const blob = new Blob([buffer], { type: 'audio/wav' });
  return URL.createObjectURL(blob);
}

/**
 * Converts PCM base64 string to an MP3 Blob using lamejs.
 */
export function pcmToMp3Blob(base64Pcm: string, sampleRate: number = 24000): Blob {
  const binaryString = window.atob(base64Pcm);
  const len = binaryString.length;
  const samples = new Int16Array(len / 2);
  
  // Convert binary string to Int16Array (PCM16)
  for (let i = 0; i < len; i += 2) {
    const low = binaryString.charCodeAt(i);
    const high = binaryString.charCodeAt(i + 1);
    samples[i / 2] = low | (high << 8);
  }

  const mp3encoder = new (lamejs as any).Mp3Encoder(1, sampleRate, 128);
  const mp3Data = [];
  
  const sampleBlockSize = 576; // Default block size for LAME
  for (let i = 0; i < samples.length; i += sampleBlockSize) {
    const sampleChunk = samples.subarray(i, i + sampleBlockSize);
    const mp3buf = mp3encoder.encodeBuffer(sampleChunk);
    if (mp3buf.length > 0) {
      mp3Data.push(new Uint8Array(mp3buf));
    }
  }
  
  const endBuf = mp3encoder.flush();
  if (endBuf.length > 0) {
    mp3Data.push(new Uint8Array(endBuf));
  }

  return new Blob(mp3Data, { type: 'audio/mp3' });
}

/**
 * Generates speech via the Gemini TTS API (Frontend).
 */
export async function generateSpeech(
  text: string, 
  voice: 'Charon' | 'Kore' | 'Puck' | 'Fenrir' | 'Zephyr' = 'Charon',
  pitch: number = 0,
  speed: number = 1.0
): Promise<{ url: string; raw: string } | null> {
  try {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error("API Key is missing. Please add GEMINI_API_KEY to 'Settings > Secrets' in the bottom left.");
    }
    
    // Use neural directives as instructions for the model to avoid 400 errors from raw params
    const speedLabel = speed < 0.8 ? "slowly" : speed > 1.2 ? "fast" : "";
    const pitchLabel = pitch < -5 ? "with a deep voice" : pitch > 5 ? "with a high-pitched voice" : "";
    const directive = speedLabel || pitchLabel ? `Speak ${speedLabel} ${pitchLabel}: ` : "";
    const neuralPrompt = `${directive}${text}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-tts-preview",
      contents: [{ role: 'user', parts: [{ text: neuralPrompt }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voice || 'Charon' }
          }
        }
      }
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    
    if (base64Audio) {
      return {
        url: pcmToWavUrl(base64Audio, 24000),
        raw: base64Audio
      };
    } else {
      throw new Error("The model did not return any audio data. This may be due to safety filters or script content.");
    }
  } catch (error: any) {
    console.error("TTS generation failed:", error);
    // Extract a cleaner message for the user if it's an API error
    const message = error.message || "Unknown API error";
    if (message.includes("API key not valid")) {
      throw new Error("API Key Invalid: Please check that your GEMINI_API_KEY in 'Settings > Secrets' is correct and has not expired.");
    }
    throw error;
  }
}

/**
 * AI script enhancement via Gemini API (Frontend).
 */
export async function enhanceScriptWithAI(script: string, emotion: string): Promise<string | null> {
  try {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error("API Key missing. Please check your project secrets.");
    }

    const prompt = `Rewrite this script to sound ${emotion || 'expressive'} and professional. Add natural pauses. Script: ${script}`;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [{ role: 'user', parts: [{ text: prompt }] }]
    });

    return response.text || null;
  } catch (error) {
    console.error("Script enhancement failed:", error);
    throw error;
  }
}

/**
 * Automatically detects the appropriate emotion for a script and adds a directive.
 */
export async function autoDetectEmotion(script: string): Promise<{ enhancedScript: string; detectedEmotion: string } | null> {
  try {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error("API Key missing.");
    }

    const prompt = `Analyze the following script content and determine the single most appropriate emotion for a text-to-speech reading (e.g., 'cheerful', 'dramatic', 'professional', 'epic', 'calm', 'urgent'). 
      Return ONLY a JSON object with two fields: 
      1. "emotion": the identified emotion.
      2. "rewrittenScript": the original script prepended with a directive like 'Speak [emotion]: '.
      Script: ${script}`;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: {
        responseMimeType: "application/json"
      }
    });

    const result = JSON.parse(response.text || "{}");
    if (result.emotion && result.rewrittenScript) {
      return {
        detectedEmotion: result.emotion,
        enhancedScript: result.rewrittenScript
      };
    }
    return null;
  } catch (error) {
    console.error("Auto-emotion detection failed:", error);
    return null; // Fallback to original script if detection fails
  }
}
