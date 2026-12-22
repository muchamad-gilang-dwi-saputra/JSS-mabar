'use client';

import { useState } from 'react';

interface Character {
  name: string;
  src: string;
  duration: number; // detik untuk 1x melintasi layar
  delay: number; // detik (negatif agar sudah tersebar di awal)
  bottomOffset: number; // px untuk kedalaman lane
  scale: number;
}

const ALL_CHARACTERS: Character[] = [
  { name: 'Luffy', src: '/chibi/luffy.png', duration: 11, delay: 0, bottomOffset: 4, scale: 1 },
  { name: 'Zoro', src: '/chibi/zoro.png', duration: 11.4, delay: -1.1, bottomOffset: 8, scale: 0.98 },
  { name: 'Sanji', src: '/chibi/sanji.png', duration: 10.8, delay: -2.2, bottomOffset: 3, scale: 0.95 },
  { name: 'Naruto', src: '/chibi/naruto.png', duration: 11.2, delay: -3.3, bottomOffset: 9, scale: 0.98 },
  { name: 'Kakashi', src: '/chibi/kakashi.png', duration: 11.6, delay: -4.4, bottomOffset: 5, scale: 0.96 },
  { name: 'Sasuke', src: '/chibi/sasuke.png', duration: 10.9, delay: -5.5, bottomOffset: 8, scale: 0.98 },
  { name: 'Itachi', src: '/chibi/itachi.png', duration: 11.5, delay: -6.6, bottomOffset: 4, scale: 0.96 },
  { name: 'Obito', src: '/chibi/obito.png', duration: 11.1, delay: -7.7, bottomOffset: 7, scale: 0.98 },
  { name: 'Uchiha Madara', src: '/chibi/madara.png', duration: 11.8, delay: -8.8, bottomOffset: 5, scale: 1 },
  { name: 'Goku', src: '/chibi/goku.png', duration: 10.7, delay: -9.9, bottomOffset: 9, scale: 0.98 },
  { name: 'Vegeta', src: '/chibi/vegeta.png', duration: 11.3, delay: -11.0, bottomOffset: 3, scale: 0.96 },
  { name: 'Frieza', src: '/chibi/frieza.png', duration: 11.5, delay: -12.1, bottomOffset: 6, scale: 0.96 },
];

export function BadmintonRunner() {
  const [missingFiles, setMissingFiles] = useState<Record<string, boolean>>({});

  // Hanya karakter yang berhasil dimuat di public/chibi/
  const activeCharacters = ALL_CHARACTERS.filter((c) => !missingFiles[c.src]);

  if (activeCharacters.length === 0) return null;

  const handleImageError = (src: string) => {
    setMissingFiles((prev) => (prev[src] ? prev : { ...prev, [src]: true }));
  };

  return (
    <div
      aria-hidden="true"
      className="fixed bottom-0 left-0 right-0 h-16 pointer-events-none overflow-hidden z-40 select-none bg-transparent"
    >
      <style>{`
        @keyframes jssParadeAcross {
          0% {
            transform: translate3d(-120px, 0, 0);
          }
          100% {
            transform: translate3d(calc(100vw + 120px), 0, 0);
          }
        }
        @keyframes jssBounceRun {
          0%, 100% {
            transform: translateY(0px) rotate(-3deg);
          }
          50% {
            transform: translateY(-6px) rotate(4deg);
          }
        }
        @keyframes jssFloorShadow {
          0%, 100% {
            transform: scaleX(1);
            opacity: 0.7;
          }
          50% {
            transform: scaleX(0.72);
            opacity: 0.3;
          }
        }
        .jss-runner-track {
          animation-name: jssParadeAcross;
          animation-timing-function: linear;
          animation-iteration-count: infinite;
          will-change: transform;
        }
        .jss-runner-sprite {
          animation: jssBounceRun 0.32s ease-in-out infinite;
          will-change: transform;
        }
        .jss-runner-shadow {
          animation: jssFloorShadow 0.32s ease-in-out infinite;
        }
      `}</style>

      {/* Garis batas lintasan tipis di paling bawah */}
      <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#F5B82E]/35 to-transparent" />

      {/* Semua karakter aktif berjalan bebarengan */}
      {activeCharacters.map((char, idx) => (
        <div
          key={char.src}
          className="jss-runner-track absolute left-0 flex flex-col items-center"
          style={{
            bottom: `${char.bottomOffset}px`,
            zIndex: 10 + idx,
            animationDuration: `${char.duration}s`,
            animationDelay: `${char.delay}s`,
          }}
        >
          {/* Gambar Chibi */}
          <div
            className="jss-runner-sprite relative flex items-center justify-center"
            style={{
              transform: `scale(${char.scale})`,
              animationDelay: `${-(idx * 0.08)}s`,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={char.src}
              alt={char.name}
              onError={() => handleImageError(char.src)}
              className="h-11 w-auto object-contain bg-transparent drop-shadow-[0_3px_6px_rgba(0,0,0,0.85)]"
            />
          </div>

          {/* Bayangan Lantai */}
          <div className="jss-runner-shadow -mt-0.5 w-8 h-1 rounded-full bg-black/75 blur-[1px]" />
        </div>
      ))}
    </div>
  );
}
