import type { Metadata } from 'next';
import './globals.css';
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
