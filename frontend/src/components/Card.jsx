import React from 'react';

export default function Card({
  as: Component = 'div',
  children,
  className = '',
  padding = 'md',
  ...props
}) {
  const paddingStyles = {
    none: '',
    sm: 'p-4',
    md: 'p-5',
    lg: 'p-6'
  };

  return (
    <Component
      className={`rounded-[20px] border border-black/[0.04] bg-[var(--surface)] shadow-[0_8px_24px_rgba(31,35,64,0.05)] ${paddingStyles[padding] || paddingStyles.md} ${className}`}
      {...props}
    >
      {children}
    </Component>
  );
}
