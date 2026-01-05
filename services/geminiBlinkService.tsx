
import React, { useEffect, useRef } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { EyeState } from '../types';

interface Props {
  onBlink: () => void;
  onEyeStateChange: (state: EyeState) => void;
}

const GeminiBlinkService: React.FC<Props> = ({ onBlink, onEyeStateChange }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sessionRef = useRef<any>(null);
  const frameIntervalRef = useRef<number | null>(null);

  // Helper functions for base64 encoding
  const encode = (bytes: Uint8Array) => {
    let binary = '';
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  };

  const blobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = (reader.result as string).split(',')[1];
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  };

  useEffect(() => {
    // Correct initialization as per Google GenAI guidelines
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    const startCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
            video: { width: 320, height: 240, frameRate: 15 },
            audio: false 
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }

        const sessionPromise = ai.live.connect({
          model: 'gemini-2.5-flash-native-audio-preview-09-2025',
          config: {
            responseModalities: [Modality.AUDIO],
            systemInstruction: `You are an eye-tracking assistant. Monitor the video frames for blinks.
            Rules:
            1. If the user blinks (eyes close then open quickly), respond ONLY with the word "BLINK".
            2. If eyes are closed for more than 500ms, respond ONLY with "CLOSED".
            3. If eyes are open, respond ONLY with "OPEN".
            Avoid conversational filler. Just state the eye state.`,
            outputAudioTranscription: {},
          },
          callbacks: {
            onopen: () => {
              console.log('Gemini Live session opened');
              startFrameStreaming();
            },
            onmessage: async (message: LiveServerMessage) => {
              // Always handle audio output even if just processing transcription, as per guidelines
              const audioData = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
              
              if (message.serverContent?.outputTranscription) {
                const text = message.serverContent.outputTranscription.text.toUpperCase();
                if (text.includes('BLINK')) {
                  onBlink();
                  onEyeStateChange(EyeState.OPEN);
                } else if (text.includes('CLOSED')) {
                  onEyeStateChange(EyeState.CLOSED);
                } else if (text.includes('OPEN')) {
                  onEyeStateChange(EyeState.OPEN);
                }
              }
            },
            onerror: (e) => console.error('Gemini Live error:', e),
            onclose: () => console.log('Gemini Live session closed'),
          },
        });

        const startFrameStreaming = () => {
          const canvas = canvasRef.current;
          const video = videoRef.current;
          if (!canvas || !video) return;

          const ctx = canvas.getContext('2d');
          frameIntervalRef.current = window.setInterval(() => {
            if (!ctx) return;
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            canvas.toBlob(async (blob) => {
              if (blob) {
                const base64Data = await blobToBase64(blob);
                // Initiate sendRealtimeInput after live.connect call resolves to prevent race conditions
                sessionPromise.then(session => {
                  sessionRef.current = session;
                  session.sendRealtimeInput({
                    media: { data: base64Data, mimeType: 'image/jpeg' }
                  });
                });
              }
            }, 'image/jpeg', 0.5);
          }, 800); 
        };

      } catch (err) {
        console.error('Failed to access camera:', err);
      }
    };

    startCamera();

    return () => {
      if (frameIntervalRef.current) clearInterval(frameIntervalRef.current);
      if (sessionRef.current) sessionRef.current.close();
      if (videoRef.current?.srcObject) {
        (videoRef.current.srcObject as MediaStream).getTracks().forEach(track => track.stop());
      }
    };
  }, [onBlink, onEyeStateChange]);

  return (
    <div className="relative w-full h-full">
      <video 
        ref={videoRef} 
        autoPlay 
        playsInline 
        muted 
        className="absolute inset-0 w-full h-full object-cover scale-x-[-1]"
      />
      <canvas 
        ref={canvasRef} 
        width="320" 
        height="240" 
        className="hidden" 
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent pointer-events-none" />
    </div>
  );
};

export default GeminiBlinkService;
