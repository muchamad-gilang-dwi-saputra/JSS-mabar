'use client';

import { motion } from 'framer-motion';

export function Shuttlecock3D({
  className = 'w-10 h-10',
  spinning = false,
}: {
  className?: string;
  spinning?: boolean;
}) {
  return (
    <motion.svg
      viewBox="0 0 100 100"
      className={className}
      animate={
        spinning
          ? { rotate: [0, 360, 720], scale: [1, 1.18, 1] }
          : { y: [0, -4, 0], rotate: [-6, -2, -6] }
      }
      transition={
        spinning
          ? { duration: 0.7, ease: 'easeInOut' }
          : { duration: 3.2, repeat: Infinity, ease: 'easeInOut' }
      }
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="featherGrad" x1="20" y1="10" x2="85" y2="75" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="65%" stopColor="#E4E4E7" />
          <stop offset="100%" stopColor="#A1A1AA" />
        </linearGradient>
        <linearGradient id="goldBand" x1="20" y1="55" x2="55" y2="85" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="50%" stopColor="#F5B82E" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <radialGradient id="corkGrad" cx="35%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="70%" stopColor="#D4D4D8" />
          <stop offset="100%" stopColor="#71717A" />
        </radialGradient>
      </defs>
      <path d="M8 72L28 60" stroke="#F5B82E" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M12 83L33 69" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.8" />
      <path d="M18 91L38 76" stroke="#F5B82E" strokeWidth="3" strokeLinecap="round" />
      <path d="M44 50L56 12L67 16L52 54Z" fill="url(#featherGrad)" stroke="#000000" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M50 53L69 17L80 24L57 58Z" fill="url(#featherGrad)" stroke="#000000" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M55 57L81 27L90 36L61 63Z" fill="url(#featherGrad)" stroke="#000000" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M59 62L89 40L94 51L63 68Z" fill="url(#featherGrad)" stroke="#000000" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M40 53C47 51 58 61 62 70L55 76C50 67 41 59 34 59L40 53Z" fill="url(#goldBand)" stroke="#000000" strokeWidth="2.5" />
      <path d="M34 59C25 63 23 75 30 82C37 89 49 87 54 77L34 59Z" fill="url(#corkGrad)" stroke="#000000" strokeWidth="2.5" />
    </motion.svg>
  );
}
