import { useCallback, useEffect, useMemo, useState } from 'react';
import { Radio, Search } from 'lucide-react';
import { AudioPlayerProvider, useAudioPlayer } from './context/AudioPlayerContext';
import { SoundProvider, useSoundEffect } from './context/SoundContext';
import { stationConfig } from './config/stationConfig';
import { LASTFM_CHANGE_EVENT, getLastFmSettings } from './services/lastfm';
import StationWheel from './components/StationWheel';
import TracklistView from './components/TracklistView';
import PlayerBar from './components/PlayerBar';
import SecretCat from './components/SecretCat';
import EasterEggModal from './components/EasterEggModal';
import TuningSplash from './components/TuningSplash';
import SearchPanel from './components/SearchPanel';
import LastFmConnect from './components/LastFmConnect';
import QueueToast from './components/QueueToast';

function CoffeeFmShell() {
  const { albums, currentAlbum, isPlaying, queueNotice, playTrack, enqueueTrack } = useAudioPlayer();
  const { playNavSound } = useSoundEffect();

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [openAlbumId, setOpenAlbumId] = useState(null);
  const [isEasterEggOpen, setIsEasterEggOpen] = useState(false);
  const [splashOn, setSplashOn] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [lastFmOpen, setLastFmOpen] = useState(false);
  const [lastFmOn, setLastFmOn] = useState(() => {
    const settings = getLastFmSettings();
    return Boolean(settings.sessionKey && settings.enabled);
  });

  useEffect(() => {
    const sync = () => {
      const settings = getLastFmSettings();
      setLastFmOn(Boolean(settings.sessionKey && settings.enabled));
    };
    window.addEventListener(LASTFM_CHANGE_EVENT, sync);
    return () => window.removeEventListener(LASTFM_CHANGE_EVENT, sync);
  }, []);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
      const tag = event.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      event.preventDefault();
      setSearchOpen(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const openAlbumIndex = useMemo(() => {
    if (!openAlbumId) return -1;
    return albums.findIndex((a) => a.id === openAlbumId);
  }, [albums, openAlbumId]);

  const openAlbum = openAlbumIndex >= 0 ? albums[openAlbumIndex] : null;

  const handleOpenAlbum = useCallback(
    (albumId) => {
      const idx = albums.findIndex((a) => a.id === albumId);
      if (idx >= 0) {
        setSelectedIndex(idx);
        setOpenAlbumId(albumId);
      }
    },
    [albums]
  );

  const handleSwitchAlbum = useCallback(
    (delta) => {
      if (albums.length <= 1 || openAlbumIndex < 0) return;
      const nextIndex = (openAlbumIndex + delta + albums.length) % albums.length;
      setSelectedIndex(nextIndex);
      setOpenAlbumId(albums[nextIndex].id);
    },
    [albums, openAlbumIndex]
  );

  const handleBackToWheel = useCallback(() => {
    setOpenAlbumId(null);
  }, []);

  const handleOpenEasterEgg = useCallback(() => {
    setIsEasterEggOpen(true);
  }, []);

  const handleCloseEasterEgg = useCallback(() => {
    setIsEasterEggOpen(false);
  }, []);

  const finishSplash = useCallback(() => setSplashOn(false), []);

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-hidden bg-[#0d0c0f] text-[#f3eadf]">
      {splashOn && <TuningSplash onFinished={finishSplash} />}
      {/* Soft ambient background gradients + fine analog grain */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(212,149,163,0.11)_0%,_rgba(180,160,204,0.06)_38%,_rgba(13,12,15,0)_72%)]"
      />
      {/* Thin specular edge highlights */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[rgba(255,245,235,0.18)] to-transparent" />
      <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[rgba(212,149,163,0.22)] to-transparent" />
      <div aria-hidden="true" className="pointer-events-none fixed inset-y-0 left-0 w-px bg-gradient-to-b from-transparent via-[rgba(255,245,235,0.12)] to-transparent" />
      <div aria-hidden="true" className="pointer-events-none fixed inset-y-0 right-0 w-px bg-gradient-to-b from-transparent via-[rgba(180,160,204,0.14)] to-transparent" />
      <div aria-hidden="true" className="film-grain fixed inset-0 opacity-60" />

      {/* Top Header */}
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-5 pt-6 pb-2 sm:px-8 sm:pt-8">
        <button
          type="button"
          onClick={() => {
            if (openAlbum) {
              playNavSound();
              handleBackToWheel();
            }
          }}
          className={`group text-left focus:outline-none ${openAlbum ? 'cursor-pointer' : 'cursor-default'}`}
        >
          <div className="flex items-center gap-2.5">
            <span className="flex h-6 w-6 items-center justify-center rounded-full border border-[#d495a3]/35 bg-[#d495a3]/10 text-[#d495a3]">
              <Radio className="h-3.5 w-3.5" />
            </span>
            <h1
              className="font-serif-editorial italic text-[#f3eadf]"
              style={{
                fontSize: '2.1rem',
                fontWeight: 300,
                letterSpacing: '0.13em',
                transform: 'skewX(-4deg)',
                display: 'inline-block',
              }}
            >
              Coffee
              <sup
                className="not-italic font-mono-tech text-[#d495a3]"
                style={{
                  fontSize: '0.33em',
                  letterSpacing: '0.3em',
                  verticalAlign: 'super',
                  lineHeight: 0,
                  fontWeight: 400,
                  opacity: 0.9,
                }}
              >
                FM
              </sup>
            </h1>
          </div>
          <p className="mt-1 font-serif-editorial text-base italic text-[#c9bfb4] sm:text-lg">
            {stationConfig.subtitle}
          </p>
        </button>

        <div className="relative flex items-center gap-2">
          <button
            type="button"
            aria-label="Search songs"
            aria-expanded={searchOpen}
            onClick={() => {
              playNavSound();
              setSearchOpen((open) => !open);
            }}
            className={`rounded-full border p-2 transition ${
              searchOpen
                ? 'border-[#d495a3]/45 bg-[#d495a3]/15 text-[#f3eadf]'
                : 'border-[#f3eadf]/12 bg-[#151319]/75 text-[#a69c93] hover:text-[#f3eadf]'
            }`}
          >
            <Search className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            aria-label="Last.fm scrobbling"
            onClick={() => {
              playNavSound();
              setSearchOpen(false);
              setLastFmOpen(true);
            }}
            className={`rounded-full border px-2.5 py-1.5 font-mono-tech text-[10px] tracking-[0.14em] transition ${
              lastFmOn
                ? 'border-[#d495a3]/45 bg-[#d495a3]/15 text-[#f3eadf]'
                : 'border-[#f3eadf]/12 bg-[#151319]/75 text-[#a69c93] hover:text-[#f3eadf]'
            }`}
          >
            LFM
          </button>

          {searchOpen && (
            <SearchPanel
              albums={albums}
              onClose={() => setSearchOpen(false)}
              onPlay={(albumId, trackId) => {
                playNavSound();
                playTrack(albumId, trackId);
              }}
              onQueue={(albumId, trackId) => {
                playNavSound();
                enqueueTrack(albumId, trackId);
              }}
            />
          )}

        {/* Subtle live status pill */}
        <div className="hidden items-center gap-2 rounded-full border border-[#f3eadf]/10 bg-[#151319]/75 px-3 py-1.5 font-mono-tech text-[11px] text-[#a69c93] sm:flex">
          <span
            className={`h-1.5 w-1.5 rounded-full transition-colors ${
              isPlaying ? 'bg-[#d495a3] shadow-[0_0_8px_#d495a3]' : 'bg-[#a69c93]/40'
            }`}
          />
          <span>
            {currentAlbum
              ? `${currentAlbum.stationCode || 'FM'} · ${currentAlbum.title}`
              : 'standby'}
          </span>
        </div>
        </div>
      </header>

      {/* Main Stage: GTA-style Radial Station Wheel OR Smooth Album Tracklist */}
      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-4 pt-3 pb-36 sm:pb-32">
        {openAlbum ? (
          <TracklistView
            album={openAlbum}
            albumIndex={openAlbumIndex}
            totalAlbums={albums.length}
            onBack={handleBackToWheel}
            onSwitchAlbum={handleSwitchAlbum}
            disabledKeyboard={isEasterEggOpen}
          />
        ) : (
          <StationWheel
            albums={albums}
            selectedIndex={selectedIndex}
            onSelectIndex={setSelectedIndex}
            onOpenAlbum={handleOpenAlbum}
            activePlayingAlbumId={currentAlbum?.id || null}
            isPlaying={isPlaying}
            disabledKeyboard={isEasterEggOpen}
          />
        )}
      </main>

      {/* Discreet Secret Cat Easter Egg */}
      <SecretCat onActivate={handleOpenEasterEgg} />

      {/* Secret Keepsake Panel + Web Speech API Narration */}
      <EasterEggModal
        isOpen={isEasterEggOpen}
        onClose={handleCloseEasterEgg}
      />

      <QueueToast notice={queueNotice} />

      {lastFmOpen && <LastFmConnect onClose={() => setLastFmOpen(false)} />}

      {/* Persistent Compact Bottom Playback Bar */}
      <PlayerBar onSelectPlayingAlbum={handleOpenAlbum} />
    </div>
  );
}

export default function App() {
  return (
    <SoundProvider>
      <AudioPlayerProvider>
        <CoffeeFmShell />
      </AudioPlayerProvider>
    </SoundProvider>
  );
}
