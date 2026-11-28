import { useEffect, useMemo, useRef, useState } from 'react';
import { ListPlus, Play, Search, X } from 'lucide-react';
import SwipeQueueRow from './SwipeQueueRow';

export default function SearchPanel({ albums, onClose, onPlay, onQueue }) {
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return [];
    const matches = [];
    albums.forEach((album) => {
      (album.tracks || []).forEach((track) => {
        const hay = `${track.title} ${album.title} ${album.artist}`.toLowerCase();
        if (hay.includes(needle)) {
          matches.push({ album, track });
        }
      });
    });
    return matches.slice(0, 12);
  }, [albums, query]);

  return (
    <div className="animate-panel-in absolute right-0 z-30 mt-3 w-[min(100vw-2.5rem,26rem)] overflow-hidden rounded-2xl border border-[#f3eadf]/12 bg-[#141218]/95 shadow-[0_24px_60px_rgba(0,0,0,0.55)] backdrop-blur-md">
      <div className="flex items-center gap-2 border-b border-[#f3eadf]/10 px-3 py-2.5">
        <Search className="h-3.5 w-3.5 shrink-0 text-[#d495a3]" />
        <input
          ref={inputRef}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search a song..."
          aria-label="Search songs"
          className="w-full bg-transparent text-sm text-[#f3eadf] outline-none placeholder:text-[#a69c93]"
        />
        <button
          type="button"
          onClick={onClose}
          aria-label="Close search"
          className="rounded-full p-1 text-[#a69c93] transition hover:bg-[#f3eadf]/8 hover:text-[#f3eadf]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="max-h-80 overflow-y-auto p-2">
        {!query.trim() && (
          <p className="px-2 py-6 text-center font-serif-editorial text-base italic text-[#c9bfb4]">
            Find a song, then play it or add it to the queue.
          </p>
        )}
        {query.trim() && results.length === 0 && (
          <p className="px-2 py-6 text-center text-sm text-[#a69c93]">Nothing on this frequency.</p>
        )}
        <ul className="space-y-1">
          {results.map(({ album, track }) => (
            <li key={`${album.id}:${track.id}`}>
              <SwipeQueueRow onQueue={() => onQueue(album.id, track.id)}>
                <div className="flex items-center gap-2 rounded-xl bg-[#141218] px-2 py-2">
                  <img
                    src={album.artwork}
                    alt=""
                    className="h-9 w-9 shrink-0 rounded-md object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-[#f3eadf]">{track.title}</p>
                    <p className="truncate text-[11px] text-[#a69c93]">
                      {album.artist} · {album.title}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Play ${track.title}`}
                    onClick={() => onPlay(album.id, track.id)}
                    className="rounded-full p-1.5 text-[#a69c93] transition hover:bg-[#f3eadf]/8 hover:text-[#f3eadf]"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Queue ${track.title}`}
                    onClick={() => onQueue(album.id, track.id)}
                    className="rounded-full p-1.5 text-[#d495a3] transition hover:bg-[#d495a3]/15"
                  >
                    <ListPlus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </SwipeQueueRow>
            </li>
          ))}
        </ul>
        {results.length > 0 && (
          <p className="touch-hint px-2 pt-2 text-right font-mono-tech text-[10px] text-[#a69c93]/80">
            swipe left to queue
          </p>
        )}
      </div>
    </div>
  );
}
