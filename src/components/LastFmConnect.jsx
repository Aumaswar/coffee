import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  getLastFmSettings,
  lastFmAuthUrl,
  openLastFmSession,
  requestLastFmToken,
  saveLastFmSettings,
} from '../services/lastfm';

export default function LastFmConnect({ onClose }) {
  const [settings, setSettings] = useState(() => getLastFmSettings());
  const [token, setToken] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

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

  const connected = Boolean(settings.sessionKey);

  const requireKeys = () => {
    if (!settings.apiKey.trim() || !settings.sharedSecret.trim()) {
      setStatus('Add a Last.fm API key and shared secret first.');
      return false;
    }
    return true;
  };

  const handleConnect = async () => {
    if (!requireKeys()) return;
    setBusy(true);
    setStatus('');
    const next = saveLastFmSettings({
      apiKey: settings.apiKey.trim(),
      sharedSecret: settings.sharedSecret.trim(),
    });
    try {
      const data = await requestLastFmToken(next);
      const nextToken = data?.token;
      if (!nextToken) throw new Error('no token');
      setToken(nextToken);
      const url = lastFmAuthUrl(next.apiKey, nextToken);
      const popup = window.open(url, 'coffee_fm_lastfm', 'width=640,height=760');
      if (!popup) {
        setStatus('Pop-up blocked. Open Last.fm from the link below, approve Coffee FM, then tap I\'ve approved.');
      } else {
        setStatus('Approve Coffee FM on Last.fm, then come back and tap I\'ve approved.');
      }
    } catch (err) {
      setStatus(err?.message || 'Could not start Last.fm login.');
    } finally {
      setBusy(false);
    }
  };

  const handleApproved = async () => {
    if (!token) return;
    setBusy(true);
    setStatus('');
    try {
      const saved = await openLastFmSession(getLastFmSettings(), token);
      setSettings(saved);
      setToken('');
      setStatus('');
    } catch (err) {
      setStatus(err?.message || 'Last.fm has not approved this yet.');
    } finally {
      setBusy(false);
    }
  };

  const handleDisconnect = () => {
    const saved = saveLastFmSettings({ sessionKey: '', username: '', enabled: true });
    setSettings(saved);
    setToken('');
    setStatus('');
  };

  const handleToggle = () => {
    const saved = saveLastFmSettings({ enabled: !settings.enabled });
    setSettings(saved);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-[#09080c]/70 px-4 pb-24 backdrop-blur-sm sm:items-center sm:pb-0">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="lastfm-title"
        className="animate-panel-in w-full max-w-md rounded-2xl border border-[#f3eadf]/12 bg-[#141218] p-5 shadow-[0_24px_60px_rgba(0,0,0,0.55)]"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-mono-tech text-[10px] uppercase tracking-[0.22em] text-[#d495a3]">Scrobbling</p>
            <h2 id="lastfm-title" className="font-serif-editorial text-3xl italic text-[#f3eadf]">
              Last.fm
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Last.fm"
            className="rounded-full p-1.5 text-[#a69c93] transition hover:bg-[#f3eadf]/8 hover:text-[#f3eadf]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-2 text-sm leading-relaxed text-[#c9bfb4]">
          When a song plays halfway through, Coffee FM sends it to her Last.fm. Keys stay on this phone.
        </p>

        {connected ? (
          <div className="mt-4 rounded-xl border border-[#d495a3]/30 bg-[#d495a3]/10 px-3.5 py-3">
            <p className="text-sm text-[#f3eadf]">
              Signed in as <span className="text-[#e7b8c3]">{settings.username || 'Last.fm'}</span>
            </p>
            <div className="mt-3 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleToggle}
                className={`rounded-full border px-3 py-1 font-mono-tech text-[10px] tracking-wide ${
                  settings.enabled
                    ? 'border-[#d495a3]/50 bg-[#d495a3]/20 text-[#f3eadf]'
                    : 'border-[#f3eadf]/15 text-[#a69c93]'
                }`}
              >
                {settings.enabled ? 'Scrobbling on' : 'Scrobbling off'}
              </button>
              <button
                type="button"
                onClick={handleDisconnect}
                className="text-xs text-[#a69c93] underline-offset-2 hover:text-[#f3eadf] hover:underline"
              >
                Disconnect
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            <label className="block">
              <span className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#a69c93]">API key</span>
              <input
                value={settings.apiKey}
                onChange={(event) => setSettings((prev) => ({ ...prev, apiKey: event.target.value }))}
                autoComplete="off"
                spellCheck={false}
                className="mt-1 w-full rounded-xl border border-[#f3eadf]/12 bg-[#0d0c0f] px-3 py-2 text-sm text-[#f3eadf] outline-none focus:border-[#d495a3]/50"
              />
            </label>
            <label className="block">
              <span className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#a69c93]">
                Shared secret
              </span>
              <input
                value={settings.sharedSecret}
                onChange={(event) => setSettings((prev) => ({ ...prev, sharedSecret: event.target.value }))}
                type="password"
                autoComplete="off"
                spellCheck={false}
                className="mt-1 w-full rounded-xl border border-[#f3eadf]/12 bg-[#0d0c0f] px-3 py-2 text-sm text-[#f3eadf] outline-none focus:border-[#d495a3]/50"
              />
            </label>
            <p className="text-[11px] leading-relaxed text-[#a69c93]">
              Create them at{' '}
              <a
                href="https://www.last.fm/api/account/create"
                target="_blank"
                rel="noreferrer"
                className="text-[#e7b8c3] underline-offset-2 hover:underline"
              >
                last.fm/api/account/create
              </a>
              . An API account is free.
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={handleConnect}
              className="inline-flex w-full items-center justify-center rounded-xl border border-[#d495a3]/45 bg-[#d495a3]/18 px-4 py-2.5 text-xs font-medium tracking-wide text-[#f3eadf] transition hover:bg-[#d495a3]/28 disabled:opacity-50"
            >
              {busy ? 'Connecting...' : 'Connect Last.fm'}
            </button>
            {token && (
              <>
                <a
                  href={lastFmAuthUrl(settings.apiKey.trim(), token)}
                  target="_blank"
                  rel="noreferrer"
                  className="block text-center text-xs text-[#e7b8c3] underline-offset-2 hover:underline"
                >
                  Open the Last.fm approval page
                </a>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleApproved}
                  className="inline-flex w-full items-center justify-center rounded-xl border border-[#f3eadf]/15 px-4 py-2.5 text-xs text-[#f3eadf] transition hover:bg-[#f3eadf]/8 disabled:opacity-50"
                >
                  I&apos;ve approved
                </button>
              </>
            )}
          </div>
        )}

        {status && <p className="mt-3 text-xs leading-relaxed text-[#e7b8c3]">{status}</p>}
      </div>
    </div>
  );
}
