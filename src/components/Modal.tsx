'use client';

import { useEffect } from 'react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  wide?: boolean;
  children: React.ReactNode;
}

export default function Modal({ isOpen, onClose, wide = false, children }: ModalProps) {
  useEffect(() => {
    if (!isOpen) return;

    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    const prevBodyOverscroll = document.body.style.overscrollBehavior;

    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    document.body.style.overscrollBehavior = 'none';

    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      document.body.style.overscrollBehavior = prevBodyOverscroll;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4 animate-modal-backdrop overscroll-contain"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`bg-white ${wide ? 'rounded-xl max-w-4xl max-h-[92vh] p-6 md:p-8' : 'rounded-lg max-w-2xl max-h-[90vh]'} w-full overflow-y-auto overscroll-contain shadow-2xl relative animate-modal-card`}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 bg-slate-900 text-white w-8 h-8 rounded-full hover:bg-yellow-400 hover:text-slate-900 transition flex items-center justify-center z-10"
        >
          <i className="fas fa-times"></i>
        </button>
        <div className={wide ? '' : 'p-6'}>{children}</div>
      </div>
    </div>
  );
}
