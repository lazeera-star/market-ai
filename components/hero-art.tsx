export function HeroArt({ className = '', label }: { className?: string; label: string }) {
  return (
    <div className={`hero-art ${className}`} role="img" aria-label={label}>
      <div className="steam" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
    </div>
  )
}
