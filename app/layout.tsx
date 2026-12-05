import type { Metadata, Viewport } from 'next';
import './globals.css';
import './mobile-world.css';
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};
export const metadata: Metadata = {
  title: 'Teddy Banker — Out amongst it',
  description: 'Photographer and director. Montana and elsewhere.',
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
