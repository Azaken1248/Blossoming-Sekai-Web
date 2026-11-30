const Skeleton = ({ lines = 3 }: { readonly lines?: number }) => (
  <div role="status" aria-label="Loading" className="flex flex-col gap-3">
    {Array.from({ length: lines }, (_, index) => (
      <div key={index} className="h-4 animate-pulse rounded bg-(--ctp-surface1)" style={{ width: `${90 - index * 15}%` }} />
    ))}
  </div>
);

export default Skeleton;
