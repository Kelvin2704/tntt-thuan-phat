import React from 'react';

interface ToastProps {
  message: string | null;
}

export const Toast: React.FC<ToastProps> = ({ message }) => {
  if (!message) return null;
  return (
    <div
      className="fixed top-5 left-1/2 -translate-x-1/2 z-[70] px-4 py-2.5 rounded-full text-sm font-semibold shadow-lg whitespace-nowrap max-w-[92vw] truncate"
      style={{ background: 'var(--p-brand)', color: 'var(--p-on-brand)' }}
      role="status"
    >
      {message}
    </div>
  );
};
