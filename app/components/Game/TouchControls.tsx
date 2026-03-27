'use client';

import React from 'react';

interface TouchControlsProps {
  visible: boolean;
  press: (code: string) => void;
  release: (code: string) => void;
}

const btnBase =
  'select-none rounded-full flex items-center justify-center text-white/80 text-2xl font-bold active:scale-95 transition-transform';

const TouchControls: React.FC<TouchControlsProps> = ({
  visible,
  press,
  release,
}) => {
  if (!visible) return null;

  const handle = (code: string) => ({
    onTouchStart: (e: React.TouchEvent) => {
      e.preventDefault();
      press(code);
    },
    onTouchEnd: (e: React.TouchEvent) => {
      e.preventDefault();
      release(code);
    },
    onTouchCancel: (e: React.TouchEvent) => {
      e.preventDefault();
      release(code);
    },
  });

  return (
    <div className="absolute inset-0 pointer-events-none z-30">
      {/* D-Pad — bottom-left */}
      <div className="absolute bottom-6 left-6 flex gap-3 pointer-events-auto">
        <button
          {...handle('ArrowLeft')}
          className={`${btnBase} w-16 h-16 bg-black/40 border-2 border-yellow-500/60`}
          aria-label="Move Left"
        >
          ◀
        </button>
        <button
          {...handle('ArrowRight')}
          className={`${btnBase} w-16 h-16 bg-black/40 border-2 border-yellow-500/60`}
          aria-label="Move Right"
        >
          ▶
        </button>
      </div>

      {/* Jump — bottom-right */}
      <div className="absolute bottom-6 right-6 pointer-events-auto">
        <button
          {...handle('Space')}
          className={`${btnBase} w-20 h-20 bg-yellow-500/30 border-2 border-yellow-400/80`}
          aria-label="Jump"
        >
          ⬆
        </button>
      </div>
    </div>
  );
};

export default TouchControls;
