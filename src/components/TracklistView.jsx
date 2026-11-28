import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Disc3, ListPlus, Loader2, Play, Pause } from 'lucide-react';
import { useAudioPlayer } from '../context/AudioPlayerContext';
import { useSoundEffect } from '../context/SoundContext';
import { formatTime } from '../utils/formatTime';
import SwipeQueueRow from './SwipeQueueRow';

export default function TracklistView({
  album,
  albumIndex,
  totalAlbums,
  onBack,
  onSwitchAlbum,
  disabledKeyboard,
}) {
  const {
    currentAlbum,
    currentTrack,
    isPlaying,
    isLoading,
    errorMessage,
    discoveredDurations,
    playTrack,
    togglePlayPause,
    enqueueTrack,
  } = useAudioPlayer();
  const { playNavSound } = useSoundEffect();

  const tracks = Array.isArray(album?.tracks) ? album.tracks : [];
  const [focusedTrackIdx, setFocusedTrackIdx] = useState(0);
  const listContainerRef = useRef(null);
  const trackItemRefs = useRef([]);
  const scrollAnimRef = useRef(null);

  useEffect(() => {
    setFocusedTrackIdx(0);
    if (scrollAnimRef.current) {
      cancelAnimationFrame(scrollAnimRef.current);
      scrollAnimRef.current = null;
    }
    if (listContainerRef.current) {
      listContainerRef.current.scrollTop = 0;
    }
  }, [album?.id]);

  // Smooth eased scroll inside the tracklist container when navigating via keyboard
  useEffect(() => {
    const el = trackItemRefs.current[focusedTrackIdx];
    const container = listContainerRef.current;
    if (!el || !container) return;

    const padding = 20;
    const viewTop = container.scrollTop;
    const rowBounds = el.getBoundingClientRect();
    const elTop = viewTop + rowBounds.top - container.getBoundingClientRect().top - container.clientTop;
    const elBottom = elTop + rowBounds.height;
    const viewBottom = viewTop + container.clientHeight;

    let targetTop = null;
    if (elTop - padding < viewTop) {
      targetTop = Math.max(0, elTop - padding);
    } else if (elBottom + padding > viewBottom) {
      targetTop = Math.min(
        container.scrollHeight - container.clientHeight,
        elBottom + padding - container.clientHeight
      );
    }

    if (targetTop === null || Math.abs(targetTop - viewTop) < 1) return;

    if (scrollAnimRef.current) {
      cancelAnimationFrame(scrollAnimRef.current);
    }

    const startTop = container.scrollTop;
    const distance = targetTop - startTop;
    const duration = 360;
    const startTime = performance.now();

    const step = (now) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // Soft quintic ease-out for a dreamy, non-abrupt glide
      const eased = 1 - Math.pow(1 - t, 4);
      container.scrollTop = startTop + distance * eased;

      if (t < 1) {
        scrollAnimRef.current = requestAnimationFrame(step);
      } else {
        scrollAnimRef.current = null;
      }
    };

    scrollAnimRef.current = requestAnimationFrame(step);

    return () => {
      if (scrollAnimRef.current) {
        cancelAnimationFrame(scrollAnimRef.current);
        scrollAnimRef.current = null;
      }
    };
  }, [focusedTrackIdx]);

  useEffect(() => {
    if (disabledKeyboard) return;

    const handleKeyDown = (e) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        playNavSound();
        onBack();
      } else if (e.key === 'ArrowDown' && tracks.length > 0) {
        e.preventDefault();
        playNavSound();
        setFocusedTrackIdx((prev) => {
          const next = (prev + 1) % tracks.length;
          trackItemRefs.current[next]?.focus({ preventScroll: true });
          return next;
        });
      } else if (e.key === 'ArrowUp' && tracks.length > 0) {
        e.preventDefault();
        playNavSound();
        setFocusedTrackIdx((prev) => {
          const next = (prev - 1 + tracks.length) % tracks.length;
          trackItemRefs.current[next]?.focus({ preventScroll: true });
          return next;
        });
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        playNavSound();
        onSwitchAlbum(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        playNavSound();
        onSwitchAlbum(1);
      } else if (e.key === 'Enter' && tracks[focusedTrackIdx]) {
        if (document.activeElement && document.activeElement.tagName === 'BUTTON') {
          return;
        }
        e.preventDefault();
        playNavSound();
        playTrack(album.id, tracks[focusedTrackIdx].id);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [disabledKeyboard, tracks, focusedTrackIdx, album?.id, onBack, onSwitchAlbum, playNavSound, playTrack]);

  if (!album) return null;

  const isThisAlbumActive = currentAlbum?.id === album.id;
  const isThisAlbumPlaying = isThisAlbumActive && isPlaying;

  return (
    <div className="animate-panel-in mx-auto w-full max-w-4xl px-2 sm:px-4">
      {/* Top station bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            playNavSound();
            onBack();
          }}
          className="inline-flex items-center gap-2 rounded-full border border-[#f3eadf]/12 bg-[#16141b]/85 px-3.5 py-1.5 text-xs text-[#f3eadf]/90 transition hover:border-[#d495a3]/45 hover:bg-[#1e1a24] active:scale-95"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-[#d495a3]" />
          <span>Back to wheel</span>
          <span className="hidden font-mono-tech text-[10px] text-[#a69c93] sm:inline">Esc</span>
        </button>

        {totalAlbums > 1 && (
          <div className="flex items-center gap-1.5 rounded-full border border-[#f3eadf]/10 bg-[#151319]/80 px-2 py-1">
            <button
              type="button"
              onClick={() => {
                playNavSound();
                onSwitchAlbum(-1);
              }}
              aria-label="Previous station"
              className="rounded-full p-1 text-[#a69c93] transition hover:bg-[#f3eadf]/8 hover:text-[#f3eadf] active:scale-90"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-1.5 font-mono-tech text-[11px] text-[#a69c93]">
              Station {albumIndex + 1} / {totalAlbums}
            </span>
            <button
              type="button"
              onClick={() => {
                playNavSound();
                onSwitchAlbum(1);
              }}
              aria-label="Next station"
              className="rounded-full p-1 text-[#a69c93] transition hover:bg-[#f3eadf]/8 hover:text-[#f3eadf] active:scale-90"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {/* Main split panel: Album info + Scrollable Tracklist */}
      <div className="grid gap-6 rounded-2xl border border-[#f3eadf]/10 bg-[#141218]/85 p-5 shadow-[0_24px_60px_rgba(0,0,0,0.55)] backdrop-blur-md md:grid-cols-[240px_1fr] md:p-7">
        {/* Left: Artwork & Album Metadata */}
        <div className="flex flex-col items-center text-center md:items-start md:text-left">
          <div
            className={`relative h-48 w-48 overflow-hidden rounded-2xl border border-[#f3eadf]/15 bg-[#1c1922] sm:h-56 sm:w-56 md:h-60 md:w-60 ${
              isThisAlbumPlaying ? 'animate-ambient-breathe' : ''
            }`}
          >
            <img
              src={album.artwork}
              alt={`${album.title} cover`}
              className="h-full w-full object-cover"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
            <div className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/10" />
          </div>

          <div className="mt-4 w-full">
            <div className="flex items-center justify-center gap-2 font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[#b4a0cc] md:justify-start">
              <span>{album.stationCode || 'FM'}</span>
              {album.year && <span>· {album.year}</span>}
            </div>
            <h2 className="mt-1 font-serif-editorial text-3xl font-medium tracking-tight text-[#f3eadf]">
              {album.title}
            </h2>
            <p className="text-sm text-[#d495a3]">{album.artist}</p>
            <p className="mt-1 font-mono-tech text-xs text-[#a69c93]">
              {tracks.length} {tracks.length === 1 ? 'track' : 'tracks'}
            </p>

            {tracks.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  playNavSound();
                  if (isThisAlbumActive && currentTrack) {
                    togglePlayPause();
                  } else {
                    playTrack(album.id, tracks[0].id);
                  }
                }}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#d495a3]/45 bg-[#d495a3]/18 px-4 py-2.5 text-xs font-medium tracking-wide text-[#f3eadf] transition hover:border-[#d495a3]/80 hover:bg-[#d495a3]/28 active:scale-[0.98]"
              >
                {isThisAlbumPlaying ? (
                  <>
                    <Pause className="h-3.5 w-3.5 fill-current text-[#d495a3]" />
                    <span>Pause station</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 fill-current text-[#d495a3]" />
                    <span>{isThisAlbumActive ? 'Resume station' : 'Play from start'}</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Right: Tracklist (inner scroll keeps full card framed above player bar) */}
        <div className="flex min-w-0 min-h-0 flex-col">
          <div className="mb-3 flex items-center justify-between border-b border-[#f3eadf]/10 pb-2 pr-2 font-mono-tech text-[11px] uppercase tracking-[0.15em] text-[#a69c93]">
            <span>
              Tracklist{' '}
              {tracks.length > 0 && (
                <span className="ml-1.5 text-[#a69c93]/60">
                  ({String(focusedTrackIdx + 1).padStart(2, '0')}/{String(tracks.length).padStart(2, '0')})
                </span>
              )}
            </span>
            <span>Duration</span>
          </div>
          <p className="touch-hint -mt-1 mb-2 pr-2 text-right font-mono-tech text-[10px] tracking-wide text-[#a69c93]/75">
            swipe left to queue
          </p>

          {tracks.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-[#f3eadf]/12 py-12 text-center">
              <Disc3 className="mb-2 h-6 w-6 text-[#a69c93]/60" />
              <p className="text-sm text-[#f3eadf]/80">No tracks added to this album yet.</p>
              <p className="mt-1 text-xs text-[#a69c93]">
                Add track entries inside <code className="text-[#d495a3]">musicLibrary.js</code>.
              </p>
            </div>
          ) : (
            <ul
              ref={listContainerRef}
              className="relative h-[min(395px,calc(100vh-300px))] min-h-0 space-y-1 overflow-x-hidden overflow-y-auto overscroll-y-contain touch-pan-y pr-1.5"
            >
              {tracks.map((track, idx) => {
                const isSelectedTrack =
                  isThisAlbumActive && currentTrack?.id === track.id;
                const isTrackPlaying = isSelectedTrack && isPlaying;
                const isTrackLoading = isSelectedTrack && isLoading;
                const isFocused = idx === focusedTrackIdx;

                const discovered = discoveredDurations[track.id];
                const displayDuration = discovered
                  ? formatTime(discovered)
                  : track.duration || '--:--';

                const rowTone = isSelectedTrack
                  ? 'border border-[#d495a3]/40 bg-[#141218] bg-gradient-to-r from-[#d495a3]/18 via-[#b4a0cc]/10 to-transparent text-[#f3eadf]'
                  : isFocused
                  ? 'border border-[#f3eadf]/16 bg-[#1e1a26] text-[#f3eadf]'
                  : 'border border-transparent bg-[#141218] text-[#f3eadf]/85 hover:bg-[#1c1923] hover:text-[#f3eadf]';

                return (
                  <li key={track.id}>
                    <SwipeQueueRow
                      onQueue={() => {
                        playNavSound();
                        enqueueTrack(album.id, track.id);
                      }}
                    >
                      <div className={`group flex items-center gap-1 rounded-xl pr-2 transition-all duration-300 ease-out ${rowTone}`}>
                        <button
                          ref={(el) => {
                            trackItemRefs.current[idx] = el;
                          }}
                          type="button"
                          onClick={() => {
                            setFocusedTrackIdx(idx);
                            playNavSound();
                            if (isSelectedTrack && !errorMessage) {
                              togglePlayPause();
                            } else {
                              playTrack(album.id, track.id);
                            }
                          }}
                          className="flex min-w-0 flex-1 items-center gap-3.5 px-3.5 py-2.5 text-left focus:outline-none"
                        >
                          <div className="flex h-6 w-6 shrink-0 items-center justify-center">
                            {isTrackLoading ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#d495a3]" />
                            ) : isTrackPlaying ? (
                              <span className="flex items-end gap-0.5">
                                <span className="eq-bar-1 h-3 w-0.5 rounded-full bg-[#d495a3]" />
                                <span className="eq-bar-2 h-3 w-0.5 rounded-full bg-[#f3eadf]" />
                                <span className="eq-bar-3 h-3 w-0.5 rounded-full bg-[#b4a0cc]" />
                              </span>
                            ) : (
                              <>
                                <span
                                  className={`font-mono-tech text-xs group-hover:hidden ${
                                    isSelectedTrack ? 'text-[#d495a3]' : 'text-[#a69c93]'
                                  }`}
                                >
                                  {String(track.number || idx + 1).padStart(2, '0')}
                                </span>
                                <Play className="hidden h-3.5 w-3.5 fill-current text-[#d495a3] group-hover:block" />
                              </>
                            )}
                          </div>

                          <div className="min-w-0">
                            <p
                              className={`truncate text-sm font-medium ${
                                isSelectedTrack ? 'text-[#f3eadf]' : 'text-[#f3eadf]/90'
                              }`}
                            >
                              {track.title}
                            </p>
                            {isSelectedTrack && errorMessage && (
                              <p className="truncate text-[11px] text-[#e7b8c3]/85">
                                audio file not found yet
                              </p>
                            )}
                          </div>
                        </button>

                        <button
                          type="button"
                          aria-label={`Queue ${track.title}`}
                          title="Add to queue"
                          onClick={() => {
                            playNavSound();
                            enqueueTrack(album.id, track.id);
                          }}
                          className="queue-affordance rounded-full p-1.5 text-[#d495a3] transition hover:bg-[#d495a3]/15"
                        >
                          <ListPlus className="h-3.5 w-3.5" />
                        </button>

                        <span
                          className={`shrink-0 pr-1.5 font-mono-tech text-xs ${
                            isSelectedTrack ? 'text-[#d495a3]' : 'text-[#a69c93]'
                          }`}
                        >
                          {displayDuration}
                        </span>
                      </div>
                    </SwipeQueueRow>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
