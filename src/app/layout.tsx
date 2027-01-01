import type { Metadata } from 'next';
import { Geist } from 'next/font/google';
import './globals.css';

const geist = Geist({ subsets: ['latin'], variable: '--font-geist' });

export const metadata: Metadata = {
  title: {
    default: 'Erwin Gaitan - Senior Software Engineer',
    template: '%s - Erwin Gaitan',
  },
  description: 'Senior Software Engineer with industry experience since 2012.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={geist.variable}>
      <head>
        <meta name="version" content={new Date().toISOString()} />
      </head>
      <body className="bg-paper text-ink font-sans text-[17px] leading-relaxed antialiased">
        {children}
      </body>
    </html>
  );
}
