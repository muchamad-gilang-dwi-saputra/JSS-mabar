import type { Metadata, Viewport } from 'next';
import { BadmintonRunner } from '@/components/BadmintonRunner';
import './globals.css';

export const viewport: Viewport = {
  themeColor: '#000000',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  title: 'Jombang Shuttle Squad | Court Rotation & Live Queue',
  description: 'Sistem manajemen rotasi lapangan dan antrean mabar real-time Jombang Shuttle Squad.',
  icons: {
    icon: '/logo-jss.png',
    apple: '/logo-jss.png',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'JSS Mabar',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className="dark">
      <body className="bg-[#000000] text-white antialiased">
        {children}
        <BadmintonRunner />
      </body>
    </html>
  );
}
