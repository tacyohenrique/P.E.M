# Ingestão de OCR revisado (PEM-023 / P17)

## Decisão técnica

O acervo extraído, os PDFs, as transcrições, as imagens, os manifests e o
registro de revisão continuam privados e fora do Git. Não há nova dependência,
serviço, migração de banco, chamada de IA ou alteração no site. O importador
reutiliza os estados e a estratégia de fragmentação da extração existente.
A consulta ao tutor **não** usa estes arquivos automaticamente.

Cada linha de lista fixa corresponde a uma única identidade (fonte, SHA-256
completo do PDF, página física, identificador PNG). A decisão visual deve ser
fixada num manifesto privado com SHA-256 e bytes do TXT e SHA-256 da imagem.
Somente o corpo da transcrição substitui o texto extraído; o cabeçalho de
identificação é descartado e a seção de notas fica no registro de revisão.
As páginas e fragmentos da seleção nunca ganham autorização de publicação.
Dados, links, textos e decisões de páginas não selecionadas são preservados.

Estados: `ocr-verified` sinaliza a revisão visual, não um aceite pedagógico;
`ocr-needs-correction` mantém a página na fila e requer uma nota adicional.
A aprovação editorial é separada, obrigatória antes de uso externo, publicação,
indexação remota ou uso pelo tutor.

## Execução

Requer Python 3.12 ou superior. Em pasta privada, crie um manifesto JSON na
forma `{"version":1,"pages":[...]}`; cada item tem os campos:
`image`, `source`, `sourceSha256`, `page`, `imageSha256`, `sha256` (TXT),
`bytes`, `status` e, quando pendente, `followUpNote`. O manifesto deve ser
construído após revisão das fontes; não derive aprovação visual do hash por si
só. As listas TSV usam as colunas lote, imagem, documento, pagina, sha256.

Simule primeiro, substituindo os caminhos pelos destinos privados reais:

```sh
python3 scripts/import_reviewed_ocr.py --acervo /caminho/privado/acervo \
  --sources /caminho/privado/fontes \
  --reviewed-manifest /caminho/privado/decisoes.json \
  --list /caminho/privado/grupo-a.tsv --list /caminho/privado/grupo-b.tsv
```

A saída contém somente contagens e, na aplicação, o nome do backup. Inspecione
em cópia privada antes de acrescentar `--apply`. Execute em janela exclusiva:
nenhum extrator, confirmador, editor manual ou outro processo pode escrever
naquele acervo durante a aplicação. A trava do importador não é respeitada
pelos scripts antigos. A segunda execução com os mesmos insumos deve informar
zero arquivos alterados.

Por segurança, o programa valida as identidades e hashes, verifica o estado
da fila/índice/registro, recusa substituir fragmentos autorizados e faz backup
dos arquivos afetados antes de gravar. Se uma escrita falhar, tenta restaurar
os arquivos e verifica seus hashes. Se a restauração falhar, a trava fica
ativa para evitar nova tentativa inadvertida. Em encerramento abrupto, um
backup privado pode ter `journal.json` em estado `prepared`.

## Recuperação operacional

Não remova a trava de uma execução possivelmente ativa. Em janela exclusiva,
identifique o backup da execução interrompida; confira cada caminho relativo
e SHA-256 do diário antes de restaurar. Nunca restaure sobre trabalho posterior
sem autorização. Para recuperar a execução interrompida, use as cópias
privadas correspondentes (documentos, índice, fila e registro), com substituição
atômica no diretório de destino. Verifique todos os hashes do diário após a
restauração; só então remova a trava e volte a executar o dry-run. Não envie
o backup nem seu conteúdo ao Git. O teste sintético exercita falha parcial,
restauração integral e retenção da trava quando a restauração falha.

## Verificações

```sh
python3 -m unittest discover -s tests -p 'test_*.py'
```

A suíte inclui exemplos sintéticos de identidade, PNG alterado, PDF trocado,
duplicata, SHA divergente, fila e ledger inconsistentes, página previamente
autorizada, notas, symlink de temporário, reaplicação sem alterações, backup e
restauração. Nenhuma entrada de revisão real ou fonte privada está nos testes.

### Índice de conteúdo revisado

Para `scripts/index-reviewed.ts`, mantenha o manifesto, os originais e o checkpoint em diretórios privados, controlados pela pessoa que executa a revisão. Durante a leitura e a gravação, não permita que outros processos ou usuários alterem ou renomeiem esses diretórios. A validação do caminho real e as gravações atômicas do cache não substituem essa condição. O modo de validação não indexa conteúdo remoto; qualquer indexação real exige uma decisão separada.
