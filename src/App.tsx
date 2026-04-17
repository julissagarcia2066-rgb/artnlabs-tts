import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Terminal, 
  Sparkles, 
  Play, 
  Pause, 
  RefreshCw, 
  AudioLines,
  Download,
  Trash2,
  Wand2,
  Settings2,
  Volume2,
  Mic2,
  Languages,
  ChevronDown,
  BrainCircuit,
  Zap
} from "lucide-react";
import { generateSpeech, enhanceScriptWithAI, autoDetectEmotion, pcmToMp3Blob } from "./lib/gemini";

type Voice = 'Charon' | 'Kore' | 'Puck' | 'Fenrir' | 'Zephyr';
type AudioFormat = 'wav' | 'mp3';

export default function App() {
  const [script, setScript] = useState("Hello! I am your AI editorial assistant. Type any script here, and I will transform it into high-fidelity speech. You can also use the AI Butler to add emotional depth to your words.");
  const [voice, setVoice] = useState<Voice>('Charon');
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [autoEmotion, setAutoEmotion] = useState(false);
  const [detectedEmotion, setDetectedEmotion] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [rawAudio, setRawAudio] = useState<string | null>(null);
  const [speed, setSpeed] = useState(1);
  const [pitch, setPitch] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showVoiceMenu, setShowVoiceMenu] = useState(false);
  const [showDownloadMenu, setShowDownloadMenu] = useState(false);
  
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const voices: { id: Voice; name: string; gender: string }[] = [
    { id: 'Charon', name: 'Charon', gender: 'Male' },
    { id: 'Fenrir', name: 'Fenrir', gender: 'Male' },
    { id: 'Kore', name: 'Kore', gender: 'Female' },
    { id: 'Puck', name: 'Puck', gender: 'Female' },
    { id: 'Zephyr', name: 'Zephyr', gender: 'Female' },
  ];

  const handleGenerate = async () => {
    if (!script.trim()) return;
    
    setErrorMessage(null);
    setDetectedEmotion(null);
    setIsLoading(true);

    let processingText = script;

    if (autoEmotion) {
      setIsAnalyzing(true);
      try {
        const analysis = await autoDetectEmotion(script);
        if (analysis) {
          processingText = analysis.enhancedScript;
          setDetectedEmotion(analysis.detectedEmotion);
        }
      } catch (err) {
        console.warn("Auto-emotion failed, falling back to original script:", err);
      } finally {
        setIsAnalyzing(false);
      }
    }

    if (audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
    }

    try {
      const result = await generateSpeech(processingText, voice, pitch, speed);
      setIsLoading(false);

      if (result) {
        setAudioUrl(result.url);
        setRawAudio(result.raw);
        if (audioRef.current) {
          audioRef.current.src = result.url;
        } else {
          audioRef.current = new Audio(result.url);
        }
        audioRef.current.play();
        setIsPlaying(true);
        
        audioRef.current.onended = () => setIsPlaying(false);
      }
    } catch (error) {
      setIsLoading(false);
      const msg = (error as Error).message;
      setErrorMessage(msg);
      console.error(error);
    }
  };

  const handleEnhance = async (emotion: string) => {
    setErrorMessage(null);
    setIsEnhancing(true);
    try {
      const enhanced = await enhanceScriptWithAI(script, emotion);
      setIsEnhancing(false);
      if (enhanced) {
        setScript(enhanced);
      } else {
        throw new Error("AI Butler was unable to process the script. Check your API key.");
      }
    } catch (error) {
      setIsEnhancing(false);
      setErrorMessage((error as Error).message);
    }
  };

  const handleDownload = (format: AudioFormat) => {
    if (!audioUrl || !rawAudio) return;
    
    let downloadUrl = audioUrl;
    let extension = 'wav';

    if (format === 'mp3') {
      const mp3Blob = pcmToMp3Blob(rawAudio, 24000);
      downloadUrl = URL.createObjectURL(mp3Blob);
      extension = 'mp3';
    }

    const a = document.createElement("a");
    a.href = downloadUrl;
    a.download = `artnlabs-tts-${Date.now()}.${extension}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    
    if (format === 'mp3') {
      setTimeout(() => URL.revokeObjectURL(downloadUrl), 100);
    }
    setShowDownloadMenu(false);
  };

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = speed;
    }
  }, [speed]);

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  return (
    <div className="min-h-screen p-6 md:p-12 lg:p-20 flex items-center justify-center">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="w-full max-w-6xl flex flex-col gap-10"
      >
        {/* Editorial Header */}
        <header className="editorial-header flex flex-col md:flex-row justify-between items-end gap-6">
          <div className="flex-1">
            <span className="text-[10px] uppercase font-black tracking-[0.3em] luxury-text italic">The Gold Standard in Speech</span>
            <h1 className="text-5xl md:text-7xl font-serif font-black leading-[0.85] tracking-tighter mt-4 max-w-xl text-white">
              TTS Pro <span className="luxury-text">Luxury</span> <span className="text-sm font-sans font-bold italic align-top ml-2 opacity-40">v3.0</span>
            </h1>
          </div>
          <div className="text-right hidden lg:block border-l border-white/10 pl-8">
            <div className="text-4xl font-serif font-black leading-none mb-2 luxury-text">Prestige Audio</div>
            <div className="text-[10px] uppercase font-bold tracking-[0.2em] opacity-40">Neural Master Engine</div>
          </div>
        </header>

        <main className="grid grid-cols-1 lg:grid-cols-[1fr_350px] gap-12">
          {/* Main Input Area */}
          <section className="space-y-8 order-2 lg:order-1">
            <div className="relative">
              <span className="text-[10px] uppercase font-black tracking-[0.3em] luxury-text block mb-4">
                Creative Manuscript
              </span>
              
              <AnimatePresence>
                {errorMessage && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="bg-red-950/30 border-l-4 border-[#FF4E00] p-4 mb-4 relative group"
                  >
                    <p className="text-[10px] text-[#FF4E00] font-black uppercase tracking-[0.2em] pr-8">
                      System Exception: {errorMessage}
                    </p>
                    <button 
                      onClick={() => setErrorMessage(null)}
                      className="absolute top-4 right-4 p-1 rounded-full hover:bg-[#FF4E00]/10 transition-colors"
                      title="Clear Error"
                    >
                      <Trash2 className="w-4 h-4 text-[#FF4E00]" />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>

              <textarea
                value={script}
                onChange={(e) => setScript(e.target.value)}
                placeholder="Enter your script here..."
                className="w-full h-80 bg-white/5 premium-card p-10 font-serif text-2xl resize-none focus:outline-none focus:ring-1 focus:ring-[#D4AF37] transition-all placeholder:italic placeholder:opacity-20 text-white/90"
              />
              <div className="absolute bottom-6 right-8 flex gap-3">
                <button 
                  onClick={() => setScript("")}
                  className="p-2 hover:text-[#D4AF37] transition-colors opacity-40 hover:opacity-100"
                  title="Clear Script"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* controls row */}
            <div className="flex flex-wrap items-center gap-6 pt-4 border-t border-white/10">
              <button
                onClick={handleGenerate}
                disabled={isLoading}
                className="flex-1 md:flex-none h-16 px-10 bg-[#D4AF37] text-black flex items-center justify-center gap-4 hover:bg-white transition-all active:scale-95 disabled:opacity-50 group font-black uppercase tracking-[0.2em] shadow-[0_0_30px_rgba(212,175,55,0.2)]"
              >
                {isLoading ? (
                  <RefreshCw className="w-5 h-5 animate-spin" />
                ) : isPlaying ? (
                  <Pause className="w-5 h-5 fill-current" />
                ) : (
                  <Play className="w-5 h-5 fill-current" />
                )}
                <span className="text-sm">
                  {isAnalyzing ? "Analyzing Essence..." : isPlaying ? "Silence Output" : "Synthesize Audio"}
                </span>
              </button>

              <div className="relative">
                <button
                  onClick={() => setShowDownloadMenu(!showDownloadMenu)}
                  disabled={!audioUrl}
                  className="h-16 px-8 editorial-border flex items-center justify-center gap-3 hover:bg-white/10 transition-all disabled:opacity-30"
                >
                  <Download className="w-5 h-5 luxury-text" />
                  <span className="text-xs font-bold uppercase tracking-wider">Download Master</span>
                  <ChevronDown className={`w-4 h-4 transition-transform ${showDownloadMenu ? 'rotate-180' : ''}`} />
                </button>

                <AnimatePresence>
                  {showDownloadMenu && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 10 }}
                      className="absolute bottom-full left-0 w-full mb-2 bg-[#1A1A1A] editorial-border shadow-2xl z-50 overflow-hidden"
                    >
                      <button
                        onClick={() => handleDownload('mp3')}
                        className="w-full text-left px-5 py-4 text-[10px] font-black uppercase tracking-widest hover:bg-[#D4AF37] hover:text-black transition-colors flex justify-between items-center"
                      >
                        MP3 Format <span className="opacity-50 font-sans italic text-[9px]">Recommended</span>
                      </button>
                      <button
                        onClick={() => handleDownload('wav')}
                        className="w-full text-left px-5 py-4 text-[10px] font-black uppercase tracking-widest hover:bg-[#D4AF37] hover:text-black transition-colors border-t border-white/5"
                      >
                        WAV Mastery
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </section>

          {/* Sidebar Controls */}
          <aside className="space-y-10 order-1 lg:order-2 border-l border-white/10 pl-0 lg:pl-10">
            {/* Voice Selection */}
            <div className="space-y-4">
              <label className="text-[10px] uppercase font-black tracking-[0.3em] luxury-text block flex items-center gap-2">
                <Mic2 className="w-3 h-3" /> Vocal Instrument
              </label>
              <div className="relative">
                <button 
                  onClick={() => setShowVoiceMenu(!showVoiceMenu)}
                  className="w-full h-14 bg-white/5 editorial-border flex items-center justify-between px-5 text-sm font-bold uppercase tracking-widest hover:border-[#D4AF37] transition-all text-white/80"
                >
                  <span className="flex items-center gap-2">
                    {voices.find(v => v.id === voice)?.gender === 'Male' ? 'M' : 'F'} · {voice}
                  </span>
                  <ChevronDown className={`w-4 h-4 luxury-text transition-transform ${showVoiceMenu ? 'rotate-180' : ''}`} />
                </button>
                <AnimatePresence>
                  {showVoiceMenu && (
                    <motion.div 
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 10 }}
                      className="absolute top-full left-0 w-full mt-2 bg-[#111] editorial-border shadow-2xl z-50 overflow-hidden"
                    >
                      {voices.map((v) => (
                        <button
                          key={v.id}
                          onClick={() => {
                            setVoice(v.id);
                            setShowVoiceMenu(false);
                          }}
                          className={`w-full text-left px-5 py-4 text-[10px] font-black uppercase tracking-widest hover:bg-[#D4AF37] hover:text-black transition-colors border-b last:border-0 border-white/5 flex justify-between items-center ${voice === v.id ? 'luxury-text' : 'text-white/60'}`}
                        >
                          {v.name}
                          <span className="opacity-30 font-sans font-medium text-[9px]">{v.gender}</span>
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* AI Butler */}
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <label className="text-[10px] uppercase font-black tracking-[0.3em] luxury-text block flex items-center gap-2">
                  <BrainCircuit className="w-3 h-3" /> Auto-Sentiment
                </label>
                <button 
                  onClick={() => setAutoEmotion(!autoEmotion)}
                  className={`w-10 h-5 rounded-full p-1 transition-colors relative ${autoEmotion ? 'bg-[#D4AF37]' : 'bg-white/10'}`}
                >
                  <motion.div 
                    animate={{ x: autoEmotion ? 20 : 0 }}
                    className={`w-3 h-3 rounded-full shadow-sm ${autoEmotion ? 'bg-black' : 'bg-white'}`}
                  />
                </button>
              </div>
              
              <AnimatePresence>
                {detectedEmotion && (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="bg-[#D4AF37]/10 border border-[#D4AF37]/30 p-3 flex items-center gap-2"
                  >
                    <Zap className="w-3 h-3 luxury-text" />
                    <span className="text-[10px] font-black uppercase tracking-widest luxury-text">
                      Aura Detected: {detectedEmotion}
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="space-y-4">
              <label className="text-[10px] uppercase font-black tracking-[0.3em] luxury-text block flex items-center gap-2">
                <Wand2 className="w-3 h-3" /> AI Butler Tone
              </label>
              <div className="grid grid-cols-2 gap-2">
                {['Cheerful', 'Epic', 'Professional', 'Dramatic', 'Fast-Paced', 'Calm'].map((e) => (
                  <button
                    key={e}
                    onClick={() => handleEnhance(e)}
                    disabled={isEnhancing}
                    className="h-12 border border-white/5 bg-white/2 text-[9px] font-black uppercase tracking-widest hover:bg-[#D4AF37] hover:text-black transition-all disabled:opacity-50 text-white/60"
                  >
                    {isEnhancing ? '...' : e}
                  </button>
                ))}
              </div>
            </div>

            {/* Parameters */}
            <div className="space-y-6 pt-6 border-t border-white/10">
              <label className="text-[10px] uppercase font-black tracking-[0.3em] luxury-text block flex items-center gap-2">
                <Settings2 className="w-3 h-3" /> Precision Settings
              </label>
              <div className="space-y-6">
                <div className="space-y-3">
                  <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest opacity-40">
                    <span>Tempo</span>
                    <span>{speed}x</span>
                  </div>
                  <input 
                    type="range" min="0.5" max="2" step="0.1" 
                    value={speed} onChange={(e) => setSpeed(parseFloat(e.target.value))}
                    className="w-full accent-[#D4AF37] h-1 bg-white/10 rounded-full appearance-none" 
                  />
                </div>

                <div className="space-y-3">
                  <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest opacity-40">
                    <span>Octave Shift</span>
                    <span>{pitch > 0 ? `+${pitch}` : pitch}</span>
                  </div>
                  <input 
                    type="range" min="-20" max="20" step="1" 
                    value={pitch} onChange={(e) => setPitch(parseFloat(e.target.value))}
                    className="w-full accent-[#D4AF37] h-1 bg-white/10 rounded-full appearance-none" 
                  />
                </div>
              </div>
            </div>

            {/* Status Footer */}
            <div className="p-6 bg-[#000] border border-[#D4AF37]/20 shadow-[0_0_20px_rgba(212,175,55,0.1)]">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-2 h-2 rounded-full bg-[#D4AF37] animate-pulse shadow-[0_0_10px_#D4AF37]" />
                <span className="text-[10px] font-black uppercase tracking-widest luxury-text">Neural Link Synchronized</span>
              </div>
              <p className="text-[10px] opacity-40 leading-relaxed font-sans font-medium italic">
                Gemini 3.1 Luxury Edition. 24kHz Studio Quality PCM Output.
              </p>
            </div>
          </aside>
        </main>

        <footer className="pt-10 border-t border-white/10 flex flex-col md:flex-row justify-between gap-4 text-[10px] font-black uppercase tracking-[0.3em] text-white/40">
          <div className="flex items-center gap-2">
            <Volume2 className="w-3 h-3 luxury-text" /> Artnlabs Premium Audio Processing Unit
          </div>
          <div className="flex gap-8">
            <span className="flex items-center gap-2"><Languages className="w-3 h-3" /> Global Distribution ready</span>
            <span className="luxury-text">Artnlabs Product © 2026</span>
          </div>
        </footer>
      </motion.div>
    </div>
  );
}

