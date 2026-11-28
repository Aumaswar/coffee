import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, Volume2, X } from 'lucide-react';
import { easterEggConfig } from '../config/easterEggConfig';
import { useSoundEffect } from '../context/SoundContext';

export default function EasterEggModal({ isOpen, onClose }) {
  const { playNavSound } = useSoundEffect();
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechSupported] = useState(
    () => typeof window !== 'undefined' && 'speechSynthesis' in window
  );
  const [speechError, setSpeechError] = useState(false);
  const [revealKey, setRevealKey] = useState(0);

  // Keep latest callbacks in refs so parent re-renders (e.g. audio timeupdate)
  // NEVER re-trigger the open/narration effect.
  const onCloseRef = useRef(onClose);
  const playNavSoundRef = useRef(playNavSound);
  useEffect(() => {
    onCloseRef.current = onClose;
    playNavSoundRef.current = playNavSound;
  }, [onClose, playNavSound]);

  const paragraphs = useMemo(() => {
    const rawParagraphs = String(easterEggConfig.message || '')
      .trim()
      .split(/\n\s*\n/)
      .filter(Boolean);

    let runningIdx = 0;
    return rawParagraphs.map((para) => {
      const words = para.trim().split(/\s+/).filter(Boolean);
      const indexedWords = words.map((word) => ({
        word,
        idx: runningIdx++,
      }));
      return indexedWords;
    });
  }, []);

  const totalWords = useMemo(
    () => paragraphs.reduce((sum, para) => sum + para.length, 0),
    [paragraphs]
  );

  const stopSpeech = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore cleanup errors
      }
    }
    setIsSpeaking(false);
  }, []);

  // Speak the configured message using Web Speech API WITHOUT pausing/altering music
  const speakMessage = useCallback(() => {
    if (!speechSupported) {
      setSpeechError(true);
      return;
    }

    try {
      const synth = window.speechSynthesis;
      if (synth.speaking || synth.pending) {
        synth.cancel();
      }

      const startUtterance = () => {
        const utterance = new SpeechSynthesisUtterance(easterEggConfig.message);
        const speechCfg = easterEggConfig.speech || {};
        utterance.rate = speechCfg.rate ?? 0.94;
        utterance.pitch = speechCfg.pitch ?? 1.04;
        utterance.volume = speechCfg.volume ?? 0.95;
        utterance.lang = speechCfg.lang || 'en-US';

        const voices = synth.getVoices ? synth.getVoices() : [];
        if (voices.length > 0) {
          const preferred =
            voices.find(
              (v) =>
                v.lang?.startsWith('en') &&
                /natural|samantha|victoria|karen|aria|jenny|google/i.test(v.name)
            ) || voices.find((v) => v.lang?.startsWith('en'));
          if (preferred) {
            utterance.voice = preferred;
          }
        }

        utterance.onstart = () => {
          setSpeechError(false);
          setIsSpeaking(true);
        };
        utterance.onend = () => {
          setIsSpeaking(false);
        };
        utterance.onerror = (ev) => {
          // 'interrupted' or 'canceled' is expected when closing/replaying
          if (ev?.error === 'interrupted' || ev?.error === 'canceled') {
            setIsSpeaking(false);
            return;
          }
          setIsSpeaking(false);
          setSpeechError(true);
        };

        setIsSpeaking(true);
        synth.speak(utterance);
      };

      // Small delay avoids Chromium silently dropping utterances right after cancel()
      setTimeout(startUtterance, 60);
    } catch {
      setIsSpeaking(false);
      setSpeechError(true);
    }
  }, [speechSupported]);

  useEffect(() => {
    if (!isOpen) {
      stopSpeech();
      return;
    }

    setRevealKey((k) => k + 1);
    setSpeechError(false);
    speakMessage();

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        playNavSoundRef.current();
        onCloseRef.current();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      stopSpeech();
    };
  }, [isOpen, speakMessage, stopSpeech]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#09080c]/75 px-4 pb-20 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={easterEggConfig.panelTitle}
      onClick={() => {
        playNavSound();
        onClose();
      }}
    >
      <div
        className="animate-panel-in relative w-full max-w-lg overflow-hidden rounded-3xl border border-[#d495a3]/30 bg-gradient-to-b from-[#1b1721]/95 to-[#121016]/98 p-6 shadow-[0_30px_80px_rgba(0,0,0,0.8),0_0_45px_rgba(212,149,163,0.14)] sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pointer-events-none absolute -top-20 -right-20 h-44 w-44 rounded-full bg-[#d495a3]/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-20 h-44 w-44 rounded-full bg-[#b4a0cc]/15 blur-3xl" />

        {/* Header */}
        <div className="relative flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#d495a3]/25 bg-[#231d29]">
              <img
                src={easterEggConfig.catImage}
                alt={easterEggConfig.catAlt}
                className={`h-9 w-9 object-contain ${isSpeaking ? 'animate-cat-react' : ''}`}
              />
            </div>
            <div>
              <p className="font-mono-tech text-[10px] uppercase tracking-[0.22em] text-[#b4a0cc]">
                secret transmission
              </p>
              <h3 className="font-serif-editorial text-2xl font-medium text-[#f3eadf]">
                {easterEggConfig.panelTitle}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              playNavSound();
              onClose();
            }}
            aria-label="Close secret note"
            className="rounded-full border border-[#f3eadf]/12 bg-[#1e1a24] p-1.5 text-[#a69c93] transition hover:border-[#d495a3]/45 hover:text-[#f3eadf]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Visual Message with Gentle Word-Reveal Animation */}
        <div
          key={revealKey}
          className="relative mt-5 max-h-[54vh] space-y-4 overflow-y-auto rounded-2xl border border-[#f3eadf]/8 bg-[#0f0d13]/70 p-5"
        >
          {paragraphs.map((paraWords, pIdx) => (
            <p
              key={`${revealKey}-p-${pIdx}`}
              className="font-serif-editorial text-lg leading-relaxed text-[#f3eadf]/95 sm:text-xl"
            >
              {paraWords.map(({ word, idx }) => (
                <span
                  key={`${revealKey}-${idx}`}
                  className="animate-word-reveal mr-[0.28em]"
                  style={{ animationDelay: `${Math.min(idx * 32, 4200)}ms` }}
                >
                  {word}
                </span>
              ))}
            </p>
          ))}

          {easterEggConfig.signOff && (
            <p
              className="animate-word-reveal pt-1 text-right font-serif-editorial text-base italic text-[#d495a3]"
              style={{ animationDelay: `${Math.min(totalWords * 32 + 120, 4400)}ms` }}
            >
              — {easterEggConfig.signOff}
            </p>
          )}
        </div>

        {/* Footer Controls */}
        <div className="relative mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-mono-tech text-[11px] text-[#a69c93]">
            {!speechSupported || speechError ? (
              <span>Voice narration unavailable in this browser.</span>
            ) : isSpeaking ? (
              <span className="inline-flex items-center gap-1.5 text-[#d495a3]">
                <Volume2 className="h-3.5 w-3.5 animate-pulse" />
                <span>Speaking gently…</span>
              </span>
            ) : (
              <span>Music stays playing uninterrupted.</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                playNavSound();
                setRevealKey((k) => k + 1);
                speakMessage();
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#d495a3]/40 bg-[#d495a3]/15 px-3.5 py-1.5 text-xs font-medium text-[#f3eadf] transition hover:border-[#d495a3]/80 hover:bg-[#d495a3]/25 active:scale-95"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#d495a3]" />
              <span>Replay narration</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playNavSound();
                onClose();
              }}
              className="rounded-full border border-[#f3eadf]/14 bg-[#1c1922] px-3.5 py-1.5 text-xs text-[#f3eadf]/85 transition hover:border-[#f3eadf]/30 hover:text-[#f3eadf] active:scale-95"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
