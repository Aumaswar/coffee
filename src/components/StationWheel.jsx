import { useEffect, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Disc3, Play } from 'lucide-react';
import { useSoundEffect } from '../context/SoundContext';

function polarToCartesian(cx, cy, radius, angleInDegrees) {
  const angleInRadians = (angleInDegrees * Math.PI) / 180.0;
  return {
    x: cx + radius * Math.cos(angleInRadians),
    y: cy + radius * Math.sin(angleInRadians),
  };
}

function describeAnnularSector(cx, cy, innerR, outerR, startAngle, endAngle) {
  const outerStart = polarToCartesian(cx, cy, outerR, startAngle);
  const outerEnd = polarToCartesian(cx, cy, outerR, endAngle);
  const innerEnd = polarToCartesian(cx, cy, innerR, endAngle);
  const innerStart = polarToCartesian(cx, cy, innerR, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';

  return [
    'M', outerStart.x, outerStart.y,
    'A', outerR, outerR, 0, largeArcFlag, 1, outerEnd.x, outerEnd.y,
    'L', innerEnd.x, innerEnd.y,
    'A', innerR, innerR, 0, largeArcFlag, 0, innerStart.x, innerStart.y,
    'Z',
  ].join(' ');
}

function describeArc(cx, cy, radius, startAngle, endAngle) {
  const start = polarToCartesian(cx, cy, radius, startAngle);
  const end = polarToCartesian(cx, cy, radius, endAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
  return ['M', start.x, start.y, 'A', radius, radius, 0, largeArcFlag, 1, end.x, end.y].join(' ');
}

export default function StationWheel({
  albums,
  selectedIndex,
  onSelectIndex,
  onOpenAlbum,
  activePlayingAlbumId,
  isPlaying,
  disabledKeyboard,
}) {
  const { playNavSound } = useSoundEffect();

  const total = albums.length;
  const safeIndex = total > 0 ? ((selectedIndex % total) + total) % total : 0;
  const selectedAlbum = albums[safeIndex] || null;

  const stepSelection = (delta) => {
    if (total <= 1) return;
    const next = (safeIndex + delta + total) % total;
    playNavSound();
    onSelectIndex(next);
  };

  useEffect(() => {
    if (disabledKeyboard || total === 0) return;

    const handleKeyDown = (e) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        if (total > 1) {
          playNavSound();
          onSelectIndex((safeIndex + 1) % total);
        }
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (total > 1) {
          playNavSound();
          onSelectIndex((safeIndex - 1 + total) % total);
        }
      } else if (e.key === 'Enter' && selectedAlbum) {
        if (document.activeElement && document.activeElement.tagName === 'BUTTON') {
          return;
        }
        e.preventDefault();
        playNavSound();
        onOpenAlbum(selectedAlbum.id);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [disabledKeyboard, total, safeIndex, selectedAlbum, onSelectIndex, onOpenAlbum, playNavSound]);

  const wheelMetrics = useMemo(() => {
    const size = 600;
    const cx = size / 2;
    const cy = size / 2;
    const outerR = 278;
    const innerR = 132;
    const midR = (outerR + innerR) / 2;
    const gapDeg = total > 1 ? 3.2 : 0;
    const sectorDeg = total > 0 ? 360 / total : 360;
    const artSize = total <= 4 ? 88 : total <= 6 ? 74 : 60;

    return { size, cx, cy, outerR, innerR, midR, gapDeg, sectorDeg, artSize };
  }, [total]);

  if (total === 0) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-[#f3eadf]/10 bg-[#151319]/80 p-8 text-center">
        <Disc3 className="mx-auto mb-3 h-8 w-8 text-[#d495a3]/70" />
        <p className="text-sm text-[#f3eadf]/90">No albums are configured yet.</p>
        <p className="mt-1 text-xs text-[#a69c93]">
          Add entries to <code className="text-[#d495a3]">src/config/musicLibrary.js</code> to tune in.
        </p>
      </div>
    );
  }

  const { size, cx, cy, outerR, innerR, midR, gapDeg, sectorDeg, artSize } = wheelMetrics;

  return (
    <div className="relative flex w-full flex-col items-center justify-center select-none">
      {/* Ambient radial glow behind the wheel */}
      <div
        className="pointer-events-none absolute h-80 w-80 rounded-full opacity-35 blur-3xl transition-colors duration-700 sm:h-[460px] sm:w-[460px]"
        style={{
          background: `radial-gradient(circle, ${selectedAlbum?.accent || '#d495a3'}3d 0%, rgba(180,160,204,0.12) 50%, transparent 75%)`,
        }}
      />

      {/* Explicit responsive square container so SVG never collapses in flex parent */}
      <div className="relative aspect-square w-[min(90vw,360px)] sm:w-[min(80vw,490px)] md:w-[540px]">
        <svg
          viewBox={`0 0 ${size} ${size}`}
          className="h-full w-full overflow-visible drop-shadow-[0_28px_60px_rgba(0,0,0,0.68)]"
          role="listbox"
          aria-label="Album radio wheel"
        >
          <defs>
            <radialGradient id="wheelActiveFill" cx="50%" cy="50%" r="58%">
              <stop offset="0%" stopColor="#261d28" stopOpacity="0.95" />
              <stop offset="68%" stopColor="#3c2634" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#d495a3" stopOpacity="0.32" />
            </radialGradient>
            <radialGradient id="wheelIdleFill" cx="50%" cy="50%" r="60%">
              <stop offset="0%" stopColor="#141219" stopOpacity="0.86" />
              <stop offset="100%" stopColor="#1b1822" stopOpacity="0.9" />
            </radialGradient>
            <filter id="arcGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="sectorGlow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="8" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Subtle outer rim */}
          <circle
            cx={cx}
            cy={cy}
            r={outerR + 8}
            fill="none"
            stroke="rgba(243, 234, 223, 0.08)"
            strokeWidth="1"
          />

          {albums.map((album, index) => {
            const isSelected = index === safeIndex;
            const isAlbumPlaying = album.id === activePlayingAlbumId && isPlaying;
            const startAngle = -90 - sectorDeg / 2 + index * sectorDeg + gapDeg / 2;
            const endAngle = -90 - sectorDeg / 2 + (index + 1) * sectorDeg - gapDeg / 2;
            const midAngle = (startAngle + endAngle) / 2;
            const center = polarToCartesian(cx, cy, midR, midAngle);
            const trackCount = Array.isArray(album.tracks) ? album.tracks.length : 0;

            const sectorPath =
              total === 1
                ? undefined
                : describeAnnularSector(cx, cy, innerR, outerR, startAngle, endAngle);

            const outerArcPath =
              total === 1
                ? undefined
                : describeArc(cx, cy, outerR, startAngle, endAngle);

            const imgX = center.x - artSize / 2;
            const imgY = center.y - artSize / 2 - 8;
            const clipId = `wedge-art-clip-${album.id}`;

            return (
              <g
                key={album.id}
                role="option"
                aria-selected={isSelected}
                tabIndex={isSelected ? 0 : -1}
                className="group cursor-pointer focus:outline-none"
                onClick={() => {
                  playNavSound();
                  if (isSelected) {
                    onOpenAlbum(album.id);
                  } else {
                    onSelectIndex(index);
                  }
                }}
              >
                <defs>
                  <clipPath id={clipId}>
                    <rect x={imgX} y={imgY} width={artSize} height={artSize} rx="14" ry="14" />
                  </clipPath>
                </defs>

                {total === 1 ? (
                  <circle
                    cx={cx}
                    cy={cy}
                    r={(innerR + outerR) / 2}
                    fill="none"
                    stroke={isSelected ? 'url(#wheelActiveFill)' : 'url(#wheelIdleFill)'}
                    strokeWidth={outerR - innerR}
                  />
                ) : (
                  <path
                    d={sectorPath}
                    fill={isSelected ? 'url(#wheelActiveFill)' : 'url(#wheelIdleFill)'}
                    stroke={isSelected ? 'rgba(212, 149, 163, 0.5)' : 'rgba(243, 234, 223, 0.1)'}
                    strokeWidth={isSelected ? '1.5' : '1'}
                    className="transition-all duration-300 group-hover:fill-[#241f2c]"
                  />
                )}

                {isSelected && outerArcPath && (
                  <path
                    d={outerArcPath}
                    fill="none"
                    stroke={album.accent || '#d495a3'}
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    filter="url(#arcGlow)"
                  />
                )}

                {/* Crisp native SVG artwork image (never distorts or clips weirdly like foreignObject) */}
                <g
                  style={{
                    transformOrigin: `${center.x}px ${center.y}px`,
                    transform: isSelected ? 'scale(1.06)' : 'scale(0.96)',
                    transition: 'transform 260ms ease, opacity 260ms ease',
                    opacity: isSelected ? 1 : 0.72,
                  }}
                >
                  <rect
                    x={imgX}
                    y={imgY}
                    width={artSize}
                    height={artSize}
                    rx="14"
                    ry="14"
                    fill="#18151e"
                  />
                  <image
                    href={album.artwork}
                    x={imgX}
                    y={imgY}
                    width={artSize}
                    height={artSize}
                    preserveAspectRatio="xMidYMid slice"
                    clipPath={`url(#${clipId})`}
                  />
                  <rect
                    x={imgX}
                    y={imgY}
                    width={artSize}
                    height={artSize}
                    rx="14"
                    ry="14"
                    fill="none"
                    stroke={isSelected ? 'rgba(243, 234, 223, 0.42)' : 'rgba(243, 234, 223, 0.16)'}
                    strokeWidth="1.5"
                  />

                  {/* Live playing indicator dot on wedge artwork */}
                  {isAlbumPlaying && (
                    <g transform={`translate(${imgX + artSize - 13}, ${imgY + artSize - 13})`}>
                      <circle cx="0" cy="0" r="8" fill="#0d0c0f" fillOpacity="0.85" />
                      <circle cx="0" cy="0" r="3.5" fill="#d495a3" />
                    </g>
                  )}
                </g>

                {/* Clean centered native SVG track count pill below artwork */}
                <text
                  x={center.x}
                  y={imgY + artSize + 18}
                  textAnchor="middle"
                  fill={isSelected ? '#f3eadf' : '#a69c93'}
                  fontSize="11.5"
                  fontFamily="'JetBrains Mono', ui-monospace, monospace"
                  letterSpacing="0.5"
                >
                  {trackCount} {trackCount === 1 ? 'track' : 'tracks'}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Spacious Center Hub (42% diameter = ~226px on desktop) */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="pointer-events-auto flex h-[41.5%] w-[41.5%] flex-col items-center justify-center rounded-full border border-[#f3eadf]/14 bg-[#121016]/94 px-4 text-center shadow-[inset_0_0_28px_rgba(212,149,163,0.08),0_12px_32px_rgba(0,0,0,0.7)] backdrop-blur-md">
            <span className="max-w-full truncate font-mono-tech text-[9px] uppercase tracking-[0.18em] text-[#b4a0cc]/90 sm:text-[10px]">
              {selectedAlbum?.stationCode || 'FM'}
              {selectedAlbum?.year ? ` · ${selectedAlbum.year}` : ''}
            </span>

            <h2 className="mt-1 line-clamp-1 max-w-[94%] font-serif-editorial text-lg font-medium leading-tight text-[#f3eadf] sm:text-2xl">
              {selectedAlbum?.title}
            </h2>

            <p className="mt-0.5 max-w-[90%] truncate text-[11px] text-[#d495a3] sm:text-xs">
              {selectedAlbum?.artist}
            </p>

            {/* GTA-style < 1 / 4 > index selector */}
            <div className="mt-2 flex items-center gap-2 sm:mt-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => stepSelection(-1)}
                aria-label="Previous album"
                className="flex h-6 w-6 items-center justify-center rounded-full border border-[#f3eadf]/14 bg-[#1c1922]/85 text-[#f3eadf]/85 transition hover:border-[#d495a3]/55 hover:text-[#f3eadf] active:scale-90 sm:h-7 sm:w-7"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="font-mono-tech text-[11px] text-[#a69c93] sm:text-xs">
                {safeIndex + 1} / {total}
              </span>
              <button
                type="button"
                onClick={() => stepSelection(1)}
                aria-label="Next album"
                className="flex h-6 w-6 items-center justify-center rounded-full border border-[#f3eadf]/14 bg-[#1c1922]/85 text-[#f3eadf]/85 transition hover:border-[#d495a3]/55 hover:text-[#f3eadf] active:scale-90 sm:h-7 sm:w-7"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                if (!selectedAlbum) return;
                playNavSound();
                onOpenAlbum(selectedAlbum.id);
              }}
              className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-[#d495a3]/45 bg-[#d495a3]/16 px-3.5 py-1 text-[11px] font-medium tracking-wide text-[#f3eadf] transition hover:border-[#d495a3]/85 hover:bg-[#d495a3]/28 active:scale-95 sm:mt-3 sm:px-4 sm:py-1.5"
            >
              <Play className="h-2.5 w-2.5 fill-current text-[#d495a3]" />
              <span>Open</span>
            </button>
          </div>
        </div>
      </div>

      {/* Subtle navigation hint */}
      <p className="mt-5 text-center font-mono-tech text-[11px] tracking-wide text-[#a69c93]/75">
        use arrow keys or click a station · enter to open
      </p>
    </div>
  );
}
