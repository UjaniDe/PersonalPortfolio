import localFont from 'next/font/local';
import { intro } from '@/content/site';
import './globals.css';
import './styles/walk.css';
import './styles/skills.css';
import './styles/lens.css';
import './styles/contact.css';

// All are under the Open Font License, see fonts/OFL.txt. Ujani Pen is this site's own hand.
const pen = localFont({
  src: './fonts/UjaniPen.woff2',
  variable: '--font-pen',
  weight: '400',
  display: 'block',
  adjustFontFallback: false,
});
const sans = localFont({
  src: './fonts/Archivo.woff2',
  variable: '--font-sans',
  weight: '100 900',
  display: 'block',
  declarations: [{ prop: 'font-stretch', value: '62% 125%' }],
});
// Archivo at its widest. A file of its own, because Safari has no wide letters on a canvas otherwise.
const wide = localFont({
  src: './fonts/ArchivoExpanded.woff2',
  variable: '--font-wide',
  weight: '100 900',
  display: 'block',
  preload: false,
});
const type = localFont({
  src: './fonts/CourierPrime.woff2',
  variable: '--font-type',
  weight: '400',
  display: 'block',
  adjustFontFallback: false,
});

export const metadata = {
  title: 'Ujani De',
  description: `Ujani De. ${intro}`,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${pen.variable} ${sans.variable} ${wide.variable} ${type.variable}`}>
      <body>{children}</body>
    </html>
  );
}
