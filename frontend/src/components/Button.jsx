import React from 'react';

const VARIANT_STYLES = {
  primary: 'bg-[var(--primary)] text-white hover:bg-[#4A329B] shadow-[0_6px_16px_rgba(91,63,181,0.18)]',
  accent: 'bg-[var(--accent)] text-[var(--text)] hover:bg-[#E7B928] shadow-[0_6px_16px_rgba(245,200,66,0.22)]',
  ghost: 'bg-transparent text-[var(--text)] hover:bg-[var(--primary-soft)] hover:text-[var(--primary)]'
};

const SIZE_STYLES = {
  sm: 'h-9 px-3 text-xs',
  md: 'h-10 px-4 text-sm',
  lg: 'h-12 px-5 text-sm'
};

export default function Button({
  children,
  as: Component = 'button',
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  disabled = false,
  ...props
}) {
  const componentProps = Component === 'button'
    ? { type, disabled }
    : {};

  return (
    <Component
      {...componentProps}
      className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-semibold transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-55 ${VARIANT_STYLES[variant] || VARIANT_STYLES.primary} ${SIZE_STYLES[size] || SIZE_STYLES.md} ${className}`}
      {...props}
    >
      {children}
    </Component>
  );
}
