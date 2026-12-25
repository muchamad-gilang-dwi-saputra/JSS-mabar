'use client';

import React, { useState, useEffect } from 'react';
import { RotateCw, Maximize2, Minimize2 } from 'lucide-react';

export function LiveScoreLandscape({
  children,
}: {
  children: React.ReactNode;
}) {
  const [rotated, setRotated] = useState(false);
  const [viewport, setViewport] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const update = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  const toggleLandscape = async () => {
    const next = !rotated;
    setRotated(next);

    try {
      const orientation = screen.orientation as ScreenOrientation & {
        lock?: (mode: 'landscape' | 'portrait') => Promise<void>;
        unlock?: () => void;
      };
      if (next && orientation?.lock) {
        await orientation.lock('landscape');
      } else if (!next && orientation?.unlock) {
        orientation.unlock();
      }
    } catch {
      // Diabaikan: rotasi CSS tetap aktif
    }
  };

  // Saat diputar 90deg, lebar visual menjadi tinggi viewport dan sebaliknya
  const stageStyle: React.CSSProperties | undefined =
    rotated && viewport.w > 0 && viewport.h > 0
      ? {
          position: 'fixed',
          top: '50%',
          left: '50%',
          width: `${viewport.h}px`,
          height: `${viewport.w}px`,
          transform: 'translate(-50%, -50%) rotate(90deg)',
          transformOrigin: 'center center',
          zIndex: 60,
        }
      : undefined;

  return (
    <>
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-600/50 bg-[#141927] px-4 py-2.5 mb-3">
        <span className="text-xs font-black text-[#FDE047] flex items-center gap-2">
          <RotateCw className="w-4 h-4 shrink-0"/>
          Mode papan skor
        </span>
        <button
          type="button"
          onClick={toggleLandscape}
          className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-b from-[#FEF08A] to-[#EAB308] px-4 py-1.5 text-xs font-black text-black cursor-pointer"
        >
          {rotated ? (
            <>
              <Minimize2 className="w-3.5 h-3.5"/>
              Portrait
            </>
          ) : (
            <>
              <Maximize2 className="w-3.5 h-3.5"/>
              Landscape
            </>
          )}
        </button>
      </div>

      <div
        style={stageStyle}
        className={
          rotated
            ? 'overflow-y-auto bg-[#07090F] p-3 sm:p-5'
            : 'space-y-4'
        }
      >
        {rotated && (
          <div className="sticky top-0 z-20 flex items-center justify-between rounded-2xl border border-emerald-400/40 bg-[#0B1613]/95 px-4 py-2 mb-3 backdrop-blur">
            <span className="text-xs font-black text-emerald-200">
              Live Score · Landscape
            </span>
            <button
              type="button"
              onClick={toggleLandscape}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#FACC15] px-3.5 py-1 text-xs font-black text-black cursor-pointer"
            >
              <Minimize2 className="w-3.5 h-3.5"/>
              Keluar Landscape
            </button>
          </div>
        )}
        {children}
      </div>
    </>
  );
}
