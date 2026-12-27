import React, { useEffect, useState } from 'react';
import { ArrowUp } from '@phosphor-icons/react';

interface BackToTopButtonProps {
  /** True when the bottom floating navigation dock is visible */
  hasBottomNav: boolean;
}

export const BackToTopButton: React.FC<BackToTopButtonProps> = ({ hasBottomNav }) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 360);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleClick = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label="Về đầu trang"
      title="Về đầu trang"
      className={`fixed right-4 z-30 w-11 h-11 rounded-full flex items-center justify-center p-surface p-shadow cursor-pointer transition-all duration-300 ${
        visible
          ? 'opacity-100 translate-y-0 scale-100 pointer-events-auto'
          : 'opacity-0 translate-y-3 scale-90 pointer-events-none'
      }`}
      style={{
        bottom: hasBottomNav
          ? 'calc(84px + env(safe-area-inset-bottom, 0px))'
          : 'calc(20px + env(safe-area-inset-bottom, 0px))',
        border: '1px solid var(--p-border)',
        color: 'var(--p-brand-text)',
      }}
    >
      <ArrowUp size={20} weight="bold" />
    </button>
  );
};
