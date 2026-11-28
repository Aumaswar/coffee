import { useEffect } from 'react';
import {
  AlertCircle,
  Disc3,
  Loader2,
  Pause,
  Play,
  Shuffle,
  SkipBack,
  SkipForward,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useAudioPlayer } from '../context/AudioPlayerContext';
import { useSoundEffect } from '../context/SoundContext';
import { formatTime } from '../utils/formatTime';

export default function PlayerBar({ onSelectPlayingAlbum }) {
  const {
    currentAlbum,
    currentTrack,
    isPlaying,
    isLoading,
    currentTime,
    duration,
    volume,
    isMuted,
    isShuffled,
    errorMessage,
    togglePlayPause,
    toggleShuffle,
    playNext,
    playPrev,
    seekTo,
    setVolume,
    toggleMute,
    clearError,
  } = useAudioPlayer();

  const { sfxEnabled, toggleSfx, playNavSound } = useSoundEffect();

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.code !== 'Space') return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'BUTTON' || tag === 'A') {
        return;
      }
      e.preventDefault();
      togglePlayPause();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [togglePlayPause]);

  const progressPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const volumePercent = isMuted ? 0 : Math.round(volume * 100);

  return (
    <footer className="fixed inset-x-0 bottom-0 z-40 border-t border-[#f3eadf]/10 bg-[#110f15]/92 backdrop-blur-xl">
      {errorMessage && (
        <div className="border-b border-[#d495a3]/25 bg-[#241820]/95 px-4 py-1.5 text-xs text-[#f3eadf]/90">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2">
              <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[#d495a3]" />
              <span className="truncate">{errorMessage}</span>
            </div>
            <button
              type="button"
              onClick={clearError}
              aria-label="Dismiss audio notice"
              className="shrink-0 rounded p-0.5 text-[#a69c93] transition hover:text-[#f3eadf]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-3 py-2.5 sm:px-6 md:grid md:grid-cols-[minmax(0,1.2fr)_minmax(0,1.8fr)_minmax(0,1.1fr)] md:items-center md:gap-4 md:py-3">
        {/* Left: Track Artwork & Info */}
        <div className="flex min-w-0 items-center justify-between gap-3 md:justify-start">
          <button
            type="button"
            disabled={!currentAlbum}
            onClick={() => {
              if (currentAlbum && onSelectPlayingAlbum) {
                playNavSound();
                onSelectPlayingAlbum(currentAlbum.id);
              }
            }}
            className="group flex min-w-0 items-center gap-3 text-left disabled:cursor-default"
          >
            <div
              className={`relative h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-[#f3eadf]/15 bg-[#1c1922] sm:h-11 sm:w-11 ${
                isPlaying ? 'shadow-[0_0_16px_rgba(212,149,163,0.28)]' : ''
              }`}
            >
              {currentAlbum?.artwork ? (
                <img
                  src={currentAlbum.artwork}
                  alt={currentAlbum.title}
                  className={`h-full w-full object-cover transition-transform duration-500 ${
                    isPlaying ? 'scale-105' : 'group-hover:scale-105'
                  }`}
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-[#a69c93]/60">
                  <Disc3 className="h-5 w-5" />
                </div>
              )}
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-[#f3eadf] transition-colors group-hover:text-[#e7b8c3]">
                {currentTrack ? currentTrack.title : 'Not playing'}
              </p>
              <p className="truncate text-xs text-[#a69c93]">
                {currentAlbum
                  ? `${currentAlbum.artist} · ${currentAlbum.title}`
                  : 'Select an album to tune in'}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              if (!sfxEnabled) {
                setTimeout(() => playNavSound(), 10);
              }
              toggleSfx();
            }}
            title={sfxEnabled ? 'Mute menu sound effects' : 'Enable menu sound effects'}
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-mono-tech text-[10px] transition md:hidden ${
              sfxEnabled
                ? 'border-[#d495a3]/40 bg-[#d495a3]/15 text-[#f3eadf]'
                : 'border-[#f3eadf]/12 bg-transparent text-[#a69c93]'
            }`}
          >
            <Sparkles className="h-3 w-3" />
            <span>{sfxEnabled ? 'SFX' : 'OFF'}</span>
          </button>
        </div>

        {/* Center: Playback Controls & Sleek Seek Bar */}
        <div className="flex flex-col items-center gap-1.5">
          <div className="flex items-center gap-3.5">
            <button
              type="button"
              onClick={() => {
                playNavSound();
                toggleShuffle();
              }}
              aria-label={isShuffled ? 'Disable shuffle' : 'Enable shuffle'}
              aria-pressed={isShuffled}
              title={isShuffled ? 'Shuffle: On' : 'Shuffle: Off'}
              className={`relative rounded-full p-1.5 transition active:scale-90 ${
                isShuffled
                  ? 'bg-[#d495a3]/18 text-[#d495a3] ring-1 ring-[#d495a3]/40'
                  : 'text-[#a69c93] hover:bg-[#f3eadf]/8 hover:text-[#f3eadf]'
              }`}
            >
              <Shuffle className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                playNavSound();
                playPrev();
              }}
              aria-label="Previous track"
              className="rounded-full p-1.5 text-[#a69c93] transition hover:bg-[#f3eadf]/8 hover:text-[#f3eadf] active:scale-90"
            >
              <SkipBack className="h-4 w-4 fill-current" />
            </button>

            <button
              type="button"
              onClick={() => {
                playNavSound();
                togglePlayPause();
              }}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#d495a3]/50 bg-[#d495a3]/20 text-[#f3eadf] shadow-[0_0_20px_rgba(212,149,163,0.18)] transition hover:border-[#d495a3] hover:bg-[#d495a3]/32 active:scale-92"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin text-[#f3eadf]" />
              ) : isPlaying ? (
                <Pause className="h-4 w-4 fill-current" />
              ) : (
                <Play className="ml-0.5 h-4 w-4 fill-current" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                playNavSound();
                playNext();
              }}
              aria-label="Next track"
              className="rounded-full p-1.5 text-[#a69c93] transition hover:bg-[#f3eadf]/8 hover:text-[#f3eadf] active:scale-90"
            >
              <SkipForward className="h-4 w-4 fill-current" />
            </button>

            <span className="w-6" aria-hidden="true" />
          </div>

          {/* Seek / Progress Row */}
          <div className="flex w-full max-w-md items-center gap-2.5">
            <span className="w-9 text-right font-mono-tech text-[11px] text-[#a69c93]">
              {formatTime(currentTime)}
            </span>

            <div className="relative flex h-5 flex-1 items-center">
              <div className="pointer-events-none h-1 w-full overflow-hidden rounded-full bg-[#f3eadf]/14">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#d495a3] to-[#b4a0cc]"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <input
                type="range"
                aria-label="Seek audio position"
                min={0}
                max={duration > 0 ? duration : 100}
                step={0.1}
                value={duration > 0 ? Math.min(currentTime, duration) : 0}
                disabled={!duration}
                onChange={(e) => seekTo(parseFloat(e.target.value))}
                className="coffee-range absolute inset-0 z-10 h-full w-full cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
              />
            </div>

            <span className="w-9 font-mono-tech text-[11px] text-[#a69c93]">
              {duration > 0 ? formatTime(duration) : currentTrack?.duration || '0:00'}
            </span>
          </div>
        </div>

        {/* Right: Volume, Mute & Independent Interface SFX Toggle */}
        <div className="hidden items-center justify-end gap-3 md:flex">
          <button
            type="button"
            onClick={() => {
              if (!sfxEnabled) {
                setTimeout(() => playNavSound(), 10);
              }
              toggleSfx();
            }}
            title={sfxEnabled ? 'Disable menu sound effects' : 'Enable menu sound effects'}
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono-tech text-[10px] tracking-wide transition ${
              sfxEnabled
                ? 'border-[#d495a3]/35 bg-[#d495a3]/12 text-[#f3eadf] hover:border-[#d495a3]/65'
                : 'border-[#f3eadf]/12 bg-transparent text-[#a69c93] hover:text-[#f3eadf]'
            }`}
          >
            <Sparkles className="h-3 w-3 text-[#d495a3]" />
            <span>SFX {sfxEnabled ? 'ON' : 'OFF'}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleMute}
              aria-label={isMuted || volume === 0 ? 'Unmute music' : 'Mute music'}
              className="rounded-full p-1.5 text-[#a69c93] transition hover:bg-[#f3eadf]/8 hover:text-[#f3eadf]"
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="h-4 w-4 text-[#d495a3]" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
            </button>

            <div className="relative flex h-5 w-24 items-center">
              <div className="pointer-events-none h-1 w-full overflow-hidden rounded-full bg-[#f3eadf]/14">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#f3eadf] to-[#d495a3]"
                  style={{ width: `${volumePercent}%` }}
                />
              </div>
              <input
                type="range"
                aria-label="Music volume"
                min={0}
                max={1}
                step={0.01}
                value={isMuted ? 0 : volume}
                onChange={(e) => setVolume(parseFloat(e.target.value))}
                className="coffee-range absolute inset-0 z-10 h-full w-full cursor-pointer"
              />
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
