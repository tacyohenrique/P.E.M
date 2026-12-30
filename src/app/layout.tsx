import type { Metadata } from 'next';
import './globals.css';
import {OfflineSetup} from '@/components/offline-setup';
import {TooltipProvider} from '@/components/ui/tooltip';
const description = 'Estude para o ENEM com aulas, questões, revisão de redação e materiais do P.E.M.';
const shareImage = { url: '/pem-512.png', width: 512, height: 512, alt: 'Identidade visual do P.E.M. Monarcas', type: 'image/png' };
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
    siteName: 'P.E.M · MONARCAS',
    type: 'website',
    images: [shareImage],
  },
  twitter: { card: 'summary', title: 'P.E.M · MONARCAS', description, images: [shareImage] },
};
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="pt-BR" className="dark" data-scroll-behavior="smooth"><body><a href="#main" className="skip-link">Ir ao conteúdo</a><OfflineSetup/><TooltipProvider>{children}</TooltipProvider></body></html>; }
