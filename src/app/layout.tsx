import type { Metadata } from 'next';
import './globals.css';
import {OfflineSetup} from '@/components/offline-setup';
import {TooltipProvider} from '@/components/ui/tooltip';
const description = 'Estude para o ENEM com aulas, questões, revisão de redação e materiais do P.E.M.';
export const metadata: Metadata = {
  metadataBase: new URL('https://pem-monarcas.vercel.app'),
  title: { default: 'P.E.M · MONARCAS', template: '%s · P.E.M' },
  description,
  manifest: '/manifest.webmanifest',
  icons: { icon: '/monarcas.webp' },
  openGraph: {
    title: 'P.E.M · MONARCAS',
    description,
    locale: 'pt_BR',
    type: 'website',
    images: [{ url: '/monarcas.webp', width: 1024, height: 1024, alt: 'Monarcas' }],
  },
};
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="pt-BR" className="dark" data-scroll-behavior="smooth"><body><a href="#main" className="skip-link">Ir ao conteúdo</a><OfflineSetup/><TooltipProvider>{children}</TooltipProvider></body></html>; }
