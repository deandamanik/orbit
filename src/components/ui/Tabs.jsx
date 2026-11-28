import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';

export default function Tabs({
  items = [],
  value,
  defaultValue,
  onChange,
  variant = 'underline',
  className = '',
  panelClassName = '',
}) {
  const firstValue = items[0]?.value;
  const [internalValue, setInternalValue] = useState(defaultValue ?? firstValue);
  const activeValue = value !== undefined ? value : internalValue;
  const listRef = useRef(null);
  const tabRefs = useRef([]);
  const baseId = useId();
  const [indicator, setIndicator] = useState({
    left: 0,
    top: 0,
    width: 0,
    height: 0,
    ready: false,
  });

  const activeItem = items.find((item) => item.value === activeValue) || items[0];
  const activeIndex = Math.max(
    0,
    items.findIndex((item) => item.value === activeItem?.value)
  );

  const measureIndicator = () => {
    const activeEl = tabRefs.current[activeIndex];
    if (!activeEl) return;
    setIndicator({
      left: activeEl.offsetLeft,
      top: activeEl.offsetTop,
      width: activeEl.offsetWidth,
      height: activeEl.offsetHeight,
      ready: true,
    });
  };

  useLayoutEffect(() => {
    measureIndicator();
    const rafId = window.requestAnimationFrame(measureIndicator);
    return () => window.cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIndex, items.length, variant]);

  useEffect(() => {
    const listEl = listRef.current;
    if (!listEl || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(measureIndicator);
    ro.observe(listEl);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIndex, items.length, variant]);

  const selectTab = (nextValue) => {
    if (value === undefined) {
      setInternalValue(nextValue);
    }
    onChange?.(nextValue);
  };

  const handleKeyDown = (event, currentIndex) => {
    const enabled = items
      .map((item, idx) => (!item.disabled ? idx : -1))
      .filter((idx) => idx !== -1);
    if (enabled.length === 0) return;

    const currentPos = enabled.indexOf(currentIndex);
    let targetIndex = null;

    if (event.key === 'ArrowRight') {
      targetIndex = enabled[(currentPos + 1) % enabled.length];
    } else if (event.key === 'ArrowLeft') {
      targetIndex = enabled[(currentPos - 1 + enabled.length) % enabled.length];
    } else if (event.key === 'Home') {
      targetIndex = enabled[0];
    } else if (event.key === 'End') {
      targetIndex = enabled[enabled.length - 1];
    }

    if (targetIndex !== null) {
      event.preventDefault();
      const targetItem = items[targetIndex];
      selectTab(targetItem.value);
      tabRefs.current[targetIndex]?.focus();
    }
  };

  const listClasses =
    variant === 'pill'
      ? 'relative inline-flex flex-wrap items-center gap-0.5 rounded-full border border-line bg-canvas p-0.5'
      : 'relative flex items-center gap-6 border-b border-line overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden';

  return (
    <div className={className}>
      <div ref={listRef} role="tablist" aria-orientation="horizontal" className={listClasses}>
        {variant === 'pill' ? (
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute top-0 left-0 rounded-full bg-surface shadow-[0_1px_2px_rgba(23,25,35,0.06)] transition-[transform,width,height] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
              indicator.ready ? 'opacity-100' : 'opacity-0'
            }`}
            style={{
              width: `${indicator.width}px`,
              height: `${indicator.height}px`,
              transform: `translate(${indicator.left}px, ${indicator.top}px)`,
            }}
          />
        ) : (
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute bottom-0 left-0 h-[2px] rounded-full bg-cobalt transition-[transform,width] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
              indicator.ready ? 'opacity-100' : 'opacity-0'
            }`}
            style={{
              width: `${indicator.width}px`,
              transform: `translateX(${indicator.left}px)`,
            }}
          />
        )}

        {items.map((item, idx) => {
          const isActive = item.value === activeItem?.value;
          const tabId = `${baseId}-tab-${item.value}`;
          const panelId = `${baseId}-panel-${item.value}`;

          const tabClasses =
            variant === 'pill'
              ? `relative z-10 px-3.5 py-1 rounded-full text-[12.5px] whitespace-nowrap transition-colors duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-cobalt/35 disabled:opacity-50 disabled:cursor-not-allowed ${
                  isActive ? 'text-ink font-medium' : 'text-ink-muted hover:text-ink'
                }`
              : `relative z-10 pb-3 text-[14px] whitespace-nowrap transition-colors duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-cobalt/35 disabled:opacity-50 disabled:cursor-not-allowed ${
                  isActive ? 'text-cobalt font-semibold' : 'text-ink-muted hover:text-ink'
                }`;

          return (
            <button
              key={item.value}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              id={tabId}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={panelId}
              tabIndex={isActive ? 0 : -1}
              disabled={item.disabled}
              onClick={() => selectTab(item.value)}
              onKeyDown={(e) => handleKeyDown(e, idx)}
              className={tabClasses}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {activeItem?.content !== undefined && (
        <div
          id={`${baseId}-panel-${activeItem.value}`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-${activeItem.value}`}
          tabIndex={0}
          className={`mt-5 tab-animate focus:outline-none ${panelClassName}`}
        >
          {activeItem.content}
        </div>
      )}
    </div>
  );
}
