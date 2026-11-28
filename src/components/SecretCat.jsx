import { useState } from 'react';
import { Heart } from 'lucide-react';
import { easterEggConfig } from '../config/easterEggConfig';
import { useSoundEffect } from '../context/SoundContext';

export default function SecretCat({ onActivate }) {
  const { playNavSound } = useSoundEffect();
  const [reacting, setReacting] = useState(false);
  const [heartKey, setHeartKey] = useState(0);

  const handleClick = () => {
    playNavSound();
    setReacting(true);
    setHeartKey((k) => k + 1);
    setTimeout(() => setReacting(false), 680);
    onActivate();
  };

  return (
    <div className="fixed right-3 bottom-[114px] z-30 sm:right-5 sm:bottom-[94px]">
      <button
        type="button"
        onClick={handleClick}
        aria-label="A secret cat waiting to be clicked"
        className="group relative flex flex-col items-center justify-center rounded-2xl p-1 opacity-70 transition-all duration-300 hover:scale-105 hover:opacity-100 focus:opacity-100 focus:outline-none"
      >
        {/* Tiny floating heart when clicked */}
        {heartKey > 0 && (
          <span
            key={heartKey}
            className="animate-float-heart pointer-events-none absolute -top-3 right-3 text-[#d495a3]"
          >
            <Heart className="h-4 w-4 fill-current" />
          </span>
        )}

        {easterEggConfig.catLabel && (
          <span className="mb-0.5 rounded-full border border-[#d495a3]/45 bg-[#1b1721]/90 px-2 py-0.5 font-mono-tech text-[9px] tracking-[0.14em] text-[#f3eadf]/90 shadow-sm transition-colors group-hover:border-[#d495a3] group-hover:text-[#f3eadf]">
            {easterEggConfig.catLabel}
          </span>
        )}

        <img
          src={easterEggConfig.catImage}
          alt={easterEggConfig.catAlt}
          className={`h-14 w-14 object-contain drop-shadow-[0_6px_14px_rgba(0,0,0,0.65)] transition-transform duration-300 sm:h-16 sm:w-16 ${
            reacting ? 'animate-cat-react' : 'group-hover:-rotate-3'
          }`}
        />
      </button>
    </div>
  );
}
