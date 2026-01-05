
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Square, Settings, Eye, Music, ChevronRight, Activity, Camera, Info } from 'lucide-react';
import * as Tone from 'tone';
import { SONGS } from './constants';
import { Song, PlaybackMode, EyeState } from './types';
import GeminiBlinkService from './services/geminiBlinkService';

const App: React.FC = () => {
  const [selectedSong, setSelectedSong] = useState<Song>(SONGS[0]);
  const [currentNoteIndex, setCurrentNoteIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [eyeState, setEyeState] = useState<EyeState>(EyeState.UNKNOWN);
  const [playbackMode, setPlaybackMode] = useState<PlaybackMode>(PlaybackMode.FERMATA);
  const [isServiceActive, setIsServiceActive] = useState(false);
  const [showInstructions, setShowInstructions] = useState(true);
  
  const synthRef = useRef<Tone.PolySynth | null>(null);
  const lastBlinkTime = useRef<number>(0);
  // Fix: Changed NodeJS.Timeout to number for browser environment compatibility
  const continuousTimerRef = useRef<number | null>(null);

  // Initialize Synth
  useEffect(() => {
    synthRef.current = new Tone.PolySynth(Tone.Synth).toDestination();
    return () => {
      synthRef.current?.dispose();
    };
  }, []);

  const playNote = useCallback((index: number) => {
    if (!synthRef.current || index >= selectedSong.notes.length) return;
    
    const note = selectedSong.notes[index];
    synthRef.current.triggerAttackRelease(note.pitch, note.duration);
    setCurrentNoteIndex(index);
    
    // Check if we finished the song
    if (index === selectedSong.notes.length - 1) {
        setTimeout(() => setIsPlaying(false), 1000);
    }
  }, [selectedSong]);

  const advanceNote = useCallback(() => {
    setCurrentNoteIndex(prev => {
      const next = prev + 1;
      if (next < selectedSong.notes.length) {
        playNote(next);
        return next;
      }
      return prev;
    });
  }, [selectedSong.notes.length, playNote]);

  // Handle Eye Logic
  useEffect(() => {
    if (!isPlaying) return;

    if (eyeState === EyeState.CLOSED) {
        // Start continuous playback if eyes stay closed
        if (!continuousTimerRef.current) {
            // Fix: Use window.setInterval and store as number
            continuousTimerRef.current = window.setInterval(() => {
                advanceNote();
            }, (60000 / selectedSong.bpm) * 1.5); // Adjust for tempo
        }
        setPlaybackMode(PlaybackMode.CONTINUOUS);
    } else {
        // Stop continuous playback
        if (continuousTimerRef.current) {
            clearInterval(continuousTimerRef.current);
            continuousTimerRef.current = null;
        }
        setPlaybackMode(PlaybackMode.FERMATA);
    }

    return () => {
        if (continuousTimerRef.current) clearInterval(continuousTimerRef.current);
    };
  }, [eyeState, isPlaying, advanceNote, selectedSong.bpm]);

  const onBlinkDetected = useCallback(() => {
    const now = Date.now();
    if (now - lastBlinkTime.current < 300) return; // Debounce
    lastBlinkTime.current = now;

    if (isPlaying) {
      advanceNote();
    }
  }, [isPlaying, advanceNote]);

  const startPerformance = async () => {
    await Tone.start();
    setIsPlaying(true);
    setCurrentNoteIndex(0);
    playNote(0);
    setIsServiceActive(true);
  };

  const stopPerformance = () => {
    setIsPlaying(false);
    setIsServiceActive(false);
    setCurrentNoteIndex(0);
    if (continuousTimerRef.current) {
        clearInterval(continuousTimerRef.current);
        continuousTimerRef.current = null;
    }
  };

  return (
    <div className="min-h-screen bg-neutral-950 text-white flex flex-col font-sans">
      {/* Header */}
      <header className="border-b border-white/10 p-6 flex items-center justify-between sticky top-0 bg-neutral-950/80 backdrop-blur-xl z-50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <Music className="text-white w-6 h-6" />
          </div>
          <h1 className="text-2xl font-serif font-bold tracking-tight">Blink Harmonic</h1>
        </div>
        
        <div className="flex items-center gap-4">
          <div className={`px-4 py-2 rounded-full border border-white/10 flex items-center gap-2 text-sm font-medium ${isServiceActive ? 'text-green-400' : 'text-neutral-500'}`}>
            <Activity className={`w-4 h-4 ${isServiceActive ? 'animate-pulse' : ''}`} />
            {isServiceActive ? 'AI Tracking Active' : 'AI Offline'}
          </div>
          <button 
            onClick={() => setShowInstructions(!showInstructions)}
            className="p-2 hover:bg-white/5 rounded-full transition-colors"
          >
            <Info className="w-6 h-6 text-neutral-400" />
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full p-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Section: Video and Controls */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          <div className="relative aspect-video bg-neutral-900 rounded-3xl overflow-hidden border border-white/10 shadow-2xl">
            {isServiceActive ? (
                <GeminiBlinkService 
                    onBlink={onBlinkDetected} 
                    onEyeStateChange={setEyeState} 
                />
            ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-neutral-500 gap-4">
                    <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center">
                        <Camera className="w-8 h-8" />
                    </div>
                    <p className="font-medium">Camera preview inactive</p>
                </div>
            )}
            
            {/* Eye State Indicator Overlay */}
            <div className="absolute top-4 left-4 flex items-center gap-2 px-3 py-1.5 bg-black/60 backdrop-blur-md rounded-full border border-white/10">
                <Eye className={`w-4 h-4 ${eyeState === EyeState.CLOSED ? 'text-indigo-400' : 'text-white'}`} />
                <span className="text-xs font-bold uppercase tracking-widest">
                    {eyeState === EyeState.UNKNOWN ? 'Calibrating...' : eyeState}
                </span>
            </div>

            <div className="absolute bottom-4 right-4 px-3 py-1.5 bg-black/60 backdrop-blur-md rounded-full border border-white/10">
                <span className="text-[10px] text-white/50 uppercase tracking-widest font-bold">
                    Mode: <span className="text-indigo-400">{playbackMode}</span>
                </span>
            </div>
          </div>

          <div className="bg-neutral-900/50 p-6 rounded-3xl border border-white/10 space-y-4">
            <h3 className="text-sm font-bold text-neutral-400 uppercase tracking-widest">Performance Settings</h3>
            <div className="space-y-4">
                <div>
                    <label className="block text-xs font-medium text-neutral-500 mb-2 uppercase">Selected Piece</label>
                    <div className="grid grid-cols-1 gap-2">
                        {SONGS.map(song => (
                            <button
                                key={song.id}
                                onClick={() => {
                                    setSelectedSong(song);
                                    setCurrentNoteIndex(0);
                                }}
                                className={`w-full text-left p-3 rounded-xl transition-all ${
                                    selectedSong.id === song.id 
                                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' 
                                    : 'bg-white/5 text-neutral-400 hover:bg-white/10'
                                }`}
                            >
                                <div className="text-sm font-bold">{song.title}</div>
                                <div className="text-[10px] opacity-70">{song.composer}</div>
                            </button>
                        ))}
                    </div>
                </div>
            </div>
            
            <button 
                onClick={isPlaying ? stopPerformance : startPerformance}
                className={`w-full py-4 rounded-2xl flex items-center justify-center gap-3 transition-all active:scale-[0.98] ${
                    isPlaying 
                    ? 'bg-red-500/10 border border-red-500/30 text-red-500 hover:bg-red-500/20' 
                    : 'bg-white text-black font-bold hover:bg-neutral-200'
                }`}
            >
                {isPlaying ? <Square className="fill-current w-5 h-5" /> : <Play className="fill-current w-5 h-5" />}
                {isPlaying ? 'Stop Performance' : 'Start Performance'}
            </button>
          </div>
        </div>

        {/* Right Section: Sheet Music */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          <div className="bg-white rounded-3xl p-8 min-h-[400px] flex flex-col relative overflow-hidden shadow-[0_0_50px_rgba(255,255,255,0.05)] border border-white/10">
             <div className="flex justify-between items-start mb-12">
                <div>
                    <h2 className="text-neutral-900 text-3xl font-serif font-bold italic">{selectedSong.title}</h2>
                    <p className="text-neutral-500 font-medium">{selectedSong.composer}</p>
                </div>
                <div className="text-neutral-300 font-mono text-xl">
                   ♩ = {selectedSong.bpm}
                </div>
             </div>

             {/* Sheet Music Visualization */}
             <div className="flex-1 flex flex-wrap gap-x-4 gap-y-12 items-center justify-center content-center max-w-4xl mx-auto">
                {selectedSong.notes.map((note, idx) => (
                    <div 
                        key={idx}
                        className={`relative transition-all duration-300 transform ${
                            idx === currentNoteIndex 
                            ? 'scale-150 -translate-y-2' 
                            : idx < currentNoteIndex 
                                ? 'opacity-20' 
                                : 'opacity-60 grayscale'
                        }`}
                    >
                        {/* Note Symbol Mockup */}
                        <div className="flex flex-col items-center">
                            <div className={`w-1 h-12 bg-neutral-900 rounded-full mb-1 ${idx === currentNoteIndex ? 'bg-indigo-600' : ''}`} />
                            <div className={`w-5 h-4 bg-neutral-900 rounded-full rotate-[-20deg] ${idx === currentNoteIndex ? 'bg-indigo-600 shadow-xl shadow-indigo-600/40' : ''}`} />
                            <div className="absolute -bottom-6 text-[10px] font-bold text-neutral-400 uppercase">{note.pitch}</div>
                            
                            {/* Fermata sign */}
                            {playbackMode === PlaybackMode.FERMATA && idx === currentNoteIndex && isPlaying && (
                                <div className="absolute -top-6 animate-bounce">
                                    <div className="w-6 h-3 border-t-2 border-indigo-600 rounded-full flex items-center justify-center">
                                        <div className="w-1 h-1 bg-indigo-600 rounded-full" />
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                ))}
             </div>

             {/* Progress Indicator */}
             <div className="mt-12 h-1 bg-neutral-100 rounded-full overflow-hidden">
                <div 
                    className="h-full bg-indigo-600 transition-all duration-500 ease-out"
                    style={{ width: `${((currentNoteIndex + 1) / selectedSong.notes.length) * 100}%` }}
                />
             </div>
          </div>

          {/* Tips Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
             <div className="bg-indigo-600/10 border border-indigo-500/20 p-5 rounded-2xl flex gap-4">
                <div className="w-10 h-10 rounded-full bg-indigo-500/20 flex items-center justify-center shrink-0">
                    <ChevronRight className="text-indigo-400 w-6 h-6" />
                </div>
                <div>
                    <h4 className="font-bold text-indigo-300 text-sm uppercase tracking-wider mb-1">Quick Release</h4>
                    <p className="text-neutral-400 text-xs leading-relaxed">A quick blink releases the current held note (fermata) and plays the next one.</p>
                </div>
             </div>
             <div className="bg-emerald-600/10 border border-emerald-500/20 p-5 rounded-2xl flex gap-4">
                <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center shrink-0">
                    <Settings className="text-emerald-400 w-6 h-6" />
                </div>
                <div>
                    <h4 className="font-bold text-emerald-300 text-sm uppercase tracking-wider mb-1">Legato Flow</h4>
                    <p className="text-neutral-400 text-xs leading-relaxed">Keep your eyes closed or held steady to bypass the fermata and play continuously.</p>
                </div>
             </div>
          </div>
        </div>
      </main>

      {/* Intro Modal */}
      {showInstructions && (
          <div className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-xl flex items-center justify-center p-6">
            <div className="max-w-xl w-full bg-neutral-900 rounded-3xl border border-white/10 p-8 shadow-2xl">
                <div className="w-16 h-16 bg-indigo-600 rounded-2xl flex items-center justify-center mb-6">
                    <Music className="w-8 h-8 text-white" />
                </div>
                <h2 className="text-3xl font-serif font-bold italic mb-4">Welcome to Blink Harmonic</h2>
                <p className="text-neutral-400 leading-relaxed mb-8">
                    An inclusive instrument for musical expression through visual intent. 
                    Control the tempo and flow of legendary pieces using only your eyes.
                </p>
                
                <div className="space-y-4 mb-10">
                    <div className="flex gap-4">
                        <div className="w-6 h-6 rounded-full bg-indigo-500 flex items-center justify-center text-xs font-bold shrink-0">1</div>
                        <p className="text-sm text-neutral-300">Allow camera access for the AI to track your blinking movements.</p>
                    </div>
                    <div className="flex gap-4">
                        <div className="w-6 h-6 rounded-full bg-indigo-500 flex items-center justify-center text-xs font-bold shrink-0">2</div>
                        <p className="text-sm text-neutral-300"><strong>Blink</strong> to release the current note and advance to the next.</p>
                    </div>
                    <div className="flex gap-4">
                        <div className="w-6 h-6 rounded-full bg-indigo-500 flex items-center justify-center text-xs font-bold shrink-0">3</div>
                        <p className="text-sm text-neutral-300"><strong>Hold eyes closed</strong> to play at a steady continuous tempo.</p>
                    </div>
                </div>

                <button 
                    onClick={() => setShowInstructions(false)}
                    className="w-full py-4 bg-white text-black font-bold rounded-2xl hover:bg-neutral-200 transition-colors"
                >
                    Get Started
                </button>
            </div>
          </div>
      )}
    </div>
  );
};

export default App;
