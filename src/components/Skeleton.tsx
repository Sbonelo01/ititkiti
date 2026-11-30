export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`skeleton ${className}`} aria-hidden />;
}

export function SkeletonOnGreen({ className = "" }: { className?: string }) {
  return <div className={`skeleton bg-base-100/20 ${className}`} aria-hidden />;
}
