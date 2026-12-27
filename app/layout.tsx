import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { Analytics } from '@vercel/analytics/next';
import './globals.css';

const display = localFont({ src: './fonts/anybody.woff2', variable: '--display', weight: '100 900', display: 'swap', declarations: [{ prop: 'font-stretch', value: '50% 150%' }] });
const text = localFont({ src: './fonts/schibsted.woff2', variable: '--text', weight: '400 900', display: 'swap' });
const ADSENSE = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;

export const metadata: Metadata = {
  metadataBase: new URL('https://leonida.city'),
  title: { default: 'Leonida City: GTA 6 map, guide and secrets', template: '%s | Leonida City' },
  description: 'The GTA 6 map in 3D with every collectible, rare car and safe code, plus missions in order, confirmed cheats, easter eggs and a progress tracker.',
  alternates: { canonical: '/' },
  openGraph: { title: 'Leonida City', description: 'The GTA 6 map in 3D, missions, cheats, rare cars, easter eggs and safe codes.', url: '/', siteName: 'Leonida City', type: 'website', images: [{ url: '/stills/share.jpg', width: 1200, height: 630, alt: 'Ocean Beach and Downtown Vice City at sunset on the Leonida City 3D map' }] },
  twitter: { card: 'summary_large_image', title: 'Leonida City', description: 'The GTA 6 map in 3D, missions, cheats, rare cars, easter eggs and safe codes.', images: ['/stills/share.jpg'] },
  ...(ADSENSE ? { other: { 'google-adsense-account': ADSENSE } } : {}),
};
export const viewport: Viewport = { themeColor: '#04363d', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={`${display.variable} ${text.variable}`}><body>{children}<Analytics /></body></html>;
}
