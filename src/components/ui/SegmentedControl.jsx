import { useEffect, useLayoutEffect, useRef, useState } from 'react';

export default function SegmentedControl({
  options = [],
  value,
  onChange,
  shape = 'pill',
  size = 'md',
  fullWidth = false,
  ariaLabel,
  className = '',
}) {
  const trackRef = useRef(null);
  const buttonRefs = useRef([]);
  const [thumb, setThumb] = useState({
    left: 0,
    top: 0,
    width: 0,
    height: 0,
    ready: false,
  });

  const activeIndex = Math.max(
    0,
    options.findIndex((opt) => opt.value === value)
  );

  const measureThumb = () => {
    const activeBtn = buttonRefs.current[activeIndex];
    if (!activeBtn) return;
    setThumb({
      left: activeBtn.offsetLeft,
      top: activeBtn.offsetTop,
      width: activeBtn.offsetWidth,
      height: activeBtn.offsetHeight,
      ready: true,
    });
  };

  useLayoutEffect(() => {
    measureThumb();
    const rafId = window.requestAnimationFrame(measureThumb);
    return () => window.cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIndex, options.length, fullWidth, size, shape]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(measureThumb);
    ro.observe(track);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIndex, options.length]);

  const handleKeyDown = (event, idx) => {
    if (!options.length) return;
    let nextIdx = null;
    if (event.key === 'ArrowRight') nextIdx = (idx + 1) % options.length;
    else if (event.key === 'ArrowLeft')
      nextIdx = (idx - 1 + options.length) % options.length;
    else if (event.key === 'Home') nextIdx = 0;
    else if (event.key === 'End') nextIdx = options.length - 1;

    if (nextIdx !== null) {
      event.preventDefault();
      onChange?.(options[nextIdx].value);
      buttonRefs.current[nextIdx]?.focus();
    }
  };

  const trackShapeCls =
    shape === 'pill'
      ? 'rounded-full border border-line bg-canvas p-0.5'
      : 'rounded-lg border border-line bg-canvas p-0.5';

  const thumbRadiusCls = shape === 'pill' ? 'rounded-full' : 'rounded-md';

  const sizeCls =
    size === 'xs'
      ? 'px-2.5 py-1 text-[12px]'
      : size === 'sm'
      ? 'px-3 py-1 text-[12px]'
      : size === 'lg'
      ? 'px-4 py-1.5 text-[13px]'
      : 'px-3.5 py-1 text-[12.5px]';

  return (
    <div
      ref={trackRef}
      role="tablist"
      aria-label={ariaLabel}
      className={`relative items-center select-none ${
        fullWidth ? 'flex w-full' : 'inline-flex'
      } ${trackShapeCls} ${className}`}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-0 left-0 bg-surface shadow-[0_1px_2px_rgba(23,25,35,0.06)] transition-[transform,width,height] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${thumbRadiusCls} ${
          thumb.ready ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          width: `${thumb.width}px`,
          height: `${thumb.height}px`,
          transform: `translate(${thumb.left}px, ${thumb.top}px)`,
        }}
      />

      {options.map((opt, idx) => {
        const isActive = opt.value === value;
        return (
          <button
            key={opt.value}
            ref={(el) => {
              buttonRefs.current[idx] = el;
            }}
            type="button"
            role="tab"
            aria-selected={isActive}
            tabIndex={isActive ? 0 : -1}
            onClick={() => onChange?.(opt.value)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={`relative z-10 whitespace-nowrap transition-colors duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-cobalt/35 ${thumbRadiusCls} ${
              fullWidth ? 'flex-1 text-center' : ''
            } ${sizeCls} ${
              isActive ? 'text-ink font-medium' : 'text-ink-muted hover:text-ink'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
