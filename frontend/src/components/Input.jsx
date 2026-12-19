import React, { forwardRef } from 'react';

const Input = forwardRef(function Input({
  as: Component = 'input',
  icon: Icon,
  variant = 'pill',
  className = '',
  inputClassName = '',
  ...props
}, ref) {
  return (
    <span className={`relative block ${className}`}>
      {Icon && (
        <Icon
          aria-hidden="true"
          className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
        />
      )}
      <Component
        ref={ref}
        className={`block w-full text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/25 disabled:cursor-not-allowed disabled:opacity-60 ${
          variant === 'form'
            ? 'rounded-[14px] border border-slate-300 bg-[var(--surface)] px-3 py-2 shadow-none'
            : 'rounded-full border-0 bg-[var(--surface)] px-4 py-3 shadow-[0_2px_12px_rgba(31,35,64,0.05)]'
        } ${Icon ? 'pl-11' : ''} ${inputClassName}`}
        {...props}
      />
    </span>
  );
});

export default Input;
