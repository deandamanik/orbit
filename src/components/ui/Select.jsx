import { useId } from 'react';
import { ChevronDown } from 'lucide-react';

export default function Select({
  label,
  error,
  helperText,
  options = [],
  placeholder,
  size = 'md',
  pill = false,
  className = '',
  wrapperClassName = '',
  id,
  children,
  ...props
}) {
  const generatedId = useId();
  const selectId = id || generatedId;
  const errorId = `${selectId}-error`;
  const helperId = `${selectId}-helper`;

  const sizeStyles = {
    sm: pill ? 'h-[34px] text-[13px] pl-3.5 pr-9' : 'h-8 text-[13px] pl-3 pr-8',
    md: pill ? 'h-10 text-[13.5px] pl-4 pr-10' : 'h-10 text-[13.5px] pl-3.5 pr-9',
  };

  const widthClass = /\bw-/.test(wrapperClassName) ? '' : 'w-full';

  return (
    <div className={`${widthClass} flex flex-col gap-1.5 ${wrapperClassName}`}>
      {label && (
        <label
          htmlFor={selectId}
          className="text-[12.5px] font-medium text-ink select-none"
        >
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        <select
          id={selectId}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? errorId : helperText ? helperId : undefined}
          className={`w-full appearance-none bg-surface border ${
            error
              ? 'border-red-400 focus:border-red-500'
              : 'border-line focus:border-cobalt'
          } ${pill ? 'rounded-full' : 'rounded-lg'} text-ink transition-colors duration-150 focus:outline-none disabled:bg-canvas disabled:text-ink-muted disabled:cursor-not-allowed cursor-pointer ${
            sizeStyles[size] || sizeStyles.md
          } ${className}`}
          {...props}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {children ||
            options.map((opt) => {
              const optionValue = typeof opt === 'string' ? opt : opt.value;
              const optionLabel = typeof opt === 'string' ? opt : opt.label;
              const optionDisabled = typeof opt === 'object' ? Boolean(opt.disabled) : false;
              return (
                <option key={optionValue} value={optionValue} disabled={optionDisabled}>
                  {optionLabel}
                </option>
              );
            })}
        </select>
        <ChevronDown
          className={`text-ink-muted absolute pointer-events-none ${
            pill ? 'w-3.5 h-3.5 right-3' : 'w-4 h-4 right-2.5'
          }`}
          aria-hidden="true"
        />
      </div>
      {error && (
        <p id={errorId} className="text-[12px] text-red-600" role="alert">
          {error}
        </p>
      )}
      {helperText && !error && (
        <p id={helperId} className="text-[12px] text-ink-muted">
          {helperText}
        </p>
      )}
    </div>
  );
}
