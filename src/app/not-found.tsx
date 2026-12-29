import Link from 'next/link';

export const metadata = { title: 'Página não encontrada' };

export default function NotFound() {
  return (
    <main id="main" className="min-h-screen grid place-items-center p-6">
      <div className="login-form-wrap">
        <p className="eyebrow">P.E.M · 404</p>
        <h1 className="text-3xl font-semibold">Página não encontrada</h1>
        <p className="muted my-5">Confira o endereço ou volte ao início para continuar seus estudos.</p>
        <Link href="/" className="primary-link">Voltar ao início</Link>
      </div>
    </main>
  );
}
