/**
 * Last.fm client for Coffee FM.
 * The API has no CORS headers, so calls go out as JSONP.
 * Keys stay in localStorage on this device (or in lastfmConfig.js).
 */

import { lastfmConfig } from '../config/lastfmConfig';

const STORAGE_KEY = 'coffee_fm_lastfm';
export const LASTFM_CHANGE_EVENT = 'coffee-fm-lastfm-change';
const ENDPOINT = 'https://ws.audioscrobbler.com/2.0/';

export function md5(input) {
  const bytes = typeof input === 'string' ? new TextEncoder().encode(input) : input;
  const bitLen = bytes.length * 8;
  const withPad = bytes.length + 1;
  const padZeros = (64 - ((withPad + 8) % 64)) % 64;
  const total = withPad + padZeros + 8;
  const data = new Uint8Array(total);
  data.set(bytes);
  data[bytes.length] = 0x80;
  const view = new DataView(data.buffer);
  view.setUint32(total - 8, bitLen >>> 0, true);
  view.setUint32(total - 4, Math.floor(bitLen / 0x100000000), true);

  let a0 = 0x67452301;
  let b0 = 0xefcdab89;
  let c0 = 0x98badcfe;
  let d0 = 0x10325476;

  const shift = [
    7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9,
    14, 20, 5, 9, 14, 20, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 6, 10, 15, 21,
    6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
  ];
  const K = new Uint32Array(64);
  for (let i = 0; i < 64; i += 1) {
    K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296);
  }

  const rotl = (x, c) => ((x << c) | (x >>> (32 - c))) >>> 0;

  for (let off = 0; off < total; off += 64) {
    const M = new Uint32Array(16);
    for (let j = 0; j < 16; j += 1) M[j] = view.getUint32(off + j * 4, true);
    let A = a0;
    let B = b0;
    let C = c0;
    let D = d0;
    for (let i = 0; i < 64; i += 1) {
      let F;
      let g;
      if (i < 16) {
        F = (B & C) | (~B & D);
        g = i;
      } else if (i < 32) {
        F = (D & B) | (~D & C);
        g = (5 * i + 1) % 16;
      } else if (i < 48) {
        F = B ^ C ^ D;
        g = (3 * i + 5) % 16;
      } else {
        F = C ^ (B | ~D);
        g = (7 * i) % 16;
      }
      F = (F + A + K[i] + M[g]) >>> 0;
      A = D;
      D = C;
      C = B;
      B = (B + rotl(F, shift[i])) >>> 0;
    }
    a0 = (a0 + A) >>> 0;
    b0 = (b0 + B) >>> 0;
    c0 = (c0 + C) >>> 0;
    d0 = (d0 + D) >>> 0;
  }

  const out = new Uint8Array(16);
  const ov = new DataView(out.buffer);
  ov.setUint32(0, a0, true);
  ov.setUint32(4, b0, true);
  ov.setUint32(8, c0, true);
  ov.setUint32(12, d0, true);
  return [...out].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function getLastFmSettings() {
  let stored = {};
  try {
    stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {};
  } catch {
    stored = {};
  }
  return {
    apiKey: stored.apiKey || lastfmConfig.apiKey || '',
    sharedSecret: stored.sharedSecret || lastfmConfig.sharedSecret || '',
    sessionKey: stored.sessionKey || '',
    username: stored.username || '',
    enabled: stored.enabled !== false,
  };
}

export function saveLastFmSettings(partial) {
  const next = { ...getLastFmSettings(), ...partial };
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        apiKey: next.apiKey,
        sharedSecret: next.sharedSecret,
        sessionKey: next.sessionKey,
        username: next.username,
        enabled: next.enabled,
      })
    );
  } catch {
    // Ignore storage failures
  }
  window.dispatchEvent(new CustomEvent(LASTFM_CHANGE_EVENT));
  return next;
}

function sign(params, secret) {
  const raw = Object.keys(params)
    .sort()
    .map((key) => key + params[key])
    .join('');
  return md5(raw + secret);
}

function jsonp(params) {
  return new Promise((resolve, reject) => {
    const callback = `coffeeFmLastFm_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
    const script = document.createElement('script');
    const query = new URLSearchParams({ ...params, format: 'json', callback });
    let settled = false;

    const finish = (fn, value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      delete window[callback];
      script.remove();
      fn(value);
    };

    window[callback] = (data) => {
      if (data && data.error) finish(reject, data);
      else finish(resolve, data);
    };

    script.onerror = () => finish(reject, { error: 0, message: 'Could not reach Last.fm.' });
    script.src = `${ENDPOINT}?${query.toString()}`;
    document.body.appendChild(script);
    const timer = setTimeout(() => finish(reject, { error: 0, message: 'Last.fm took too long.' }), 12000);
  });
}

async function callSigned(method, settings, extra) {
  const params = {
    method,
    api_key: settings.apiKey,
    sk: settings.sessionKey,
    ...extra,
  };
  params.api_sig = sign(params, settings.sharedSecret);
  try {
    return await jsonp(params);
  } catch (err) {
    if (err?.error === 9) {
      saveLastFmSettings({ sessionKey: '', username: '' });
    }
    throw err;
  }
}

export function requestLastFmToken(settings) {
  return jsonp({
    method: 'auth.getToken',
    api_key: settings.apiKey,
  });
}

export function lastFmAuthUrl(apiKey, token) {
  return `https://www.last.fm/api/auth/?api_key=${encodeURIComponent(apiKey)}&token=${encodeURIComponent(token)}`;
}

export async function openLastFmSession(settings, token) {
  const params = {
    method: 'auth.getSession',
    api_key: settings.apiKey,
    token,
  };
  params.api_sig = sign(params, settings.sharedSecret);
  const data = await jsonp(params);
  const session = data?.session;
  if (!session?.key) {
    throw { error: 0, message: 'Last.fm did not return a session.' };
  }
  return saveLastFmSettings({
    apiKey: settings.apiKey,
    sharedSecret: settings.sharedSecret,
    sessionKey: session.key,
    username: session.name || '',
    enabled: true,
  });
}

export function updateNowPlaying(settings, { artist, track, album, duration }) {
  const extra = { artist, track };
  if (album) extra.album = album;
  if (duration) extra.duration = String(Math.round(duration));
  return callSigned('track.updateNowPlaying', settings, extra);
}

export function scrobbleTrack(settings, { artist, track, album, timestamp }) {
  const extra = {
    artist,
    track,
    timestamp: String(timestamp),
  };
  if (album) extra.album = album;
  return callSigned('track.scrobble', settings, extra);
}

export function parseClockDuration(label) {
  if (!label || typeof label !== 'string') return 0;
  const parts = label.split(':').map((part) => Number(part));
  if (parts.some((n) => !Number.isFinite(n))) return 0;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return 0;
}
