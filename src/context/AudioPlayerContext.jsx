import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { musicLibrary } from '../config/musicLibrary';
import { useLastFmScrobble } from '../services/useLastFmScrobble';

const AudioPlayerContext = createContext(null);

const VOLUME_STORAGE_KEY = 'coffee_fm_volume';

export function AudioPlayerProvider({ children }) {
  const albums = useMemo(
    () => (Array.isArray(musicLibrary?.albums) ? musicLibrary.albums : []),
    []
  );

  // Single persistent HTML5 Audio element — never recreated on view switches
  const audioRef = useRef(null);
  if (!audioRef.current) {
    audioRef.current = new Audio();
    audioRef.current.preload = 'metadata';
  }

  const [currentAlbumId, setCurrentAlbumId] = useState(null);
  const [currentTrackId, setCurrentTrackId] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [errorMessage, setErrorMessage] = useState(null);
  const [discoveredDurations, setDiscoveredDurations] = useState({});

  const [volume, setVolumeState] = useState(() => {
    try {
      const saved = parseFloat(localStorage.getItem(VOLUME_STORAGE_KEY));
      return Number.isFinite(saved) && saved >= 0 && saved <= 1 ? saved : 0.78;
    } catch {
      return 0.78;
    }
  });
  const [isMuted, setIsMuted] = useState(false);
  const [isShuffled, setIsShuffled] = useState(false);
  const shuffleHistoryRef = useRef([]);
  const playedGlobalRef = useRef(new Set());
  const queueRef = useRef([]);
  const fromQueueRef = useRef(false);
  const afterQueueRef = useRef(null);
  const [queue, setQueue] = useState([]);
  const [queueNotice, setQueueNotice] = useState(null);
  const queueNoticeTimer = useRef(null);

  const currentAlbum = useMemo(
    () => albums.find((a) => a.id === currentAlbumId) || null,
    [albums, currentAlbumId]
  );

  const currentTrack = useMemo(() => {
    if (!currentAlbum || !Array.isArray(currentAlbum.tracks)) return null;
    return currentAlbum.tracks.find((t) => t.id === currentTrackId) || null;
  }, [currentAlbum, currentTrackId]);

  // Keep latest state in refs for stable event handlers
  const stateRef = useRef({ albums, currentAlbumId, currentTrackId, isShuffled });
  useEffect(() => {
    stateRef.current = { albums, currentAlbumId, currentTrackId, isShuffled };
  }, [albums, currentAlbumId, currentTrackId, isShuffled]);

  // Sync volume & mute to audio element
  useEffect(() => {
    const audio = audioRef.current;
    audio.volume = isMuted ? 0 : volume;
    audio.muted = isMuted;
  }, [volume, isMuted]);

  useEffect(() => {
    try {
      localStorage.setItem(VOLUME_STORAGE_KEY, String(volume));
    } catch {
      // Ignore storage failures
    }
  }, [volume]);

  const playTrack = useCallback((albumId, trackId, options = {}) => {
    fromQueueRef.current = Boolean(options.fromQueue);
    const album = stateRef.current.albums.find((a) => a.id === albumId);
    const track = album?.tracks?.find((t) => t.id === trackId);
    const audio = audioRef.current;

    if (!album || !track) {
      setErrorMessage('That track could not be found in the library.');
      return;
    }

    setCurrentAlbumId(album.id);
    setCurrentTrackId(track.id);
    setErrorMessage(null);
    setCurrentTime(0);
    setDuration(0);

    if (!track.src) {
      audio.pause();
      audio.removeAttribute('src');
      setIsPlaying(false);
      setIsLoading(false);
      setErrorMessage(`No audio file configured for "${track.title}".`);
      return;
    }

    setIsLoading(true);
    audio.src = track.src;
    audio.load();

    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch((err) => {
        // Ignore AbortError when user switches tracks rapidly
        if (err?.name === 'AbortError') return;
        setIsPlaying(false);
        setIsLoading(false);
        if (err?.name === 'NotSupportedError') {
          setErrorMessage(`Audio file missing or unsupported: ${track.src}`);
        }
      });
    }
  }, []);

  const pickRandomGlobalTrack = useCallback((allAlbums, currentAId, currentTId) => {
    const allEntries = allAlbums.flatMap((a) =>
      Array.isArray(a.tracks)
        ? a.tracks.map((t) => ({ albumId: a.id, trackId: t.id, key: `${a.id}:${t.id}` }))
        : []
    );
    if (allEntries.length === 0) return null;
    if (allEntries.length === 1) return allEntries[0];

    const currentKey = currentAId && currentTId ? `${currentAId}:${currentTId}` : null;
    const playedSet = playedGlobalRef.current;
    if (currentKey) playedSet.add(currentKey);

    let candidates = allEntries.filter((entry) => !playedSet.has(entry.key));
    if (candidates.length === 0) {
      playedSet.clear();
      if (currentKey) playedSet.add(currentKey);
      candidates = allEntries.filter((entry) => entry.key !== currentKey);
    }

    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    if (pick) playedSet.add(pick.key);
    return pick || null;
  }, []);

  const togglePlayPause = useCallback(() => {
    const audio = audioRef.current;
    const {
      albums: allAlbums,
      currentAlbumId: aId,
      currentTrackId: tId,
      isShuffled: shuffled,
    } = stateRef.current;

    if (!aId || !tId) {
      const pending = queueRef.current;
      if (pending.length > 0) {
        const [queued, ...rest] = pending;
        queueRef.current = rest;
        setQueue(rest);
        playTrack(queued.albumId, queued.trackId, { fromQueue: true });
        return;
      }
      if (shuffled) {
        const pick = pickRandomGlobalTrack(allAlbums, null, null);
        if (pick) {
          playTrack(pick.albumId, pick.trackId);
          return;
        }
      }
      // Nothing loaded yet: start first playable album/track if available
      const firstAlbum = allAlbums.find((a) => Array.isArray(a.tracks) && a.tracks.length > 0);
      if (firstAlbum) {
        playTrack(firstAlbum.id, firstAlbum.tracks[0].id);
      }
      return;
    }

    if (errorMessage) {
      // Retry loading the currently selected track
      playTrack(aId, tId);
      return;
    }

    if (audio.paused) {
      setIsLoading(audio.readyState < 3);
      const p = audio.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          setIsPlaying(false);
          setIsLoading(false);
        });
      }
    } else {
      audio.pause();
    }
  }, [errorMessage, pickRandomGlobalTrack, playTrack]);

  const toggleShuffle = useCallback(() => {
    setIsShuffled((prev) => !prev);
  }, []);

  const shiftQueue = useCallback(() => {
    const current = queueRef.current;
    if (!current.length) return null;
    const [head, ...rest] = current;
    queueRef.current = rest;
    setQueue(rest);
    return head;
  }, []);

  const showQueueNotice = useCallback((title) => {
    setQueueNotice(title);
    if (queueNoticeTimer.current) window.clearTimeout(queueNoticeTimer.current);
    queueNoticeTimer.current = window.setTimeout(() => setQueueNotice(null), 2200);
    try {
      navigator.vibrate?.(12);
    } catch {
      // Vibration is optional
    }
  }, []);

  const enqueueTrack = useCallback(
    (albumId, trackId) => {
      const album = stateRef.current.albums.find((a) => a.id === albumId);
      const track = album?.tracks?.find((t) => t.id === trackId);
      if (!album || !track) return;
      const item = {
        queueId: `${albumId}:${trackId}:${Date.now()}:${Math.floor(Math.random() * 1000)}`,
        albumId,
        trackId,
      };
      const next = [...queueRef.current, item];
      queueRef.current = next;
      setQueue(next);
      showQueueNotice(track.title);
    },
    [showQueueNotice]
  );

  const removeQueued = useCallback((queueId) => {
    const next = queueRef.current.filter((item) => item.queueId !== queueId);
    queueRef.current = next;
    setQueue(next);
  }, []);

  const clearQueue = useCallback(() => {
    queueRef.current = [];
    setQueue([]);
  }, []);

  const playNext = useCallback(
    (fromEndedEvent = false) => {
      let {
        albums: allAlbums,
        currentAlbumId: aId,
        currentTrackId: tId,
        isShuffled: shuffled,
      } = stateRef.current;
      if (allAlbums.length === 0) return;

      const queued = shiftQueue();
      if (queued) {
        if (!fromQueueRef.current && aId && tId) {
          afterQueueRef.current = { albumId: aId, trackId: tId };
        }
        playTrack(queued.albumId, queued.trackId, { fromQueue: true });
        return;
      }

      if (fromQueueRef.current) {
        fromQueueRef.current = false;
        if (!shuffled && afterQueueRef.current) {
          aId = afterQueueRef.current.albumId;
          tId = afterQueueRef.current.trackId;
          stateRef.current = {
            ...stateRef.current,
            currentAlbumId: aId,
            currentTrackId: tId,
          };
        }
        afterQueueRef.current = null;
      }

      // Global shuffle mode: pick an unplayed track randomly across all albums
      if (shuffled) {
        if (aId && tId) {
          shuffleHistoryRef.current = [
            ...shuffleHistoryRef.current.slice(-49),
            { albumId: aId, trackId: tId },
          ];
        }
        const pick = pickRandomGlobalTrack(allAlbums, aId, tId);
        if (pick) {
          playTrack(pick.albumId, pick.trackId);
          return;
        }
      }

      const albumIndex = allAlbums.findIndex((a) => a.id === aId);
      if (albumIndex === -1) {
        const firstAlbum = allAlbums.find((a) => a.tracks?.length > 0);
        if (firstAlbum) {
          playTrack(firstAlbum.id, firstAlbum.tracks[0].id);
        }
        return;
      }

      const album = allAlbums[albumIndex];
      const tracks = album.tracks || [];
      const trackIndex = tracks.findIndex((t) => t.id === tId);

      // Next track in current album
      if (trackIndex >= 0 && trackIndex + 1 < tracks.length) {
        playTrack(album.id, tracks[trackIndex + 1].id);
        return;
      }

      // End of album: find next non-empty album
      for (let i = albumIndex + 1; i < allAlbums.length; i += 1) {
        if (allAlbums[i].tracks?.length > 0) {
          playTrack(allAlbums[i].id, allAlbums[i].tracks[0].id);
          return;
        }
      }

      // At the end of the final album: stop gracefully on ended, or wrap if user explicitly pressed Next
      if (fromEndedEvent) {
        setIsPlaying(false);
        setCurrentTime(0);
      } else {
        const firstAlbum = allAlbums.find((a) => a.tracks?.length > 0);
        if (firstAlbum) {
          playTrack(firstAlbum.id, firstAlbum.tracks[0].id);
        }
      }
    },
    [pickRandomGlobalTrack, playTrack, shiftQueue]
  );

  const playPrev = useCallback(() => {
    const audio = audioRef.current;
    const {
      albums: allAlbums,
      currentAlbumId: aId,
      currentTrackId: tId,
      isShuffled: shuffled,
    } = stateRef.current;
    if (allAlbums.length === 0) return;

    // If more than 3 seconds into song, restart current song first
    if (audio.currentTime > 3 && tId) {
      audio.currentTime = 0;
      setCurrentTime(0);
      return;
    }

    if (shuffled && shuffleHistoryRef.current.length > 0) {
      const prevItem = shuffleHistoryRef.current.pop();
      if (prevItem) {
        playTrack(prevItem.albumId, prevItem.trackId);
        return;
      }
    }

    const albumIndex = allAlbums.findIndex((a) => a.id === aId);
    if (albumIndex === -1) return;

    const album = allAlbums[albumIndex];
    const tracks = album.tracks || [];
    const trackIndex = tracks.findIndex((t) => t.id === tId);

    if (trackIndex > 0) {
      playTrack(album.id, tracks[trackIndex - 1].id);
      return;
    }

    // Move to previous album's last track, or wrap to last album
    for (let i = albumIndex - 1; i >= 0; i -= 1) {
      if (allAlbums[i].tracks?.length > 0) {
        const prevTracks = allAlbums[i].tracks;
        playTrack(allAlbums[i].id, prevTracks[prevTracks.length - 1].id);
        return;
      }
    }

    for (let i = allAlbums.length - 1; i >= 0; i -= 1) {
      if (allAlbums[i].tracks?.length > 0) {
        const lastTracks = allAlbums[i].tracks;
        playTrack(allAlbums[i].id, lastTracks[lastTracks.length - 1].id);
        return;
      }
    }
  }, [playTrack]);

  const seekTo = useCallback((seconds) => {
    const audio = audioRef.current;
    if (!Number.isFinite(seconds) || !audio.src) return;
    const maxDuration = Number.isFinite(audio.duration) ? audio.duration : 0;
    const clamped = Math.max(0, Math.min(seconds, maxDuration));
    audio.currentTime = clamped;
    setCurrentTime(clamped);
  }, []);

  const setVolume = useCallback((nextVolume) => {
    const clamped = Math.max(0, Math.min(1, nextVolume));
    setVolumeState(clamped);
    if (clamped > 0) {
      setIsMuted(false);
    }
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
  }, []);

  const clearError = useCallback(() => setErrorMessage(null), []);

  useLastFmScrobble({ currentAlbum, currentTrack, isPlaying, duration });

  // Attach persistent HTML5 Audio listeners once
  useEffect(() => {
    const audio = audioRef.current;

    const onLoadStart = () => setIsLoading(true);
    const onWaiting = () => setIsLoading(true);
    const onCanPlay = () => setIsLoading(false);
    const onPlaying = () => {
      setIsLoading(false);
      setIsPlaying(true);
      setErrorMessage(null);
    };
    const onPause = () => {
      setIsPlaying(false);
    };
    const onTimeUpdate = () => {
      setCurrentTime(audio.currentTime || 0);
    };
    const onLoadedMetadata = () => {
      const dur = Number.isFinite(audio.duration) ? audio.duration : 0;
      setDuration(dur);
      const tId = stateRef.current.currentTrackId;
      if (tId && dur > 0) {
        setDiscoveredDurations((prev) => ({ ...prev, [tId]: dur }));
      }
    };
    const onEnded = () => {
      setIsPlaying(false);
      playNext(true);
    };
    const onError = () => {
      setIsLoading(false);
      setIsPlaying(false);
      const { albums: allAlbums, currentAlbumId: aId, currentTrackId: tId } = stateRef.current;
      const alb = allAlbums.find((a) => a.id === aId);
      const trk = alb?.tracks?.find((t) => t.id === tId);
      if (trk) {
        setErrorMessage(
          `Audio file not found yet (${trk.src}). Add the file to public${trk.src} to play.`
        );
      } else {
        setErrorMessage('Unable to load this audio file.');
      }
    };

    audio.addEventListener('loadstart', onLoadStart);
    audio.addEventListener('waiting', onWaiting);
    audio.addEventListener('canplay', onCanPlay);
    audio.addEventListener('playing', onPlaying);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('error', onError);

    return () => {
      audio.removeEventListener('loadstart', onLoadStart);
      audio.removeEventListener('waiting', onWaiting);
      audio.removeEventListener('canplay', onCanPlay);
      audio.removeEventListener('playing', onPlaying);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('error', onError);
    };
  }, [playNext]);

  const value = {
    albums,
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
    discoveredDurations,
    playTrack,
    queue,
    queueNotice,
    enqueueTrack,
    removeQueued,
    clearQueue,
    togglePlayPause,
    toggleShuffle,
    playNext: () => playNext(false),
    playPrev,
    seekTo,
    setVolume,
    toggleMute,
    clearError,
  };

  return <AudioPlayerContext.Provider value={value}>{children}</AudioPlayerContext.Provider>;
}

export function useAudioPlayer() {
  const ctx = useContext(AudioPlayerContext);
  if (!ctx) {
    throw new Error('useAudioPlayer must be used within an AudioPlayerProvider');
  }
  return ctx;
}
