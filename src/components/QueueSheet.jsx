import { X } from 'lucide-react';

export default function QueueSheet({ queue, albums, onRemove, onClear, onClose }) {
  const rows = queue
    .map((item) => {
      const album = albums.find((entry) => entry.id === item.albumId);
      const track = album?.tracks?.find((entry) => entry.id === item.trackId);
      return { ...item, album, track };
    })
    .filter((item) => item.track);

  return (
    <div className="fixed inset-x-0 bottom-[4.6rem] z-[45] mx-auto w-full max-w-md px-3 sm:bottom-[5.2rem]">
      <div className="animate-panel-in overflow-hidden rounded-2xl border border-[#f3eadf]/12 bg-[#141218]/96 shadow-[0_18px_50px_rgba(0,0,0,0.5)] backdrop-blur-md">
        <div className="flex items-center justify-between border-b border-[#f3eadf]/10 px-3.5 py-2.5">
          <p className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#d495a3]">
            Up next · {rows.length}
          </p>
          <div className="flex items-center gap-2">
            {rows.length > 0 && (
              <button
                type="button"
                onClick={onClear}
                className="text-[11px] text-[#a69c93] hover:text-[#f3eadf]"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close queue"
              className="rounded-full p-1 text-[#a69c93] hover:text-[#f3eadf]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
        {rows.length === 0 ? (
          <p className="px-3.5 py-5 text-center font-serif-editorial text-base italic text-[#c9bfb4]">
            The queue is empty.
          </p>
        ) : (
          <ul className="max-h-64 overflow-y-auto p-1.5">
            {rows.map((item, index) => (
              <li key={item.queueId} className="flex items-center gap-2.5 rounded-xl px-2 py-1.5">
                <span className="w-4 font-mono-tech text-[10px] text-[#a69c93]">{index + 1}</span>
                <img src={item.album?.artwork} alt="" className="h-8 w-8 rounded-md object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm text-[#f3eadf]">{item.track.title}</p>
                  <p className="truncate text-[11px] text-[#a69c93]">{item.album?.title}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onRemove(item.queueId)}
                  aria-label={`Remove ${item.track.title} from queue`}
                  className="rounded-full p-1 text-[#a69c93] hover:text-[#f3eadf]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
