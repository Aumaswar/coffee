import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { stationConfig } from '../config/stationConfig';

const SoundContext = createContext(null);

const SFX_STORAGE_KEY = 'coffee_fm_sfx_enabled';

export function SoundProvider({ children }) {
  const [sfxEnabled, setSfxEnabled] = useState(() => {
    try {
      const saved = localStorage.getItem(SFX_STORAGE_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const audioCtxRef = useRef(null);
  const bufferRef = useRef(null);
  const activeSourceRef = useRef(null);
  const fallbackAudioRef = useRef(null);
  const lastPlayedAtRef = useRef(0);

  useEffect(() => {
    try {
      localStorage.setItem(SFX_STORAGE_KEY, String(sfxEnabled));
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }, [sfxEnabled]);

  // Preload fallback Audio element and prefetch bytes for instant Web Audio decode
  const rawBytesPromiseRef = useRef(null);
  useEffect(() => {
    const audio = new Audio(stationConfig.navigationSoundSrc);
    audio.preload = 'auto';
    audio.volume = stationConfig.navigationSoundVolume;
    fallbackAudioRef.current = audio;

    rawBytesPromiseRef.current = fetch(stationConfig.navigationSoundSrc)
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .catch(() => null);
  }, []);

  const ensureBufferLoaded = useCallback(async () => {
    if (bufferRef.current) return bufferRef.current;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx();
    }
    if (audioCtxRef.current.state === 'suspended') {
      await audioCtxRef.current.resume().catch(() => {});
    }

    try {
      const arrayBuffer = rawBytesPromiseRef.current
        ? await rawBytesPromiseRef.current
        : await fetch(stationConfig.navigationSoundSrc).then((r) => (r.ok ? r.arrayBuffer() : null));
      if (!arrayBuffer) return null;
      // Clone slice because decodeAudioData detaches the ArrayBuffer
      const decoded = await audioCtxRef.current.decodeAudioData(arrayBuffer.slice(0));
      bufferRef.current = decoded;
      return decoded;
    } catch {
      return null;
    }
  }, []);

  const playNavSound = useCallback(() => {
    if (!sfxEnabled) return;

    // Rate-limit slightly so rapid held keys remain crisp without harsh clipping
    const now = performance.now();
    if (now - lastPlayedAtRef.current < 45) return;
    lastPlayedAtRef.current = now;

    if (bufferRef.current && audioCtxRef.current) {
      try {
        if (audioCtxRef.current.state === 'suspended') {
          audioCtxRef.current.resume().catch(() => {});
        }
        if (activeSourceRef.current) {
          try {
            activeSourceRef.current.stop();
          } catch {
            // Already stopped
          }
        }
        const source = audioCtxRef.current.createBufferSource();
        const gain = audioCtxRef.current.createGain();
        gain.gain.value = stationConfig.navigationSoundVolume;
        source.buffer = bufferRef.current;
        source.connect(gain);
        gain.connect(audioCtxRef.current.destination);
        activeSourceRef.current = source;
        source.onended = () => {
          if (activeSourceRef.current === source) {
            activeSourceRef.current = null;
          }
        };
        source.start(0);
        return;
      } catch {
        // Fall through to HTML5 Audio fallback
      }
    }

    // Trigger Web Audio decode for future calls while playing immediately via Audio
    ensureBufferLoaded();
    const fallback = fallbackAudioRef.current;
    if (fallback) {
      try {
        fallback.currentTime = 0;
        fallback.volume = stationConfig.navigationSoundVolume;
        const promise = fallback.play();
        if (promise && typeof promise.catch === 'function') {
          promise.catch(() => {});
        }
      } catch {
        // Ignore browser autoplay restrictions prior to user gesture
      }
    }
  }, [sfxEnabled, ensureBufferLoaded]);

  const toggleSfx = useCallback(() => {
    setSfxEnabled((prev) => !prev);
  }, []);

  return (
    <SoundContext.Provider value={{ sfxEnabled, setSfxEnabled, toggleSfx, playNavSound }}>
      {children}
    </SoundContext.Provider>
  );
}

export function useSoundEffect() {
  const ctx = useContext(SoundContext);
  if (!ctx) {
    throw new Error('useSoundEffect must be used within a SoundProvider');
  }
  return ctx;
}
