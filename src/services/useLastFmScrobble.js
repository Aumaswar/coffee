import { useEffect, useRef } from 'react';
import {
  LASTFM_CHANGE_EVENT,
  getLastFmSettings,
  parseClockDuration,
  scrobbleTrack,
  updateNowPlaying,
} from './lastfm';

/**
 * Last.fm's rule: scrobble after half the song or 4 minutes, whichever comes first.
 * Tracks shorter than 30 seconds are not scrobbled.
 */
export function useLastFmScrobble({ currentAlbum, currentTrack, isPlaying, duration }) {
  const listenedRef = useRef(0);
  const scrobbledRef = useRef(false);
  const pendingRef = useRef(false);
  const failuresRef = useRef(0);
  const startedAtRef = useRef(0);
  const nowPlayingForRef = useRef('');
  const durationRef = useRef(duration);
  const albumRef = useRef(currentAlbum);
  const trackRef = useRef(currentTrack);
  const playingRef = useRef(isPlaying);

  durationRef.current = duration;
  albumRef.current = currentAlbum;
  trackRef.current = currentTrack;
  playingRef.current = isPlaying;

  useEffect(() => {
    const onChange = () => {
      nowPlayingForRef.current = '';
      const album = albumRef.current;
      const track = trackRef.current;
      if (!playingRef.current || !album || !track) return;
      const settings = getLastFmSettings();
      if (!settings.sessionKey || !settings.enabled || !settings.apiKey || !settings.sharedSecret) return;
      nowPlayingForRef.current = `${album.id}:${track.id}`;
      const dur = durationRef.current || parseClockDuration(track.duration);
      updateNowPlaying(settings, {
        artist: album.artist,
        track: track.title,
        album: album.title,
        duration: dur,
      }).catch(() => {
        nowPlayingForRef.current = '';
      });
    };
    window.addEventListener(LASTFM_CHANGE_EVENT, onChange);
    return () => window.removeEventListener(LASTFM_CHANGE_EVENT, onChange);
  }, []);

  useEffect(() => {
    listenedRef.current = 0;
    scrobbledRef.current = false;
    pendingRef.current = false;
    failuresRef.current = 0;
    startedAtRef.current = Math.floor(Date.now() / 1000);
    nowPlayingForRef.current = '';
  }, [currentTrack?.id]);

  useEffect(() => {
    if (!isPlaying || !currentTrack || !currentAlbum) return undefined;
    const settings = getLastFmSettings();
    if (!settings.sessionKey || !settings.enabled || !settings.apiKey || !settings.sharedSecret) {
      return undefined;
    }
    const marker = `${currentAlbum.id}:${currentTrack.id}`;
    if (nowPlayingForRef.current === marker) return undefined;
    nowPlayingForRef.current = marker;
    const dur = durationRef.current || parseClockDuration(currentTrack.duration);
    updateNowPlaying(settings, {
      artist: currentAlbum.artist,
      track: currentTrack.title,
      album: currentAlbum.title,
      duration: dur,
    }).catch(() => {
      nowPlayingForRef.current = '';
    });
    return undefined;
  }, [isPlaying, currentTrack, currentAlbum]);

  useEffect(() => {
    if (!isPlaying || !currentTrack) return undefined;
    const id = window.setInterval(() => {
      listenedRef.current += 1;
      if (scrobbledRef.current || pendingRef.current || failuresRef.current >= 3) return;
      const settings = getLastFmSettings();
      if (!settings.sessionKey || !settings.enabled || !settings.apiKey || !settings.sharedSecret) {
        return;
      }
      const album = albumRef.current;
      const track = trackRef.current;
      if (!album || !track) return;
      const dur = durationRef.current || parseClockDuration(track.duration);
      if (!dur || dur < 30) return;
      const threshold = Math.min(dur / 2, 240);
      if (listenedRef.current < threshold) return;

      pendingRef.current = true;
      scrobbleTrack(settings, {
        artist: album.artist,
        track: track.title,
        album: album.title,
        timestamp: startedAtRef.current,
      })
        .then(() => {
          scrobbledRef.current = true;
        })
        .catch(() => {
          failuresRef.current += 1;
        })
        .finally(() => {
          pendingRef.current = false;
        });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isPlaying, currentTrack]);
}
