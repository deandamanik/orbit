export default function Card({
  children,
  variant = 'default',
  interactive = false,
  className = '',
  padding = 'p-5',
  header,
  footer,
  ...props
}) {
  const variantStyles =
    variant === 'featured'
      ? 'bento-featured'
      : variant === 'subtle'
      ? 'bg-canvas border border-line rounded-2xl'
      : interactive
      ? 'bento-card-interactive'
      : 'bento-card';

  const dividerClass =
    variant === 'featured' ? 'border-white/15' : 'border-line';

  return (
    <div
      className={`${variantStyles} overflow-hidden ${className}`}
      {...props}
    >
      {header && (
        <div className={`px-5 py-4 border-b ${dividerClass}`}>
          {header}
        </div>
      )}
      <div className={padding}>{children}</div>
      {footer && (
        <div className={`px-5 py-3.5 border-t ${dividerClass}`}>
          {footer}
        </div>
      )}
    </div>
  );
}
