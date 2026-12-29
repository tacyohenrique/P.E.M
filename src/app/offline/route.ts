export const dynamic='force-static';
export function GET(){
 return new Response(`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>P.E.M offline</title><link rel="stylesheet" href="/offline.css"><main><h1>Estude sem internet</h1><p>Conteúdo público. Para entrar na conta, usar a IA ou sincronizar, conecte-se à internet.</p><a href="/">Voltar ao portal</a><nav><button>Matérias</button><button>Questões</button><button>Flashcards</button></nav><section id="study" aria-live="polite">Carregando…</section></main><script src="/offline.js" defer></script></html>`,{headers:{'Content-Type':'text/html; charset=utf-8'}});
}
