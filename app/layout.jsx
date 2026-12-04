import { IBM_Plex_Mono, IBM_Plex_Sans } from 'next/font/google';
import ServiceWorker from './ServiceWorker';
import './globals.css';

// next/font descarga las fuentes al compilar y las sirve desde el propio sitio:
// el navegador nunca pide nada a Google.
const sans = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['400', '600'],
  variable: '--font-sans',
  display: 'swap',
});

const mono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata = {
  title: 'limpio. — Limpiador de texto de WhatsApp',
  description:
    'Quita fechas, horas y nombres de contacto de chats copiados de WhatsApp. Funciona en tu navegador, sin enviar nada.',
  manifest: '/manifest.webmanifest',
  icons: { icon: '/icon.svg' },
};

// Los valores coinciden con --bg de cada tema (globals.css).
export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f4f4f1' },
    { media: '(prefers-color-scheme: dark)', color: '#131517' },
  ],
};

// Aplica el tema guardado antes del primer pintado para evitar parpadeos.
// Solo se guarda la preferencia de tema; el chat nunca se guarda.
const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem('limpio-theme');if(t==='light'||t==='dark'){document.documentElement.setAttribute('data-theme',t);var c=t==='dark'?'#131517':'#f4f4f1';document.querySelectorAll('meta[name="theme-color"]').forEach(function(m){m.setAttribute('content',c)})}}catch(e){}})();`;

export default function RootLayout({ children }) {
  return (
    <html lang="es" className={`${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        {children}
        <ServiceWorker />
      </body>
    </html>
  );
}
