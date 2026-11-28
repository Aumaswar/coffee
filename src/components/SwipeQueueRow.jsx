import { useRef, useState } from 'react';

export default function SwipeQueueRow({ onQueue, children }) {
  const [offset, setOffset] = useState(0);
  const [armed, setArmed] = useState(false);
  const justSwiped = useRef(false);
  const onQueueRef = useRef(onQueue);
  onQueueRef.current = onQueue;

  const onPointerDown = (event) => {
    if (event.pointerType === 'mouse') return;
    const startX = event.clientX;
    const startY = event.clientY;
    let locked = null;
    const armedRef = { current: false };

    const move = (ev) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (!locked) {
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
        locked = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      }
      if (locked !== 'x') return;
      const next = Math.max(Math.min(dx, 0), -112);
      armedRef.current = next <= -64;
      setOffset(next);
      setArmed(armedRef.current);
    };

    const end = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      if (locked === 'x' && armedRef.current) {
        justSwiped.current = true;
        onQueueRef.current();
      }
      armedRef.current = false;
      setArmed(false);
      setOffset(0);
    };

    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  };

  return (
    <div className="relative overflow-hidden rounded-xl" style={{ touchAction: 'pan-y' }} onPointerDown={onPointerDown}>
      <div
        className={`absolute inset-0 flex items-center justify-end pr-4 transition-colors ${
          armed ? 'bg-[#d495a3]/35' : 'bg-[#d495a3]/14'
        }`}
      >
        <span className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#f3eadf]">
          Queue
        </span>
      </div>
      <div
        style={{
          transform: `translateX(${offset}px)`,
          transition: offset === 0 ? 'transform 0.22s ease' : 'none',
        }}
        onClickCapture={(event) => {
          if (!justSwiped.current) return;
          justSwiped.current = false;
          event.preventDefault();
          event.stopPropagation();
        }}
        className="relative"
      >
        {children}
      </div>
    </div>
  );
}
