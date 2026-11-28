export default function QueueToast({ notice }) {
  if (!notice) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[4.8rem] z-[46] flex justify-center px-4 sm:bottom-[5.4rem]">
      <p className="animate-panel-in rounded-full border border-[#d495a3]/35 bg-[#1a1418]/95 px-3.5 py-1.5 font-mono-tech text-[11px] tracking-wide text-[#f3eadf] shadow-[0_10px_30px_rgba(0,0,0,0.35)]">
        Queued · {notice}
      </p>
    </div>
  );
}
