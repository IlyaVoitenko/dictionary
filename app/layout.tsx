import type { Metadata, Viewport } from 'next';
import { Onest } from 'next/font/google';
import Shell from '@/components/Shell';
import './globals.css';

const font = Onest({
  subsets: ['latin', 'cyrillic'],
  variable: '--font',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'End Words',
  description: 'Flashcards, quizzes and games for learning words in any language.',
  appleWebApp: { capable: true, title: 'End Words', statusBarStyle: 'black-translucent' },
};

export const viewport: Viewport = {
  themeColor: '#0a092d',
  width: 'device-width',
  initialScale: 1,
  // Страница занимает весь экран телефона, а отступы под вырез и полоску «домой» задаются в стилях.
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={font.variable} suppressHydrationWarning>
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
