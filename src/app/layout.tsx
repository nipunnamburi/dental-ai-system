import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import { TooltipProvider } from '@/components/ui/tooltip';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'Dental AI Diagnostic Suite | Panoramic OPG Analysis',
  description:
    'Clinical AI-assisted panoramic dental radiograph (OPG) segmentation, FDI tooth numbering, implant assessment, and structural anomaly workspace.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} dark h-full antialiased`}
    >
      <body className="min-h-full bg-[#0d181e] text-[#e6f1f5] flex flex-col">
        <TooltipProvider delay={180}>{children}</TooltipProvider>
      </body>
    </html>
  );
}
