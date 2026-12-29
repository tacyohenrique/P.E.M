// Endereços e chaves de mentira usados só pelos testes de tela.
export const PORTAS={site:4181,servicos:4192,banco:4191};
export const SERVICOS=`http://localhost:${PORTAS.servicos}`;
export const SENHA_ALUNO='Senha-de-Teste-1',SENHA_ADMIN='Admin-de-Teste-1';
export const CHAVES={
 SUPABASE_URL:SERVICOS,SUPABASE_ANON_KEY:'publica-de-teste',SUPABASE_SERVICE_ROLE_KEY:'servico-de-teste',
 IDENTITY_HMAC_KEY:'chave-de-teste-com-mais-de-trinta-e-dois-caracteres',
 PEM_SESSION_SECRET:'sessao-de-teste-com-mais-de-trinta-e-dois-caracteres',
 ETE_DATABASE_URL:`postgresql://postgres:x@127.0.0.1:${PORTAS.banco}/postgres`,
 AI_TUTOR_ENABLED:'true',GROQ_API_KEY:'groq-de-teste',GROQ_URL:`${SERVICOS}/groq`,GROQ_WAIT_MS:'4000',LEGACY_AUTH_ENABLED:'false',
};
