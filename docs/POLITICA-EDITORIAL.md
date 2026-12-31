# Política editorial do acervo — PEM-021, 022, 035 e 055

Revisão de OCR, revisão pedagógica e autorização de distribuição são decisões separadas. Entrar no mapa curricular não permite enviar o texto a uma IA, reproduzir imagens, hospedar arquivos ou publicar links individuais. Sem prova de cada uso, a fonte fica privada.

O manifesto content/editorial-manifest.json contém somente metadados seguros e decisões resumidas, sem documentos reais, trechos ou dados de alunos. Registros detalhados de titularidade, direitos de link/distribuição/IA, revisão, hashes e originais devem ficar no acervo privado. Não usar permissão genérica de pasta como licença dos arquivos.

Dos nove recursos, o guia próprio mantém seu link externo anteriormente confirmado (P15 e PR #40). Em 30/12/2026, o responsável autorizou os links individuais dos oito materiais didáticos de monitoria: três de SAEPE e cinco do Acervo da turma. Os oito PDFs identificados foram verificados por acesso anônimo HTTP 200, com SHA-256 conferido contra os exemplares aprovados; evidências completas ficam no inventário privado. Nos materiais com conversas ou dados de terceiros, apenas as versões limpas foram autorizadas, nunca seus originais. O texto de Revolução Russa é um recorte de contexto e causas, não um resumo completo. Nenhum dos nove foi autorizado para reprodução/download pelo P.E.M. ou uso pela IA, e o aceite pedagógico formal permanece separado. Os 25 registros da Biblioteca continuam disponíveis por links individuais, sujeitos à respectiva autorização. Os links das pastas gerais da Ordem da Fênix e do Acervo da turma foram retirados da interface e da árvore atual para evitar exposição dos originais não autorizados. Permanecem apenas os links externos das três pastas específicas SAEPE, CAED e ENEM; isso não comprova acesso anônimo nem licença de cada arquivo. A retirada desses links não altera permissões do Drive, histórico Git ou versões já publicadas. A interface distingue acesso externo de disponibilização individual.

O JSON do Acervo contém só os três cronogramas originais. Os 29 trechos legados foram removidos da árvore atual após preservação de cópia idêntica em área privada fora do repo. O histórico Git e versões já publicadas não são higienizados retroativamente por esta mudança. Nenhum original privado foi alterado. As duas fotos de monitores sem prova individual de autorização foram retiradas da árvore pública candidata após cópia privada byte a byte; a interface usa iniciais. O histórico Git e deploys anteriores podem continuar contendo as imagens e exigem avaliação separada. Não republicar nem apagar originais.

check:content verifica os metadados, autorizações, ausência de textos legados e links individuais sem prova, e assets locais ausentes. O tutor server-only usa aulas autorais; o filtro rejeita fonte pendente, revisão ou autorização ausente e uso meramente link-only.

## Mapa privado

Na auditoria local anterior: 183 PDFs de estudo, 165 grupos, 146 vínculos diretos, 29 referências do mapa de progresso e oito complementos do próprio PDF, sem tópico faltante. A sequência e pré-requisitos são propostas, não aprovação de professor nem licença. Estes números não são nova conferência das fontes na nuvem.

npm run check:curriculum executa fixtures sintéticas no CI. Para validar a versão privada sem copiar conteúdo para Git:

    npm run check:curriculum -- --map CAMINHO_DO_MAPA_PRIVADO

O modo privado confere estrutura, identidade declarada, tópicos, ordem, vínculos e contagens, imprimindo apenas agregados. Não substitui revisão pedagógica nem autoriza publicação.

## Integração e privacidade

O PR #7 foi integrado por merge commit 49a1a02a61a642625dc7c36a1426a3dd7a84d6fa em 28/12/2026 (GitHub confirma merged=true). Integração não comprova autorização das fotos dos monitores ou jornada login/aulas/acervo/IA na prévia. Esses aceites são externos e permanecem separados; nenhuma produção foi modificada.

A página de privacidade distingue sessão, estudos locais, sincronização opcional/pessoal, prática offline, provedores condicionais e registros de geração/contadores. Quando não existe prazo automático de exclusão confirmado, não promete remoção em data específica. Correção/exclusão requer pedido à equipe responsável pelo P.E.M. e confirmação do atendimento; cadastro escolar segue com a escola. A leitura externa exigida em PEM-055 continua pendente.
