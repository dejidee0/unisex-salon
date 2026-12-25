/** Flat vector redraw, traced from the owner's logo. The link around it carries the name. */
export function Logo({ className }: { className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/brand/logo.svg" alt="" fetchPriority="low" width={3738} height={1596} className={className} />;
}
