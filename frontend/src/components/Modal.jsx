import React from 'react';

export default function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  dialogRef,
  labelledBy = 'modal-title',
  size = 'md',
  closeDisabled = false,
  className = ''
}) {
  if (!open) return null;

  const sizeStyles = {
    sm: 'max-w-md',
    md: 'max-w-xl',
    lg: 'max-w-lg',
    xl: 'max-w-3xl'
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#1F2340]/45 p-4 backdrop-blur-sm sm:items-center"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !closeDisabled) onClose?.();
      }}
    >
      <section
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        className={`my-auto max-h-[calc(100vh-2rem)] w-full overflow-y-auto rounded-[20px] bg-[var(--surface)] p-5 shadow-[0_24px_80px_rgba(31,35,64,0.18)] sm:p-6 ${sizeStyles[size] || sizeStyles.md} ${className}`}
      >
        {(title || description) && (
          <div className="mb-5">
            {title && (
              <h2 id={labelledBy} className="text-lg font-bold text-[var(--text)]">
                {title}
              </h2>
            )}
            {description && (
              <p className="mt-1 text-sm leading-6 text-[var(--text-muted)]">
                {description}
              </p>
            )}
          </div>
        )}
        {children}
        {footer && <div className="mt-5">{footer}</div>}
      </section>
    </div>
  );
}
