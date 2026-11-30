const EmptyState = ({ icon, text }: { readonly icon: string; readonly text: string }) => (
  <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-(--ctp-surface2) bg-(--ctp-mantle) px-4 py-8 text-center text-[0.9rem] text-(--ctp-subtext0)">
    <i className={`${icon} text-2xl opacity-60`} aria-hidden="true"></i>
    <p className="m-0">{text}</p>
  </div>
);

export default EmptyState;
