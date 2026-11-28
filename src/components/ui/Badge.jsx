const BADGE_VARIANTS = {
  // Segment aliases
  'high-value': 'bg-cobalt-soft text-cobalt border-cobalt-border',
  loyal: 'bg-teal-50 text-[#0F766E] border-teal-200/80',
  promising: 'bg-violet-50 text-violet-700 border-violet-200/80',
  'at-risk': 'bg-tangerine-soft text-tangerine-dark border-[#FDD7B8]',

  // Mamdani loyalty levels
  'very-high': 'bg-teal-50 text-[#0F766E] border-teal-200/70',
  high: 'bg-cobalt-soft text-cobalt border-cobalt-border',
  medium: 'bg-yellow-50 text-[#A16207] border-yellow-200/80',
  low: 'bg-tangerine-soft text-tangerine-dark border-[#FDD7B8]',
  'very-low': 'bg-red-50 text-[#DC2626] border-red-200/80',

  // Brand & general statuses
  cobalt: 'bg-cobalt-soft text-cobalt border-transparent',
  tangerine: 'bg-tangerine-soft text-tangerine-dark border-transparent',
  success: 'bg-teal-50 text-[#0F766E] border-teal-200/70',
  warning: 'bg-tangerine-soft text-tangerine-dark border-[#FDD7B8]',
  danger: 'bg-red-50 text-[#DC2626] border-red-200/80',
  info: 'bg-cobalt-soft text-cobalt border-cobalt-border',
  neutral: 'bg-canvas text-ink-muted border-line',
};

const DOT_COLORS = {
  'high-value': 'bg-cobalt',
  loyal: 'bg-[#0D9488]',
  promising: 'bg-violet-600',
  'at-risk': 'bg-tangerine',
  'very-high': 'bg-[#0F766E]',
  high: 'bg-cobalt',
  medium: 'bg-[#EAB308]',
  low: 'bg-tangerine',
  'very-low': 'bg-[#DC2626]',
  cobalt: 'bg-cobalt',
  tangerine: 'bg-tangerine',
  success: 'bg-teal-600',
  warning: 'bg-tangerine',
  danger: 'bg-red-500',
  info: 'bg-cobalt',
  neutral: 'bg-ink-muted',
};

export default function Badge({
  children,
  variant = 'neutral',
  size = 'md',
  pill = false,
  className = '',
  dot = false,
  ...props
}) {
  const sizes = {
    sm: 'text-[11px] px-2 py-0.5 gap-1.5 font-medium leading-4',
    md: 'text-[12px] px-2.5 py-1 gap-1.5 font-medium leading-4',
  };

  return (
    <span
      className={`inline-flex items-center border select-none tabular transition-colors ${
        pill ? 'rounded-full' : 'rounded-md'
      } ${BADGE_VARIANTS[variant] || BADGE_VARIANTS.neutral} ${
        sizes[size] || sizes.md
      } ${className}`}
      {...props}
    >
      {dot && (
        <span
          aria-hidden="true"
          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
            DOT_COLORS[variant] || DOT_COLORS.neutral
          }`}
        />
      )}
      {children}
    </span>
  );
}
