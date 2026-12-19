import React, { forwardRef } from 'react';

const Input = forwardRef(function Input({
  icon: Icon,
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
      <input
        ref={ref}
        className={`block w-full rounded-full border-0 bg-[var(--surface)] px-4 py-3 text-sm text-[var(--text)] shadow-[0_2px_12px_rgba(31,35,64,0.05)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/25 disabled:cursor-not-allowed disabled:opacity-60 ${Icon ? 'pl-11' : ''} ${inputClassName}`}
        {...props}
      />
    </span>
  );
});

export default Input;
