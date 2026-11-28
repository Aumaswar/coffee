import { useEffect, useRef, useState } from 'react';

const FREQUENCIES = ['88.4', '92.7', '97.1', '103.5', '88.4'];

function startRadioStatic() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return () => {};
  const ctx = new AudioCtx();
  const seconds = 2.6;
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    const crackle = Math.random() > 0.988 ? Math.random() * 2 - 1 : 0;
    data[i] = white * 0.4 + last * 0.35 + crackle * 0.9;
  }

  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = 0.65;
  filter.frequency.setValueAtTime(700, ctx.currentTime);
  filter.frequency.linearRampToValueAtTime(2800, ctx.currentTime + 1.3);
  filter.frequency.linearRampToValueAtTime(1200, ctx.currentTime + 2.4);
  const gain = ctx.createGain();
  const now = ctx.currentTime;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.05, now + 0.18);
  gain.gain.setValueAtTime(0.05, now + 1.7);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.55);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start();
  ctx.resume().catch(() => {});

  return () => {
    try {
      source.stop();
    } catch {
      // already stopped
    }
    ctx.close().catch(() => {});
  };
}

export default function TuningSplash({ onFinished }) {
  const canvasRef = useRef(null);
  const [freqIndex, setFreqIndex] = useState(0);
  const [phase, setPhase] = useState('tune');
  const reducedMotion = useRef(
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  useEffect(() => {
    const hold = reducedMotion.current ? 700 : 2500;
    const fade = reducedMotion.current ? 280 : 700;
    const freqTimer = window.setInterval(() => {
      setFreqIndex((prev) => (prev + 1) % FREQUENCIES.length);
    }, 280);

    let stopStatic = () => {};
    if (!reducedMotion.current) {
      stopStatic = startRadioStatic();
    }

    const fadeTimer = window.setTimeout(() => setPhase('out'), hold);
    const doneTimer = window.setTimeout(() => {
      setPhase('gone');
      onFinished();
    }, hold + fade);

    return () => {
      window.clearInterval(freqTimer);
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
      stopStatic();
    };
  }, [onFinished]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || reducedMotion.current) return undefined;
    const ctx = canvas.getContext('2d', { alpha: true });
    let frame = 0;
    let raf = 0;

    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const { width, height } = canvas.getBoundingClientRect();
      if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const image = ctx.createImageData(Math.ceil(width), Math.ceil(height));
      const pixels = image.data;
      for (let i = 0; i < pixels.length; i += 16) {
        const n = Math.random() * 255;
        pixels[i] = n;
        pixels[i + 1] = n * 0.92;
        pixels[i + 2] = n * 0.86;
        pixels[i + 3] = Math.random() > 0.55 ? 28 : 8;
      }
      ctx.putImageData(image, 0, 0);
      ctx.fillStyle = 'rgba(212, 149, 163, 0.13)';
      const band = ((frame * 7) % (height + 80)) - 40;
      ctx.fillRect(0, band, width, 36);
      frame += 1;
      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  if (phase === 'gone') return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Tuning in"
      className={`tuning-splash fixed inset-0 z-[70] flex items-center justify-center bg-[#0b0a0d] ${
        phase === 'out' ? 'tuning-splash-out' : ''
      }`}
    >
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full opacity-80" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(13,12,15,0.15)_0%,_rgba(13,12,15,0.82)_72%)]" />
      <div className="film-grain pointer-events-none absolute inset-0 opacity-70" />

      <div className="relative z-10 flex flex-col items-center px-6 text-center">
        <div className="mb-6 h-16 w-16 rounded-full border border-[#d495a3]/50 shadow-[0_0_30px_rgba(212,149,163,0.25)]">
          <div className="tuning-dial relative h-full w-full rounded-full">
            <span className="absolute left-1/2 top-1/2 h-5 w-px origin-bottom -translate-x-1/2 -translate-y-full bg-[#f3eadf]" />
            <span className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#d495a3]" />
          </div>
        </div>

        <p className="font-mono-tech text-[11px] tracking-[0.42em] text-[#d495a3]">
          {FREQUENCIES[freqIndex]} FM
        </p>
        <h2
          className="mt-3 font-serif-editorial italic text-[#f3eadf]"
          style={{ fontSize: '2.4rem', fontWeight: 300, letterSpacing: '0.08em' }}
        >
          tuning in...
        </h2>
        <p className="mt-2 font-serif-editorial text-lg italic text-[#c9bfb4]">Coffee FM</p>
      </div>
    </div>
  );
}
