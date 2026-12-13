import type { Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import { themeScript } from '@/lib/theme';
import './globals.css';
import "./dashboard.css";
import "./practice.css";
import "./focus.css";
import "./library.css";
import "./roadmaps.css";
import "./checklist.css";
import "./notes.css";

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const jetbrainsMono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-jetbrains' });

export const metadata: Metadata = {
  title: 'Interview Memory',
  description: 'Notion-powered spaced interview practice',
  icons: {
    icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="%23FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="24" height="24" rx="6" fill="%230F766E" stroke="none"/><g transform="translate(3 3) scale(.75)"><path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M18 2.5v4h-4"/><path d="M8.5 12.2l2.5 2.5 4.5-5"/></g></svg>',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // The boot script overrides data-theme before hydration.
    <html lang="en" data-theme="dark" className={`${inter.variable} ${jetbrainsMono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
