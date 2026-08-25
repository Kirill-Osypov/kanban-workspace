import { clsx } from 'clsx';
import type { Metadata } from 'next';
import { JetBrains_Mono, Manrope } from 'next/font/google';
import { StoreProvider } from '@/components/StoreProvider';
import '@/styles/globals.scss';

const manrope = Manrope({
  variable: '--font-manrope',
  subsets: ['latin', 'cyrillic'],
  display: 'swap',
});

// Board IDs are long hex strings, so the monospace face needs unambiguous
// glyphs for 0/O and 1/l.
const jetbrainsMono = JetBrains_Mono({
  variable: '--font-jetbrains-mono',
  subsets: ['latin', 'cyrillic'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Kanban Workspace',
  description: 'Anonymous kanban boards for task management',
};

function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={clsx(manrope.variable, jetbrainsMono.variable)}>
      <body>
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  );
}

export default RootLayout;
