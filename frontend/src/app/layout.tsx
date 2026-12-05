import type { Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'StateSync — Enterprise Fraud & Operational Continuity Workbench',
  description:
    'Your work never loses its place. Enterprise FinTech Fraud & Transaction Investigation Workbench with cross-device state reconstruction.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="font-sans bg-canvas text-ink-primary antialiased selection:bg-brand-tint selection:text-brand">
        {children}
      </body>
    </html>
  );
}
