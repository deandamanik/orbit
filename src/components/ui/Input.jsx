import { useId } from 'react';

export default function Input({
  label,
  error,
  helperText,
  icon: Icon,
  rightElement,
  size = 'md',
  pill = false,
  className = '',
  wrapperClassName = '',
  id,
  ...props
}) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const errorId = `${inputId}-error`;
  const helperId = `${inputId}-helper`;

  const sizeStyles = {
    sm: 'h-8 text-[13px] px-3',
    md: 'h-10 text-[14px] px-3.5',
  };

  return (
    <div className={`w-full flex flex-col gap-1.5 ${wrapperClassName}`}>
      {label && (
        <label
          htmlFor={inputId}
          className="text-[12.5px] font-medium text-ink select-none"
        >
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {Icon && (
          <div className="absolute left-3 text-ink-muted pointer-events-none">
            <Icon className="w-4 h-4" aria-hidden="true" />
          </div>
        )}
        <input
          id={inputId}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={
            error ? errorId : helperText ? helperId : undefined
          }
          className={`w-full bg-surface border ${
            error
              ? 'border-red-400 focus:border-red-500'
              : 'border-line focus:border-cobalt'
          } ${pill ? 'rounded-full' : 'rounded-lg'} text-ink placeholder:text-ink-muted ${
            sizeStyles[size] || sizeStyles.md
          } ${Icon ? 'pl-9' : ''} ${rightElement ? 'pr-10' : ''} transition-colors duration-150 focus:outline-none disabled:bg-canvas disabled:text-ink-muted disabled:cursor-not-allowed ${className}`}
          {...props}
        />
        {rightElement && (
          <div className="absolute right-2.5 flex items-center">
            {rightElement}
          </div>
        )}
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
