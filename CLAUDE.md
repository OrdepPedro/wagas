# wagas — contexto do projeto

Agregador de vagas de emprego. O usuário informa cargo e cidade, e recebe um feed de oportunidades dos últimos 7 dias.

**Diferencial (redefinido pelo Pedro em 19/10/2026):** achar a vaga E ter uma IA que lê a descrição e adapta o currículo do candidato àquela vaga.

⚠️ **Adaptar currículo com IA, sozinho, é commodity** — Teal, Jobscan, Kickresume, LinkedIn Premium, e qualquer um cola vaga + CV no ChatGPT de graça. O defensável é o **encaixe**: vaga certa e CV adaptado no mesmo lugar, sem copiar e colar. Se o feed não for bom, o resto é um wrapper de LLM.

⚠️ **Corrigido em 26/11 (achado 47): o encaixe, sozinho, também não é exclusivo.** O ATS Resume Optimizer (código aberto, gratuito) busca vaga em 9 fontes, inclusive Gupy, InfoJobs e LinkedIn, e adapta o CV no mesmo app. O que ele não alcança é a forma de entrega e o público: é app de desktop com chave de API própria, ou seja, para dev. O que sobra para o wagas é **site sem instalação nem chave, multiusuário, com acervo não-tech e e-mail semanal**. O recorte do Passo 5 (fora da bolha tech) é também o recorte competitivo.

**Duas consequências que mudam o projeto:**
1. **A descrição completa da vaga virou requisito de fonte.** Sem o corpo da vaga não há o que adaptar. Fonte que só entrega título e snippet (SERP do LinkedIn) passa a ser fonte de segunda classe.
2. **Currículo é dado pessoal.** LGPD, consentimento e retenção entram no desenho desde o primeiro usuário, não depois.

**Saíram do diferencial:** o post de recrutador do LinkedIn (rebaixado em 28/08, achado 27) e o Telegram (medido em 29/08, achado 35, **descartado pelo Pedro em 19/10**; código removido, medição preservada no commit "Mede o Telegram como fonte").

**Produto multiusuário.** Não é ferramenta pessoal do Pedro. Qualquer validação feita só com o perfil dele (Product Manager, Belo Horizonte) é amostra enviesada e estreita — teste com segmentos variados.

---

## Premissa do produto (definida em 23/08/2026)

- **Janela fixa de 7 dias.** Não existe seletor de período. Se a vaga tem mais de 7 dias, não entra.
- **O usuário informa cargo + cidade.** Nada mais.
- **O feed junta três coisas:** vagas presenciais na cidade dele, híbridas na cidade dele, e remotas de todo o Brasil.
- ~~**No free tier não há seleção de modelo de trabalho**~~ — **revogado em 26/08 pelo Pedro.** Existe um toggle "Só vagas remotas". Ele NÃO é um filtro a mais sobre o feed: ligado, a cidade deixa de valer e o feed vira remoto de todo o Brasil. Somá-lo ao feed normal devolveria só a vaga remota que por acaso registrou a cidade da pessoa, que é quase nenhuma.
- **O usuário busca qualquer cargo e recebe resultado** — decidido em 26/08, com consulta nova a cada troca de cargo ou cidade, e teto diário no tier gratuito. Ver a exceção registrada à regra crítica, abaixo.
- **Fontes por vaga:** LinkedIn Jobs, posts do LinkedIn e Gupy.
- **Tiers pagos** vão diferenciar precisão e quantidade. O desenho ainda não existe.

Consequência direta na coleta: cada par cargo×cidade vira **duas consultas por bloco** — uma com a cidade, outra com os termos de remoto.

---

## Restrições inegociáveis

1. **Custo inicial zero para validar.** A validação tem que caber em tier gratuito. Custo de produção existe e é esperado (o produto terá tiers pagos), mas qualquer proposta que exija pagamento **antes** de haver dado de retenção deve ser marcada como fora de escopo, com a alternativa gratuita ao lado.

2. **Nada de scraping do LinkedIn autenticado.** Extensão que lê o DOM logado, automação de sessão ou uso de endpoints internos estão descartados: violam o Termo de Uso e arriscam banir a conta do próprio usuário. Se o Pedro pedir algo assim, recuse e lembre o motivo.

3. **Fontes válidas:** APIs de SERP que devolvam URL real e honrem operadores, alertas de e-mail/RSS que o próprio usuário configura, APIs abertas de agregadores (Remotive, RemoteOK, Arbeitnow, Himalayas, Jooble, Adzuna), ATSs públicos (Gupy; Greenhouse, Lever e Ashby por empresa) e — **ampliado pelo Pedro em 20/10/2026** — **portais de vaga brasileiros públicos lidos pela página**.

   Condições do scraping de portal, todas obrigatórias: página pública sem login nem cookie; `robots.txt` permitindo o caminho; dado lido do JSON-LD `JobPosting` que o próprio site publica, não do resto do HTML (achado 1); no máximo uma requisição por segundo; **só na coleta, nunca no request do usuário**. A restrição 2 não muda: LinkedIn autenticado continua proibido. Primeiro portal adotado: **InfoJobs** (achado 37). Hays (robots proíbe) e Catho (anti-bot) ficam fora por essas condições, não por escolha.

   **Exceção decidida pelo Pedro em 22/10 (achado 39):** quando a página não publica `JobPosting`, vale ler o HTML **do bloco da própria vaga**, delimitado por um marcador fixo antes da lateral de outras vagas (no InfoJobs, `id="divSimilarVacancies"`). Sem o marcador, a página é recusada. A data lida assim só tem precisão de dia e é gravada com origem `pagina_html`, nunca `metatag`.

   **Exceção decidida pelo Pedro em 27/10 (achado 41): a página pública da vaga do LinkedIn (`/jobs/view/<id>`) pode ser lida mesmo com o `robots.txt` proibindo** (`User-agent: * / Disallow: /`). Decisão tomada contra a minha recomendação, sabendo do precedente da hiQ (achado 32). Todas as outras condições continuam valendo: GET anônimo, sem cookie e sem conta (restrição 2 intacta); só na coleta; intervalo de 20 s; só o bloco da própria vaga (`posted-time-ago__text`), nunca a lateral (`aside-job-card`). A exceção é só do LinkedIn: o Hays continua fora.

   **Segunda exceção, decidida pelo Pedro em 27/11 (achado 48): a página pública de BUSCA do LinkedIn (`/jobs/search?keywords=…&location=…`)**, também proibida no `robots.txt`. Mesmas condições, mais três: user-agent honesto, com o endereço do site; intervalo de **45 s**, porque a busca raciona mais que `/jobs/view`; e **nunca a API `/jobs-guest/jobs/api/...`** que a página chama para rolar a lista. Essa API é endpoint interno, e é o que a restrição 2 veta: é o caminho do ATS Resume Optimizer (achado 47), e continua fora.

---

## A PSE morreu — 22/08/2026

A **Google Programmable Search / Custom Search JSON API** foi fechada a novos clientes em 2025 e será **desligada em 01/01/2027**, inclusive para quem já usa.

Sintoma: `403 PERMISSION_DENIED — "This project does not have the access to Custom Search JSON API"`, com `reason: forbidden`, em projeto novo com a API ativada e a chave corretamente restrita. Não é erro de configuração e não tem contorno.

Toda a arquitetura de coleta foi refeita por causa disso.

### Alternativas avaliadas

| Opção | Veredito |
|---|---|
| **Serper.dev** | ✅ **escolhida.** SERP real do Google, honra `site:`/aspas/`tbs`, devolve URL real. 2.500 créditos grátis (uma vez, 6 meses), depois ~$1/1.000 |
| **Google Alerts (RSS)** | ✅ complemento gratuito, com limites sérios — ver abaixo |
| **DataForSEO** | 💰 mais barato em escala ($0,60/1.000), depósito mínimo $50. Fora de escopo até haver dado de retenção |
| **Vertex AI Search** | 💰 substituto oficial do Google, com restrição por domínio. Pago, sem tier gratuito real |
| **Grounding do Gemini** | ❌ **não serve.** 5.000/mês grátis é isca: devolve redirect opaco `vertexaisearch.cloud.google.com/...`, sem URL real. Quebra canonicalização, dedup e `fonte_id`. O `title` só traz o domínio, então nem dá para separar `/jobs/view` de `/posts` |
| **Brave Search API** | ❌ matou o free tier em fev/2026 |

### Google Alerts: o que serve e o que não serve

Serve como fonte gratuita e ilimitada para um conjunto **fixo e curado** de buscas. Honra `site:`, aspas e negativos — verificado.

Não serve como fonte única, por dois motivos estruturais:

1. **Só entrega fluxo, nunca acervo.** Um alerta criado hoje não devolve nada do que já existe. Usuário novo em cargo novo veria feed vazio.
2. **Não tem API de criação.** Criar alerta é clique a clique na interface — verificado na prática. Para produto onde o usuário digita cargo e cidade arbitrários, isso não escala.

Cinco alertas ativos na conta `pedroafontoura3@gmail.com`, com os dorks validados, entrega em RSS. IDs dos feeds em `src/config/alertas.ts`.

---

## Arquitetura decidida

| Camada | Escolha |
|---|---|
| Coleta | GitHub Actions chamando a **Serper.dev** — hoje sob demanda, cron previsto para quando houver front-end |
| Complemento | Feeds RSS do Google Alerts para segmentos fixos |
| Classificação | pré-filtro regex barato → Gemini Flash-Lite, Groq como fallback, saída JSON estrito |
| Banco | Supabase (Postgres, Auth, pgvector para dedup semântica) |
| Backend | Cloudflare Workers |
| Frontend | Next.js na Vercel |
| Ingestão de e-mail | Cloudflare Email Routing + Worker |

**Regra crítica:** busca **nunca** é disparada por request de usuário. A coleta popula o cache; o usuário lê o cache. Filtros de cargo, modelo, local e período são aplicados **no Postgres sobre o cache** — traduzir filtro de usuário em consulta à API multiplicaria o custo pela combinatória.

Isso vale independentemente de a coleta rodar em cron ou sob demanda: o que a regra proíbe é o caminho request-do-usuário → **API paga**.

**Exceção registrada em 26/08, e ela é menor do que parece.** O Pedro decidiu que o usuário busca qualquer cargo e recebe resultado. Isso NÃO quebrou a regra, porque a fonte que atende o request é gratuita: a API pública do portal da Gupy (achado 24). O caminho continua sendo `coleta popula o cache → usuário lê o cache`; o que mudou foi quem puxa o gatilho e quanto custa — nada.

O que continua **proibido** é a Serper no request. Ela mora em `scripts/coletar-demanda.ts`, fora do caminho do usuário, ordenada por pessoas distintas que pediram e não acharam, com teto por execução e último passo manual. A aritmética que sustenta isso: restam 2.133 créditos, não renovam, ~18 por par cargo×cidade — **~118 pares na vida inteira do produto**. Uma pessoa trocando de cargo dez vezes numa tarde consumiria 8% disso.

A economia da regra vale igual para a fonte gratuita, só que a moeda é outra: `coletas_sob_demanda` impede dez usuários pedindo o mesmo par de virarem dez varreduras num serviço de terceiro que não nos deve nada.

**Consequência econômica que importa:** o custo escala com **pares cargo×cidade distintos**, não com número de usuários. Dez usuários pedindo "Product Manager em São Paulo" custam uma varredura, não dez.

---

## Estado atual

### Passo 1 — validado (com correções)

Detalhes originais em `passo1-google-dorks.md`. O que continua valendo: os dorks funcionam, com precisão medida de ~90–100%.

**Correção importante:** o Passo 1 concluiu que filtro de data era redundante no LinkedIn porque "o índice já é fresco". Isso está **errado** para o produto atual. Medição de 22/08: sem filtro de data, um terço do que o índice devolve tem mais de 90 dias — a busca por relevância enterra a vaga nova. Com `tbs=qdr:w`, o volume de vagas recentes **decuplica**.

O filtro de 7 dias não é só uma restrição de produto: é ganho de recall.

### Passo 2 — coletor funcionando

Node 24 + TypeScript, zero dependência de runtime (type stripping nativo, PostgREST em fetch puro). 114 testes, typecheck limpo.

**Supabase provisionado em 24/08/2026:** projeto `wagas`, ref `dvaflqmvnrelpuzhhmrr`, região `sa-east-1`, org `OrdepPedro's Org`. As três migrations foram aplicadas e verificadas — `raw_results`, `jobs`, `collection_runs`, `api_saldo`, as funções `reservar_saldo`/`devolver_saldo` e as colunas de classificação da `0003` existem. `jobs` deixou de estar vazia em 24/08: 20 linhas gravadas pela primeira rodada do classificador.

Autenticação pela **secret key nova** (`sb_secret_…`), não pela legacy `service_role`. As duas funcionam nos headers do PostgREST; a nova é o caminho que o Supabase está adotando.

Teste ponta a ponta: 20 vagas coletadas e gravadas; segunda rodada devolveu `jaNoBanco: 20, gravados: 0`, provando a dedup contra o banco.

### Passo 3 — classificador medido ponta a ponta (24/08/2026)

Pipeline de dois estágios em `src/classificar/`: pré-filtro determinístico (custo zero) → Gemini Flash-Lite com Groq de reserva, saída JSON estrito em lote. Migration `0003` grava o motivo da decisão em `raw_results`, para o harness poder medir cada regra sobre dado de produção. 181 testes, typecheck limpo.

**Família de cargo virou regra genérica**, como o CLAUDE.md exigia: `familia.ts` decompõe qualquer título em senioridade + função + domínio, e duas vagas são da mesma família quando compartilham o domínio e a *classe* da função. Product Owner ≈ Product Manager, Assistente ≈ Auxiliar, Cientista de Dados ≈ Analista de Dados — sem nenhuma linha citando esses cargos. Product Designer não bate com Product Manager (mesmo domínio, outra classe).

**Harness com 120 casos rotulados** de SERP real (`harness/golden.jsonl`): 6 cargos, 3 fontes. 77 relevantes, 20 irrelevantes, 23 indeterminados. `indeterminado` fica fora da métrica de propósito — rotular no chute inventaria o número.

Pré-filtro isolado, sobre os 97 rotuláveis: **recall 100%, precisão 88%**. Por fonte: Gupy 100/100, LinkedIn Jobs 93/100, posts 69/100. Um teste trava o recall em 100% — regra nova que corte vaga boa quebra a suíte.

**Pipeline completo, com `gemini-3.5-flash-lite`: precisão 100%, recall 95%, F1 97%** (97 casos). O LLM derrubou os 11 falsos positivos que o pré-filtro deixara passar, inclusive as classes nomeadas no Passo 1. 14 chamadas para 111 candidatos; tier gratuito, custo zero. Relatório em `harness-2026-08-24.json`.

**O modelo padrão que eu tinha escolhido estava morto.** `gemini-2.5-flash-lite` devolve `404 — no longer available to new users`, apontando para `gemini-3.5-flash-lite`. Um teste de fumaça com 16 casos custou 2 chamadas e pegou isso antes da rodada inteira — id de modelo velho é falha silenciosa até a primeira chamada real. O padrão do Groq (`llama-3.3-70b-versatile`) nunca foi exercitado e pode estar no mesmo estado.

**O canal de confiança funciona.** Dos 17 reprovados por `confianca_baixa`, 14 são exatamente os casos que eu não consegui rotular à mão — o modelo chegou sozinho ao mesmo conjunto de "não dá para saber". Foi preciso instruir explicitamente que **ausência de evidência não é evidência de ausência**: na primeira rodada ele marcava `ehVaga: false` para post sem texto, o que descarta vaga em silêncio. Agora isso cai como `confianca_baixa`, que é visível e separável no relatório.

**Primeira rodada em produção (24/08, pelo Actions).** Migration 0003 aplicada; 30 pendentes de `raw_results` classificados; `jobs` saiu de 0 para 20 linhas, com empresa/cargo/senioridade/modelo extraídos. Zero erro, 17s. 21 aprovadas, 1 colapsada pela dedup, 3 cortadas pelo pré-filtro, 6 pelo LLM.

As classes de falso positivo nomeadas no Passo 1 morreram em dado real, não só no golden set: "Líder de Produtos Financeiros", "Líder de Produtos e Serviços Financeiros" e "products executive manager - shopping & loop mkp" foram todas rejeitadas pelo LLM com motivo correto. A adjacência também funcionou: 4 Product Owners entraram numa busca por Product Manager.

**Mas as 30 linhas eram todas Product Manager** — o cargo com 100% de recall também no harness. Nada nessa rodada diz o que acontece com Enfermeiro ou Auxiliar Administrativo em produção. Para saber: rodar o coletor nos outros alvos (~84 créditos) e classificar de novo; aí `classificacao_motivo` acumula distribuição por cargo, que é a conta que nem o golden set nem essas 30 linhas dão.

**Segunda rodada, 248 itens em 5 cargos novos (24/08).** `jobs` foi para 197 linhas. É a primeira medição com segmento variado — e ela CORRIGE a leitura da primeira:

| cargo | total | aprovados | % | corte pré | corte LLM |
|---|---|---|---|---|---|
| Auxiliar Administrativo | 71 | 49 | 69% | 20 | 2 |
| Analista de Marketing | 54 | 38 | 70% | 14 | 2 |
| Product Designer | 45 | 31 | 69% | 11 | 3 |
| Analista de Dados | 43 | 31 | 72% | 11 | 1 |
| Desenvolvedor Front-end | 35 | 31 | 89% | 4 | 0 |
| Product Manager | 30 | 21 | 70% | 3 | 6 |

| fonte | total | aprovados | % |
|---|---|---|---|
| linkedin_job | 202 | 149 | 74% |
| linkedin_post | 19 | 18 | 95% |
| ats_gupy | 57 | 34 | 60% |

**Product Manager concentra o corte do LLM** — 6 de 30, contra 0 a 3 em todos os outros. É o cargo de termo mais ambíguo em português ("produtos financeiros", "produtos e serviços"), e é ele que exige julgamento caro. Nos demais o pré-filtro resolve quase sozinho. **Front-end é o mais limpo**, 89%: título de vaga tech é literal.

**CORREÇÃO — o pré-filtro corta 24%, não 10%.** Ficou escrito aqui, com base nos 30 primeiros itens, que "a economia de cota que justifica o estágio não está acontecendo". Estava errado, e o erro foi tirar conclusão de amostra enviesada: aqueles 30 eram 100% Product Manager e quase todos de `linkedin_job`, a combinação onde o pré-filtro tem menos o que fazer. Com 6 cargos e Gupy no meio, ele corta 60 de 248 — `cargo_fora_do_titulo` 43 e `pagina_de_listagem` 17. A justificativa no cabeçalho de `prefiltro.ts` está de pé.

**O que este passo NÃO provou:**

1. **Uma rodada não é medição.** Duas execuções do mesmo golden set deram 4 falsos negativos cada, mas **não os mesmos quatro**, com `temperature: 0`. Rodar três vezes antes de tratar 95% como número.
2. **Precisão de 100% saiu de 20 negativos.** Intervalo de confiança largo. Compatível com precisão verdadeira bem abaixo disso.
3. **O golden set não tem snippet** — explica 3 dos 4 falsos negativos e 14 dos 17 `confianca_baixa`. O recall de `linkedin_post` (89%) é **piso**, não estimativa: em produção o snippet existe.
4. **O pré-filtro corta pouco: 9 de 120 (7,5%).** A economia de cota que justifica o estágio não está demonstrada, e o golden set não é amostra aleatória — medir sobre `raw_results` via `classificacao_motivo`.
5. **Localização não é medida.** Remoto dos EUA vs. remoto do Brasil segue sem número, e o produto promete remoto do Brasil.
6. **O Groq nunca rodou.**

### Passo 4 — base do feed pronta, tela pendente (25/08/2026)

O Passo 4 começou pelo dado, não pela tela, porque o feed é uma consulta com quatro predicados — cargo, cidade, modelo e janela de 7 dias — e **nenhum dos quatro existia como coluna consultável**. Medido sobre as 197 linhas de `jobs`:

| predicado | estado ao entrar no Passo 4 |
|---|---|
| cargo | `cargo_normalizado` com 15+ valores distintos para 6 cargos. Igualdade devolve quase nada, e `ilike` não sabe que Product Owner é da família de Product Manager |
| cidade | `localizacao` é texto livre do LLM: 25 grafias de São Paulo, 42 nulls, "Green Bay, Wisconsin" no meio |
| modelo | null em 114 de 197 (58%) |
| janela | `data_publicacao` null em 197 de 197 |

**Migration `0004_feed.sql`** dá as colunas que faltavam: `familia_tokens` e `familia_classes` (arrays com índice GIN), `cidade_slug`, `uf`, `pais_br`, `local_avaliado`, `data_publicacao_origem` e a coluna gerada `data_referencia`.

**O filtro de família virou SQL sem virar uma segunda regra.** `familia_tokens @> ARRAY[...]` é a condição 1 de `cargoBateNoTitulo` (todo domínio do cargo buscado está no título); `familia_classes && ARRAY[...]` é a condição 2 (ao menos uma função da mesma classe). Um teste roda 12 pares cargo×título pelos dois caminhos e exige o mesmo veredito — porque duas implementações que divergem produzem feed vazio sem causa aparente, que é o pior modo de falha deste produto.

**`pais_br` tem três estados de propósito.** `true` Brasil confirmado, `false` fora confirmado, `null` não deu para saber. Colapsar `null` em `false` esconderia vaga brasileira que o anúncio não qualificou; colapsar em `true` deixaria a vaga remota da França no feed. A composição do feed é `cidade_slug = <a dele>` OU (`modelo = remoto` E `pais_br IS NOT FALSE`).

**A janela de 7 dias está declarada, não cumprida.** `data_referencia = coalesce(data_publicacao, data_coleta)` é coluna gerada para o predicado ser indexável, e o comentário no schema diz o que ela é: com `data_publicacao` null na maioria, `data_referencia >= now() - 7 dias` entrega uma janela real de **até 14 dias**, porque um item coletado ontem já tinha até 7. O achado 19 fechou a saída fácil — a data relativa do LinkedIn não serve. Só a data de publicação de verdade resolve.

**Reclassificação completa em 25/08.** As 278 linhas voltaram para a fila e passaram pelo pipeline com o portão de local ligado: 63 cortadas no pré-filtro (número idêntico ao da rodada anterior — o controle determinístico), 20 no LLM, **195 aprovadas, 192 gravadas**. `jobs` está com `local_avaliado = true` em 100% das linhas e zero vaga estrangeira. Detalhe dos vereditos de local no achado 22, e da variação entre rodadas no achado 23.

Estado do acervo depois disso: 105 linhas em `sao-paulo`, `pais_br` confirmado em 146 e desconhecido em 46, **`modelo` ainda null em 102 de 192 (53%)**, `data_publicacao` null em 192 de 192, empresa não identificada em 54 (28%).

O feed responde hoje, com janela de 7 dias, em São Paulo: Auxiliar Administrativo 39, Analista de Marketing 34, Analista de Dados 32, Front-end 28, Product Designer 26, Product Manager 14. "Enfermeiro" devolve vazio — cargo não coletado, que é o estado vazio previsto.

**A precisão do feed é a do pré-filtro, não a do pipeline.** No Passo 3 o LLM julgava cada vaga contra o cargo que a coletou; no feed a pergunta de família é refeita contra o cargo que o USUÁRIO digitou, e ali não há LLM. Medido: 3 vazamentos em 192 linhas servidas (2%), todos na família `product` — e concentrados, porque no feed de Product Manager duas das 14 linhas são de design (`Technical Lead Product Designer`, `Product Design`). Testei o eixo alternativo, filtrar pelo `cargo_busca` que o LLM validou: 2 falsos positivos e 3 falsos negativos, contra 3 e 2. **Empatam** — a troca moveria 5 linhas em 192 e não resolve o problema estrutural, então o eixo ficou como está.

**A tela existe desde 25/08.** Next.js 16 (App Router) + Supabase Auth por link mágico, em `web/`. Três estados numa página só: sem sessão → e-mail; com sessão e sem perfil → cargo + cidade; com perfil → feed.

**`web/` importa `../src` em vez de copiar.** `lib/feed.ts` chama o mesmo `consultaDeFeed` que `scripts/consultar-feed.ts` usa, e `lib/perfil.ts` usa o mesmo `slugCidade` que gravou `jobs.cidade_slug`. Copiar esses módulos para dentro do Next criaria uma segunda implementação da regra de família e da normalização de cidade — e o sintoma de as duas divergirem é feed vazio sem causa aparente, que é a falha mais cara deste produto. O `outputFileTracingRoot` no `next.config.ts` é o que faz o build enxergar a pasta de fora.

**A leitura passa pela RLS, não pela chave secreta.** O front usa a chave pública e a policy `jobs_leitura_autenticada` (migration 0005), que só entrega linha com `ativo = true`. A `sb_secret_…` do coletor ignora RLS e continua só no Actions e no `.env` local — pôr ela no front entregaria o acervo inteiro para qualquer visitante, inclusive as linhas que o portão de local desativou.

**O clique passa por `/ir/[id]`, não por `onClick`.** A métrica que decide o produto é clique em "ver vaga" por usuário por semana, e contador em JavaScript no cliente perde bloqueador, aba aberta no meio do botão e navegação antes do evento subir. Numa rota de servidor, o clique só deixa de ser contado se o servidor não responder — e aí o usuário também não chega na vaga. A URL de destino vem do BANCO, nunca da query string: aceitar destino por parâmetro transformaria isso num redirecionador aberto.

**O estado vazio é coleta de dado, não tela de desculpa.** `buscas` grava uma linha por carga de feed COM a contagem de resultados, então demanda descoberta é `where resultados = 0` e sai da mesma linha que mede quanto o feed entregou. Uma tabela separada só para o vazio discordaria desta na primeira semana. A view `demanda_descoberta` ordena os pares por **pessoas distintas** que pediram — que é exatamente como o custo escala (pares cargo × cidade, não usuários).

**A data é dita com a procedência.** Com `data_publicacao` null em 192 de 192, o cartão escreve "vista em 24/08", não "publicada há 2 dias". A segunda frase seria invenção: com `qdr:w`, item coletado ontem podia ter até sete dias.

~~**O que a tela ainda NÃO tem:** deploy na Vercel, e SMTP próprio.~~ **Feitos em 06/11** — ver "Domínio e e-mail" nas pendências.

---

## Medições feitas

### Reprodução do Passo 1 pela Serper (22/08, 10 créditos)

87 vagas únicas com os 5 dorks originais, 2 páginas cada — contra 46 medidas à mão. Precisão no dork `pm-bh-job`: ~94% (16 de 17), contando Product Owner como relevante.

### Generalização por cargo (23/08, 94 créditos)

6 cargos × 3 blocos × 2 recortes × 3 páginas, janela de 7 dias, São Paulo + remoto Brasil:

| cargo | jobs | posts | gupy | total |
|---|---|---|---|---|
| Product Manager | 55 ⚠️ | 49 | 9 | 113 |
| Desenvolvedor Front-end | 45 ⚠️ | 16 | 1 | 62 |
| Analista de Dados | 51 ⚠️ | 39 | 7 | 97 |
| Analista de Marketing | 52 ⚠️ | 30 | 18 | 100 |
| Auxiliar Administrativo | 54 ⚠️ | 32 | 25 | 111 |
| Enfermeiro | 47 | 8 | 36 | 91 |

⚠️ saturou o teto do teste (60) — o número real é maior.

**Os dorks generalizam.** Nenhum cargo veio vazio, incluindo não-tech.

**Custo medido:** ~16 créditos por par cargo×cidade, varredura completa dos 3 blocos.

---

## Achados técnicos que mudam a implementação

**1. Snippet da PSE/SERP é contaminado.** A página de uma vaga do LinkedIn traz a barra lateral de "vagas similares" — a frase exata casa no ruído da página, não no cargo. **Extrair da página, nunca do snippet.**

**2. Regex do pré-filtro exige cargo no título, não no corpo.** Confirmado com casos reais: "Global Product **Line** Manager — Screens" (mineração) e "Líder de projetos e pessoas" casaram `"Product Manager"` pela lateral.

**3. No bloco de posts, o pré-filtro por título já está feito pelo `intitle:` do dork.** O campo `title` que a API devolve **não é** o `<title>` da página — o Google reescreve para "Fulano posted this". 8 de 9 títulos genéricos vieram justamente do dork com `intitle:`, ou seja, o cargo **está** no título real. Aplicar regex sobre o `title` da API descartaria vaga boa (falso negativo).

**4. Classe de falso positivo a rotular no harness:** "Líder de Produtos Financeiros", "Especialista de Produto" em varejo, "Especialista II SAP EWM", "Flutter flow Lead PL". Não são PM de tecnologia.

**5. ID de vaga do LinkedIn é proxy de idade,** mas **frágil**: a estimativa por ID errou o volume por uma ordem de grandeza, porque foi feita sobre amostra ordenada por relevância. Só usar com âncoras e sobre conjunto já filtrado por data.

**6. Gupy expõe `Publicada em: DD/MM/AAAA` no snippet — mas em 16% dos casos, e com dois-pontos.** ⚠️ **Corrigido em 25/08.** Ficou escrito aqui que era "o melhor sinal de data estruturado de todas as fontes". É o único sinal real, o que não é a mesma coisa: **9 dos 57 snippets de Gupy em produção têm a data**, os outros 48 não. E os 9 foram todos perdidos, porque a regex exigia `\s+` depois de "em" e a Gupy escreve `Publicada em: 21/08/2026`. Um caractere. Consequência medida: `data_publicacao` null em 197 de 197 linhas de `jobs`.

**7. Duplicação entre blocos confirmada com caso real.** A Omie aparece duas vezes na Gupy e uma como post do agregador "Quero Home", com **URLs diferentes** — a dedup por hash não pega. Dedup semântica é requisito de lançamento.

**Verificado em produção (24/08).** A primeira rodada do classificador colapsou dois posts distintos da mesma vaga da Omie ("Portal Vagas - Product Manager (Cash Management)" e "Vagas Home Office - Product Manager (Cash Management)") na chave `omie|product manager`. A decisão de schema do dia 1 se pagou.

**E falhou na linha seguinte, pelo mesmo motivo que a fez funcionar.** ⚠️ **Diagnóstico corrigido em 25/08.** Ficou escrito aqui que eram "dois posts da mesma vaga do Grupo Boticário". Abrindo as URLs: são `activity:7496187385316208640` (Soluções Corporativas) e `activity:7496202535502934017` (CEx Tech Franqueados) — **duas vagas diferentes**, e duas linhas em `jobs` é o certo. O defeito real é outro e é pior: o LLM truncou um dos cargos e produziu a chave `boticario|product manager`, larga o bastante para engolir em silêncio qualquer outra vaga de PM da empresa. Na reclassificação de 25/08 ele extraiu os dois por inteiro e as chaves saíram corretas — mesma entrada, resultado diferente.

    Vaga Home Office: Product Manager - Especialista I (CEx...  ->  boticario|product manager
    Vaga Home Office: Product Manager Especialista I ...         ->  boticario|product manager especialista i

**A chave de dedup só é tão estável quanto a extração de cargo do modelo.** É exatamente o modo de falha que ela existia para evitar — feed mostrando a mesma vaga duas vezes. Duas saídas possíveis, nenhuma escolhida ainda: normalizar o cargo com mais violência na chave (arrancar sufixo de senioridade/nível), ou aceitar que só a dedup semântica resolve. A segunda já estava marcada como requisito de lançamento.

**8. Entidades HTML vêm com dupla codificação.** Um `&` do texto chega como `&amp;amp;`; as tags de destaque chegam como `&lt;b&gt;`. Duas regras: decodificar `&lt;`/`&gt;` **antes** de remover tags, e passar em `&amp;` **duas vezes**. Já implementado em `normalize/texto.ts`.

**9. Gupy é inversamente correlacionada com tech.** Front-end 1, PM 9, Dados 7 — contra Enfermeiro 36 e Auxiliar Administrativo 25. Não descartar por cargo tech; a fonte serve a outros segmentos.

**10. Sobreposição cidade×remoto é real e varia por cargo.** Front-end teve 15 resultados repetidos entre os dois recortes; PM teve 5. Quanto mais remoto o cargo, mais se paga duas consultas para receber uma vaga.

**11. O mesmo lote classificado duas vezes dá resultado diferente.** Com `temperature: 0`, o dry-run das mesmas 30 linhas aprovou 22 e a rodada real aprovou 21. No harness, duas execuções deram 4 falsos negativos cada — não os mesmos quatro. **Uma rodada não é uma medição.** Antes de citar qualquer número de precisão, rodar três vezes e olhar a variação. E, em produção, isso significa que uma vaga entra ou não no feed por sorteio.

**12. A confiança do modelo não é calibrada.** Das 20 vagas gravadas, 14 vieram com exatamente `0.90`. O limiar de 0,6 quase não discrimina: na prática é binário. Serve para separar "consigo ver a vaga" de "estou chutando" (o balde `confianca_baixa` captura bem os casos sem texto), mas o número **não é probabilidade** e não deve virar ordenação de feed.

**13. Título de vaga do LinkedIn frequentemente não tem a empresa.** 6 das 20 vagas gravadas (30%) ficaram sem empresa identificada, e 5 delas são `linkedin_job` — a fonte onde o prompt diz que o título é confiável. Consequências: o feed mostraria `"não identificada"` como nome de empresa, e essas linhas caem na chave de dedup por id de fonte, então **nunca** deduplicam contra outra fonte. Extrair da página resolveria, ao custo de uma requisição por item.

**14. A tabela "Generalização por cargo" não mede o dork de produção, no bloco de posts.** A medição de 23/08 (`testar-cargos.ts`) usou `"<cargo>"`; a produção (`alvos.ts`) usa `intitle:"<cargo>"`. São dorks diferentes. Os números de post daquela tabela (PM 49, Dados 39, Marketing 30) descrevem o dork SEM `intitle:`. Em produção o bloco de posts entrega cerca de uma ordem de grandeza menos.

**15. O `intitle:` custa ~3x o volume do bloco de posts — medido, não estimado (24/08).** Mesmos 5 cargos, São Paulo, mesma semana, 2 páginas, 20 créditos em cada braço:

| dork | coletados | aprovados pelo classificador |
|---|---|---|
| com `intitle:` (produção) | 19 | 18 |
| sem `intitle:` | 137 | 47 |

Os braços são quase disjuntos: só 12 dos 137 já estavam no banco. **Ganho líquido de 35 vagas aprovadas que o dork de produção não enxerga.** O classificador reprovou 66% do volume extra, ou seja, está segurando o ruído que o `intitle:` segurava antes — que era a pergunta.

**Não decidido, e não dá para decidir com esse número:** aprovação do classificador não é precisão, e tomá-la como prova de acerto é circular. Faltam os 35 rotulados na mão. O bruto está em `posts-sem-intitle-2026-08-24.json` e `scripts/testar-posts-sem-intitle.ts --de=<arquivo>` reclassifica sem gastar crédito.

**Achado colateral, com uma correção minha junto:** eu afirmei que sem `intitle:` entraram vagas de Aracaju/SE e Brasília/DF. Ao rotular os casos um a um, **estava errado**. O de Aracaju é home office — `#aracaju` e `#sergipe` são a localização da EMPRESA, e remoto vale o Brasil inteiro, então a vaga serve. Um terceiro caso que eu tinha citado é uma pessoa com `#opentowork`, nem vaga é. De 137 posts, sobrou **um** caso provável (um quadro de vagas de Brasília) e um ambíguo (Rio). O vazamento existe e é bem menor do que eu disse.

O buraco de fundo continuava real — nada no pipeline olhava local — e foi fechado em 24/08 (achado 17).

**17. O portão de local existe desde 24/08, e o eixo é medido separado do de cargo.** A promessa do produto é presencial/híbrido NA CIDADE + remoto de TODO O BRASIL, e nada no pipeline checava isso. Agora o LLM responde uma terceira pergunta (`localBate`) e há o motivo `local_nao_serve`.

**O rótulo do harness ganhou um eixo, não uma condição a mais.** `rotuloLocal` (`sim` | `nao` | `indeterminado`) é campo separado de `rotulo`. Colapsar os dois jogaria quase todo o golden set em `indeterminado` — a maioria dos títulos não diz o local — e a métrica de cargo, que já tem histórico, deixaria de ser comparável. Hoje: 35 `sim`, 3 `nao`, 86 `indeterminado`.

Resultado no golden set (124 casos): **36 avaliáveis, 35 acertos, 0 fechou errado, 1 deixou passar.** Pegou o quadro de vagas de Brasília e **não** caiu na armadilha de Aracaju — a vaga home office anunciada por empresa de outra cidade foi aprovada, que é o certo.

**Duas armadilhas encontradas ao construir, ambas de medição e não de modelo:**

1. **Reprovação por local contava como falso negativo de cargo.** O recall aparente despencou de 95% para 84% na primeira rodada com o portão ligado, sugerindo que o classificador tinha piorado. Não tinha: era o portão funcionando, contado no eixo errado. `medir()` e `falhas()` agora ignoram `local_nao_serve`; quem mede isso é `medirLocal()`.
2. **A pergunta nova derrubou a confiança de tudo.** O modelo passou a devolver `0.50` com motivo "local não especificado no título" em vaga que ele mesmo dizia ser boa, e 7 vagas caíram por `confianca_baixa`. Foi preciso escrever no prompt que **`confianca` vale só para `ehVaga` e `cargoBate`**, e que silêncio sobre local é o caso normal. Depois disso o eixo de cargo voltou a 100% de precisão e 95% de recall — idêntico ao de antes do portão.

**O que NÃO está medido:** só há 3 casos rotulados como local ruim. "Não deixou passar nada" ainda não é evidência de que o portão pega vaga de outra cidade — é evidência de que quase não foi testado desse lado. O relatório imprime esse aviso sozinho enquanto forem menos de 5.

**16. A hipótese do `#vagas` foi testada e não se sustenta (24/08).** Observação do Pedro olhando posts na mão: todo post de vaga carrega `#vagas` e uma hashtag do cargo. Medido de dois jeitos independentes, os dois negativos.

*Pela SERP* (`scripts/testar-posts-hashtag.ts`, 14 créditos): o Google **honra** o `#` — a sonda `"#vagas"` contra `"vagas"` devolveu 10 resultados cada com 0% de sobreposição, então a estratégia é expressável. Mas como filtro rende ~2,5 itens por consulta com 38% de aprovação: mais estreito que o dork sem `intitle:` e muito menos preciso que o com. A variante só-hashtags (`#vagas` + `#frontend`) rendeu 17% — sem o cargo por extenso a consulta perde a âncora.

*Abrindo os 137 posts* (`scripts/medir-hashtag-nos-posts.ts`, zero crédito):

| grupo | posts | com `#vagas` | com alguma hashtag |
|---|---|---|---|
| todos | 137 | 28 (20%) | 85 (62%) |
| aprovados pelo LLM | 46 | 11 (24%) | 26 (57%) |
| reprovados pelo LLM | 91 | 17 (19%) | 59 (65%) |

**Três quartos dos posts de vaga não têm `#vagas`, e a hashtag não separa vaga de não-vaga** — 24% contra 19% é ruído. Ter hashtag qualquer é até levemente mais comum no que foi reprovado. Não existe tag dominante na cauda (`#homeoffice` 5, `#carreira` 5, `#oportunidade` 5, e lixo como `#sabdou`/`#sextou`), então um dork por hashtag precisaria de um `OR` longo e ainda perderia os 38% sem hashtag nenhuma.

Isso também explica o resultado da SERP: o dork de hashtag veio estreito porque a hashtag não está lá, não porque o Google não a indexa.

**Nota de método:** a página pública do post abre sem authwall em GET anônimo — os 137 baixaram. Isso NÃO é a exceção da restrição 2 do CLAUDE.md, que trata de scraping autenticado (DOM logado, sessão, endpoint interno) e continua valendo. É medição pontual, sem cookie e sem conta envolvida. Transformar isso em coleta de produção é decisão à parte, não tomada.


**18. O portão de local nunca rodou em produção — e dá para provar pelo relógio (25/08).** Zero linhas de `raw_results` com motivo `local_nao_serve`. As duas rodadas de produção foram em 24/08 às 14:33; o commit que criou o portão é de 24/08 às 17:23. As 197 linhas de `jobs` são todas anteriores a ele.

O resultado está no banco e apareceria na primeira tela do feed:

| empresa | cargo | modelo | localização |
|---|---|---|---|
| Schreiber Foods | Digital Product Manager | híbrido | Green Bay, Wisconsin |
| — | Senior Product Manager | remoto | France |
| BairesDev | ServiceNow Product Manager | remoto | Federal District, Venezuela |

O achado 17 continua válido como medição do portão sobre o golden set. O que ele não diz, e passou a parecer que dizia, é que o portão tenha julgado alguma vaga de produção. Não julgou nenhuma. `jobs.local_avaliado` existe desde a migration 0004 para essa diferença nunca mais ficar implícita.

**19. `tbs=qdr:w` não garante vaga de até 7 dias.** Dos 202 snippets de `linkedin_job`, 33 trazem um "Há X dias/semanas/meses" ancorado no próprio título da vaga (o título aparece ANTES da expressão, e não é a barra lateral). Distribuição desses 33: 8 com menos de 1 dia, 16 entre 1 e 7 dias, **8 entre 8 e 30 dias, 1 acima de 30**.

Ou seja: pelo menos 27% do que o filtro de data devolveu já tinha mais de uma semana. Duas explicações possíveis e não separáveis sem verdade de campo — a âncora pode estar errada, ou o `qdr:w` filtra a data do ÍNDICE e não a da publicação. As duas são ruins do mesmo jeito para a promessa central.

**Não vale como fonte de `data_publicacao`.** O sinal existe em 16% das linhas do LinkedIn e erra em pelo menos um quarto delas. Foi medido e descartado, não implementado.

**20. O modelo de trabalho não está no título. Em nenhum.** Regra determinística de leitura de "home office", "100% remoto", "híbrido" e "presencial", rodada sobre as 114 linhas em que o LLM não respondeu `modelo`: **recuperou 0**.

| fonte | sem modelo | o título daria | o snippet daria |
|---|---|---|---|
| linkedin_job | 89 | 0 | 17 |
| ats_gupy | 22 | 0 | 0 |
| linkedin_post | 3 | 0 | 0 |

Os 17 que o snippet resolveria são todos `linkedin_job`, onde o snippet é a barra lateral (achado 1) — ler dali gravaria o modelo de OUTRA vaga. Os títulos que carregam o termo são exatamente aqueles que o LLM já tinha rotulado, então não sobra nada.

A regra ficou no código (`modeloDoTexto`, seis linhas, e dispara em coleta com mais posts), mas **não conserta os 58% sem modelo**. Só a página conserta — a mesma conta de uma requisição por item que trava a extração de empresa e a solução dos posts.

**21. Vinte e cinco grafias de São Paulo colapsam em uma.** `normalizarLocal` sobre as 197 linhas: 132 ganham cidade identificada, e **103 delas viram `sao-paulo`** — vindas de `São Paulo, SP`, `São Paulo`, `São Paulo - SP`, `São Paulo/SP`, `São Paulo, Brasil`, `São Paulo e Região`, `Vila Mariana – São Paulo/SP` e mais. País confirmado Brasil em 139, desconhecido em 52, confirmado fora em 6.

A regra que desambigua cidade de estado homônimo não é gazetteer, é gramática de endereço: **quando a sigla da UF está escrita, ela já ocupa o papel de estado**, então `São Paulo` em `Vila Mariana – São Paulo/SP` só pode ser a cidade. Sem sigla, em `Osasco, São Paulo`, quem faz papel de estado é o nome por extenso e a cidade é Osasco. Mesma forma, papéis diferentes.


**22. O portão de local, medido dos DOIS lados em produção (25/08).** As 278 linhas foram reclassificadas com o portão ligado. Resultado: **9 reprovas por `local_nao_serve`**, contra zero antes (achado 18). Abrindo uma a uma:

| # | vaga | local real | veredito |
|---|---|---|---|
| 1 | BairesDev — ServiceNow PM | Federal District, Venezuela | ✅ certo |
| 2 | Schreiber Foods — Digital PM | Green Bay, Wisconsin (híbrido) | ✅ certo |
| 3 | Senior PM, Remote Build | Remote France | ✅ certo |
| 4 | Pennylane — Product Designer | Germany / Lisboa, Portugal | ✅ certo |
| 5 | JIXAAR AI — Sr Product Designer | Uganda | ✅ certo |
| 6 | Jobgether — Sr Product Designer | Canada | ✅ certo |
| 7 | Walsywa — Analista de Mkt Digital | Jundiaí, SP (busca: São Paulo) | ✅ certo |
| 8 | Supermix Concreto — Aux. Admin. | Piracicaba, SP (busca: São Paulo) | ✅ certo |
| 9 | Grupo LSL — Aux. Admin. Fiscal | **São Bernardo do Campo** (busca: São Paulo) | ❌ errado |

**8 de 9 corretas.** A nona é falso positivo: São Bernardo do Campo é região metropolitana de São Paulo, e o próprio prompt manda contar região metropolitana.

**E o erro não é do prompt: é de consistência dentro da MESMA rodada.** Havia três linhas de São Bernardo do Campo, todas da busca `Auxiliar Administrativo / São Paulo`. **Duas foram aprovadas e uma reprovada.** Não há dado que separe as três — é achado 11 aparecendo no eixo de local.

Isso tira a pendência "o portão está medido só de um lado" e põe outra no lugar, mais específica: **pertencer à região metropolitana é julgamento que o LLM faz de forma instável.** Existe saída determinística — `cidade_slug` já está gravado, e uma tabela de municípios por região metropolitana é conjunto fechado, como as 27 UFs. Não foi feita.

**23. Reclassificar o mesmo acervo move números que não deveriam se mover.** Mesmas 278 linhas, mesmo prompt, mesmo modelo, `temperature: 0`:

| | rodada de 24/08 | rodada de 25/08 |
|---|---|---|
| pré-filtro (determinístico) | 63 | **63** |
| `cargo_de_outra_familia` | 7 | 7 |
| `nao_e_vaga` | 7 | **2** |
| `confianca_baixa` | 0 | **2** |
| `local_nao_serve` | — | 9 |
| aprovadas | 201 | 195 |

O pré-filtro bateu exatamente, que é o controle: o que é determinístico não se move. Tudo que se moveu passou pelo modelo. `nao_e_vaga` caindo de 7 para 2 sem uma linha de código mudar é a medida honesta do ruído — **cinco vagas entram ou não no feed por sorteio**. Achado 11 continua sendo o achado mais caro deste projeto.


**24. A API pública do portal da Gupy responde qualquer cargo, de graça, e resolve três dos quatro buracos de dado (26/08).** Endpoint que o próprio portal chama, sem chave e sem autenticação: `employability-portal.gupy.io/api/v1/jobs?jobName=…&city=…&workplaceType=remote`.

Comparação sobre dado real, do mesmo dia:

| campo | pela SERP (192 linhas) | pela API (76 linhas) |
|---|---|---|
| `data_publicacao` real | **0%** | **100%** (timestamp com hora) |
| `modelo` de trabalho | 47% | **100%** |
| empresa identificada | 72% | **100%** |
| cidade e UF | parcial | **100%** |

**Consequência que muda o desenho: esta camada não precisa de LLM.** As três perguntas do classificador viram — é vaga por construção (anúncio de ATS), `cargoBateNoTitulo` (determinístico, já medido) e comparação de campo estruturado. Zero crédito, zero cota, resposta em segundos. `Vendedor / São Paulo` foi de 1 para 77 vagas em dois segundos.

**Volume dentro da janela de 7 dias**, e é o achado 9 confirmado com números: Enfermeiro 100+, Auxiliar Administrativo 100+, Marketing 61, Dados 41, **Product Manager 10, Front-end 3**. Ela cobre o que a SERP cobria mal e não substitui a SERP no que esta cobre bem. `Product Manager / Belo Horizonte` devolveu **1 vaga, vencida** — em cidade menor e cargo tech ela é magra.

**Três limites que precisam ficar escritos:**

1. **A fonte única de ATS virou fonte carregada.** Já era pendência registrada; agora sustenta o caso de cargo novo.
2. **A API não é documentada.** É pública, anônima e sobre dado público — a mesma categoria de "ATSs brasileiros públicos" que a restrição 3 autoriza, e sem relação com a restrição 2, que trata do LinkedIn AUTENTICADO. Ainda assim pode mudar sem aviso: tudo degrada para lista vazia, e há teste para isso.
3. **A fonte se contradiz.** Vaga com `city: São Paulo` e título dizendo Gravataí; `careerPageName` com texto de marketing (`🚀 A seleção já está rol`) no lugar do nome da empresa.

**Uma distinção que só apareceu ao escrever teste:** fonte caída não é fonte vazia. A primeira versão engolia falha de rede e devolvia lista vazia, o que carimbaria o frescor e suprimiria a próxima tentativa por 30 minutos por causa de um soluço.

**25. `buscas` gravava o dobro — e é a tabela que mede o produto (26/08).** Toda carga de feed gerava duas linhas. Causa: a escrita acontecia durante a renderização de um Server Component, e render repete (documento mais payload de RSC, prefetch, re-render em dev). Sintoma: toda métrica de busca inflada em 2×, incluindo a contagem de pedidos da fila de priorização.

Corrigido com uma janela de 60 segundos — busca repetida pelo mesmo usuário dentro de um minuto não grava linha nova, o que também é a leitura honesta do comportamento. **Escrita durante render é o anti-padrão; a janela é o remendo.** Se um dia a telemetria precisar ser exata, ela sai do render.

**26. A fila de demanda nascia fragmentada por gênero gramatical (26/08).** No primeiro uso real, o Pedro digitou "Enfermagem", "Enfermeira" e "Enfermeiro" na mesma sessão. A `demanda_descoberta` agrupava por texto cru e mostrou **três linhas com uma pessoa cada** — uma necessidade virando três sinais fracos, numa fila que decide onde gastar crédito da Serper.

`chaveDeFamilia` agrupa por sufixo (`-eira`→`-eiro`, `-ora`→`-or`, `-aria`→`-ario`, `-ica`→`-ico`), **não** por `-a`→`-o`, que estragaria "analista", "motorista" e "dentista". Depois do backfill: 3 linhas viraram 2, com `enfermeiro|` agregando `enfermeira, enfermeiro`.

O que ela deliberadamente NÃO resolve, e está em teste para não virar surpresa: **"enfermagem" continua separado de "enfermeiro"**. São derivações diferentes — a área e a profissão — e colapsá-las exigiria léxico, que é o que o CLAUDE.md proíbe para regra de cargo. A view guarda a coluna `termos` com o que o usuário escreveu de fato, justamente para esse tipo de caso ficar visível.


**27. A SERP não enxerga o post no dia em que ele é publicado — e isso bate no diferencial do produto (26/08).** O Pedro buscou "Senior UX Designer", recebeu vazio, e tinha aberto na tela um post de recrutador do mesmo dia anunciando exatamente essa vaga. Rodamos a Serper nesse cargo (11 créditos) para descobrir por quê.

O bloco de posts devolveu **1 item em 37 coletados**, e não era o dele. Duas sondas separaram a causa:

| sonda | resultado |
|---|---|
| a frase exata do post, **sem nenhuma restrição** | **0 resultados** |
| `site:linkedin.com/posts "Senior UX Designer"` com `qdr:w` | 10 resultados |

**O Google não tinha o post.** Ele tinha 5 horas. O dork funciona e há volume; o que falta é o índice.

Isso não é um problema de dork, e nenhum ajuste de `intitle:` resolve. O CLAUDE.md abre dizendo que o diferencial é capturar post de recrutador; post de vaga tem meia-vida de horas; e a única via para posts é a SERP. **Se a indexação demora mais que a meia-vida do anúncio, o produto chega estruturalmente atrasado na fonte que o diferencia.**

É UM caso, não uma medição — mas é o primeiro teste do bloco de posts num anúncio verificável à mão, e o resultado é negativo. Fechar a conta custa 1 crédito: repetir a sonda da frase exata dias depois e ver quando (ou se) ela aparece.

Achado colateral: dos 10 resultados do dork de posts, a maioria é em inglês e de fora do Brasil. O bloco traz ruído internacional mesmo quando funciona.

**28. Reclassificar rejuvenescia o acervo inteiro, em silêncio (26/08).** `paraLinhaJob` não gravava `data_coleta`, então o Postgres aplicava `default now()`. Como a reclassificação apaga e reinsere `jobs`, todas as linhas da SERP ficaram carimbadas com a hora da reclassificação:

    jobs.data_coleta        2026-08-26T00:14   <- momento da reclassificação
    raw_results.data_coleta 2026-08-24T17:47   <- a verdade

Três estragos, e o terceiro é o pior. O cartão exibia "vista em 26/08" para algo visto em 24/08. As linhas da SERP passaram a rankear como a coisa mais fresca do banco e enterravam as vagas da Gupy, que têm data de publicação real — em Auxiliar Administrativo havia 11 vagas da Gupy e as 10 primeiras da lista eram todas LinkedIn. E, sobretudo, **`data_referencia` é o predicado da janela de 7 dias**: vaga de 24/08 passava a sobreviver até 02/09, e cada nova reclassificação estenderia de novo.

`data_coleta` agora é herdada de `raw_results`. Backfill corrigiu 275 linhas.

**29. Senioridade no termo estreita a busca na ORIGEM (26/08).** A API da Gupy casa por substring, e o casamento de família já ignora senioridade de propósito — mas o termo ia cru para a fonte:

| busca | antes | depois |
|---|---|---|
| Senior UX Designer, remoto | 0 | 1 |
| Senior UX Designer, São Paulo | 0 | 2 |
| Analista de Dados Sênior, SP | 2 | **19** |

O ganho maior não veio da senioridade: veio de um bug que o teste pegou DENTRO da correção. A primeira versão usava `tokenizar`, que aplica as variantes lexicais (`dados`→`data`) — então a consulta virava "analista de data" e perdia todas as vagas escritas "Analista de Dados". `semSenioridade` opera sobre a grafia original, e existe teste dizendo por quê.

**30. A busca ficou escondida no rodapé, dentro de um `<details>` fechado (26/08).** Num produto cuja premissa é "o usuário informa cargo e cidade", o formulário estava depois da lista inteira de vagas, colapsado, com o rótulo "Mudar cargo ou cidade". O Pedro reportou como "ainda não consigo pesquisar por qualquer vaga" — e não era o dado, que já funcionava: era que não havia onde pesquisar. Subiu para o topo, em caixa própria, sempre aberta.

**31. Código que finge funcionar é pior que código ausente (26/08).** A memória de busca da sessão gravava cookie durante a renderização de um Server Component. O Next só permite isso em Server Action ou Route Handler, e o `try/catch` engolia o erro — o cookie nunca foi gravado e nada acusou. A escrita passou para a ação de buscar; o feed só lê. A garantia de não repetir consulta sempre foi da camada de banco (`coletas_sob_demanda`), que é a que vale para todos os usuários.

**32. Nenhuma solução paga resolve a descoberta de post do LinkedIn — e o vendedor escreve isso na própria documentação (27/08).** Pesquisa de mercado motivada pelo achado 27, com a pergunta explícita "existe alternativa, paga que seja, que faça o diferencial funcionar?". Resposta: não.

O Apify vende um *LinkedIn Keyword Posts Monitor*, que é exatamente o produto procurado. A documentação dele diz:

> *"LinkedIn does not expose a no-auth post-search endpoint, so discovery runs through Google, with coverage depending on Google's index for linkedin.com/posts."*

Descoberta por `site:linkedin.com/posts "<keyword>"`. **É o nosso dork.** Pagar por essa camada é terceirizar a consulta que já fazemos na Serper, herdando a mesma latência de indexação.

| opção | o que entrega | resolve frescor? |
|---|---|---|
| Apify Post Monitor | descoberta via Google + fetch da página | ❌ mesmo índice, mesma latência |
| Bright Data — dataset | 119M registros, ~$250/100K | ❌ é fotografia, não feed; `last_updated` de semanas a meses |
| Bright Data — on-demand | coleta fresca no momento do pedido | ❌ exige a URL; a descoberta volta ao Google |
| curl_cffi + proxy residencial | evasão de TLS/HTTP2 fingerprint | ❌ resolve o fetch, não a descoberta |
| Voyager / cookie `li_at` | busca nativa de posts, tempo real | ✅ **e é o que a restrição 2 proíbe** |

**A distinção que organiza a tabela inteira: baixar a página e saber que a página existe são problemas diferentes. Todo produto pago resolve o primeiro. O nosso é o segundo.** Só o caminho autenticado tem ✅, e tem porque o LinkedIn só expõe busca de post para quem está logado.

**O que dinheiro compra de verdade:** contas descartáveis com proxy rotativo, ~$300–800/mês. É literalmente o que matou a hiQ — o summary judgment de nov/2022 cita *"hiring of crowdsourced workers to create fake profiles"*, e o desfecho foi US$ 500 mil, injunção permanente e destruição de todo o código e dado. O preço dessa opção não é mensal, é a existência do produto. **A restrição 2 não é conservadorismo: é a leitura correta do único caso julgado.**

**33. O diferencial declarado confunde o meio com o fim, e existe candidato melhor no eixo que importa (27/08).** O CLAUDE.md abre dizendo que o diferencial é "post de recrutador que anuncia oportunidade apenas em texto". LinkedIn é onde assumimos que esse texto mora — não é o diferencial em si.

**Telegram é a hipótese não testada mais barata que existe hoje**, e ataca exatamente o eixo onde a SERP falha:

- **Latência de segundos.** É push, não índice. O problema do achado 27 desaparece por construção.
- **MTProto é API oficial e documentada.** Não é engenharia reversa, não é DOM logado, não é endpoint interno — categoria diferente da restrição 2, que trata do LinkedIn autenticado.
- **`t.me/s/<canal>` é HTML público, sem login, sem chave, sem conta.** Dá para medir cobertura numa tarde a custo zero.
- Grátis, e o formato nativo do canal é justamente o texto informal.

**O risco que precisa ser medido ANTES de qualquer código:** boa parte desses canais é agregador que republica vaga de portal. Se for o caso, trocamos uma fonte magra por uma redundante com a Gupy e não ganhamos nada. A pergunta mensurável é **qual fração das mensagens de um canal é vaga que não está em nenhum ATS** — dez canais, uma tarde, zero real.

Isso é hipótese registrada, não decisão tomada. Nada foi implementado.

**34. O parecer sobre o PDF "Indexador de Vagas do LinkedIn" (27/08) — descartado, com uma pendência preservada.** Documento externo propondo arquitetura completa (Voyager, curl_cffi, Apify, Instructor/Pydantic, Meilisearch). Veredito: descartar a arquitetura.

- **Propõe o que a restrição 2 proíbe** (cookie `li_at`), e descarta pelo argumento errado — fragilidade operacional, não ToS.
- **Ignora a restrição 1 inteira.** Proxy residencial, Apify, CapSolver, servidor de Meilisearch. Nenhuma alternativa gratuita ao lado de nenhuma.
- **Meilisearch é otimização prematura por três ordens de grandeza.** Argumenta contra o Postgres com problemas de escala que não temos: são 192 linhas em `jobs`. Faceting lento não é o gargalo; `data_publicacao` null em 192 de 192 é. E `distinctAttribute` não conserta dedup — a nossa falha vem da extração instável de cargo pelo LLM (achado 11), e trocar de banco só move dado sujo de lugar.
- **Instructor/Pydantic já existe em `src/classificar/`**: JSON estrito, retry, pré-filtro barato antes da inferência cara. Descrito como novidade.
- **Referências não confiáveis.** A ref. 44, única fonte da seção jurídica inteira, é um diagnóstico do CNJ sobre devolução de crianças e adolescentes. Nada a ver. E a seção sobre hiQ usa só a metade favorável do caso, omitindo que a hiQ perdeu por quebra de contrato e foi liquidada.

**O que sobreviveu:** o documento articula bem a latência de rastreio ("horas a várias semanas"), que é o achado 27 dito por terceiro. Não é confirmação independente — não traz número nem método, e erra citação. **A sonda de 1 crédito continua sendo a única forma de fechar essa conta.**

**35. O Telegram foi medido, e a resposta não é "eco" nem "diferencial" — é uma terceira coisa (29/08).** 10 canais, 739 mensagens na janela de 7 dias, custo zero. `scripts/testar-telegram.ts`, classificação em `src/fontes/telegram.ts` com teste.

| balde | msgs | % | o que é |
|---|---|---|---|
| `bot_agregador` | 299 | 40,5% | robô republicando vaga do LinkedIn |
| `portal` | 278 | 37,6% | link para quadro de vagas ou ATS |
| **`informal_com_cargo`** | **80** | **10,8%** | **anúncio que só existe na mensagem, com cargo** |
| `so_imagem` | 39 | 5,3% | vaga dentro de panfleto, ilegível sem OCR |
| `informal_sem_cargo` | 26 | 3,5% | "vagas abertas no Shopping Boulevard" |
| `spam_curso` | 17 | 2,3% | venda de curso usando vocabulário de emprego |

**O texto informal existe e é real.** 72 das 80 trazem contato direto (WhatsApp, telefone ou e-mail), com empresa e requisitos no corpo: "🍽️ Atendente — Restaurante Sabor a Mi", "Contrata-se Redator(a) de Conteúdo em BH". Fluxo estável de ~15/dia. É exatamente o que o cabeçalho deste documento promete e que a SERP não entrega.

**E não é eco da Gupy.** Das 75 avaliadas (de 80; 1 sem cargo extraível, 4 com a Gupy recusando a consulta), a Gupy tem o mesmo cargo na mesma cidade em 60 (80%) — mas isso é o **limite superior** do eco, porque é família de cargo, não a mesma vaga. Na conferência por empresa, a sobreposição é **zero**: a Gupy em Manaus/BH devolve RD Saúde, Coca-Cola, Assaí, Bemol, hospitais; o Telegram informal devolve Restaurante Sabor a Mi, Selva Pet, Dunorte Pescados, garçom na Savassi. Pequeno negócio local não está em ATS. São universos disjuntos.

**Achado colateral sobre a fonte carregada:** a API da Gupy **recusa consulta sob rajada**. Numa das rodadas, 13 de 79 chamadas sequenciais falharam; noutra, 4. O código já trata (`falhou` separado de "vazio"), mas o relatório não contava as falhas e o denominador encolhia em silêncio — a mesma classe de erro do achado 24, agora na medição em vez de na coleta. Corrigido. **Consequência para a trava 10:** a fonte que sustenta o caso de cargo novo sozinha tem limite de taxa não documentado.

**Frescor confirmado na prática:** mensagem mais nova com 41 minutos no momento da leitura, e `t.me/s/` pagina para trás — ou seja, **entrega fluxo E acervo**, o que o Google Alerts nunca deu. O problema do achado 27 não aparece aqui.

**AGORA A PARTE QUE ESTREITA A HIPÓTESE, e ela é grande.**

1. **O diferencial mora em 2 canais de 10.** 70 das 80 informais vêm de `empregosmanausamoficial` e 10 de `empregosbh`. Os outros oito entregam zero. A fonte não é "o Telegram": são dois canais.
2. **Os canais de tech são 100% robô.** `vagasfront` e `vagasbackend` somam 299 mensagens, e 233+66 são o mesmo molde "🚨Nova vaga encontrada🚨 ... verificada por IA", com 242 citando o LinkedIn na própria mensagem. **Para o perfil que o produto atende hoje — tech, São Paulo — o Telegram não traz nada que já não coletemos.** Ele serve não-tech local.
3. **`rjempregos` é 240 de 240 republicação do portal próprio.** Canal grande, 9,4K inscritos, zero valor marginal.
4. **Descobrir CANAL é o mesmo problema de descobrir post, um nível acima.** Não há busca pública de canais sem conta; a lista saiu de busca na web e metade estava morta ou era grupo (`t.me/s/` só abre canal). **É a mesma forma do limite do Google Alerts: funciona bem para conjunto fixo e curado, e não escala para cargo × cidade arbitrários,** que é a promessa do produto.
5. **Viés da amostra, e ele corta contra o resultado bom:** canal achado por SEO tende a ser agregador. Canal pequeno de recrutador é sub-representado, então 10,8% é piso, não estimativa.

**Erro de medição que quase inverteu a conclusão, e por isso virou teste.** A primeira rodada devolveu 47,3% de "só texto" — quatro vezes o número real. Causa: a regra de link de contato casava `whatsapp` como substring da URL, e as vagas do `rjempregos` têm slug terminado em `-whatsapp`. 240 republicações de portal entraram como anúncio informal. **O erro caiu a favor da hipótese que o teste existia para julgar**, que é o pior lado possível. Contato agora é casado por host, e o caso do slug está em `test/telegram.test.ts`.

**36. ATS por empresa: Greenhouse vale, Lever e Ashby quase não (19/10).** APIs oficiais, públicas, sem chave: `boards-api.greenhouse.io/v1/boards/{slug}/jobs?content=true`, `api.lever.co/v0/postings/{slug}?mode=json`, `api.ashbyhq.com/posting-api/job-board/{slug}`. `scripts/sondar-ats.ts`, 70 slugs chutados de empresas brasileiras, zero custo. Bruto em `sondar-ats-2026-10-19.json`.

| plataforma | slugs vivos | vagas no Brasil | com data | descrição completa | em 7 dias |
|---|---|---|---|---|---|
| Greenhouse | 16 | 1.243 | 100% | 100% | 114 |
| Ashby | 2 (Nubank está aqui) | 31 | 100% | 100% | 10 |
| Lever | 3 | 19 | 100% | 100% | 1 |

Maiores no Greenhouse: Stone 343, BTG 259, C6 156, Inter 154, XP 120, QuintoAndar 89.

- **Resolve o que a SERP nunca resolveu:** data, empresa e descrição em 100%. É o dado que o currículo adaptado exige.
- **É acervo, não fluxo:** só 9% caiu na janela de 7 dias.
- **Segmento estreito:** fintech/tech de SP. Complementa a Gupy, que é magra em tech (achado 9).
- **Descoberta de slug é manual.** Escala com uma busca `site:boards.greenhouse.io` pela Serper, uma vez só.
- **O filtro de Brasil da sonda é grosseiro:** Arco aparece com 424 vagas e 0 no Brasil, quase certamente a regex falhando no formato de local. Os números de Brasil são piso.
- **Não medido:** sobreposição com `jobs` (trava 10). Consultorias e fintechs também anunciam no LinkedIn Jobs.

**37. Dez portais brasileiros sondados — três servem (19/10).** Critério: vaga pública sem login, robots.txt permitindo, e JSON-LD `JobPosting` na página da vaga (data + empresa + descrição).

| site | veredito |
|---|---|
| **InfoJobs** | ✅ portal generalista, busca por cargo×cidade na URL, `datePosted` com hora |
| **Michael Page** | ✅ consultoria, `/job-detail/` liberado, `JobPosting` completo |
| **Robert Half** | ✅ consultoria, sem robots.txt, `JobPosting` completo |
| Hays | ❌ robots.txt proíbe `/Job/Detail/*` |
| Catho | ❌ 403 anti-bot |
| Solides | ⏸️ SPA, uma empresa por subdomínio; API do front não encontrada |
| GeekHunter, Revelo | ❌ marketplace de talentos — a empresa procura o candidato, sem vaga pública |
| Talenses, Produtive | ❌ sem vaga no HTML |
| Recrutei, Abler, Pandapé | ❌ API exige token da empresa, plano pago ou não existe |

**A lista mistura dois tipos de coisa:** portal de vaga e banco de currículo. Só o primeiro é indexável.

⚠️ **InfoJobs, Michael Page e Robert Half são scraping de HTML, não API.** A restrição 3 autoriza "ATSs brasileiros públicos" e agregadores com API aberta; portal brasileiro não está lá. ~~Adotar qualquer um dos três é decisão de ampliar a restrição 3, não tomada.~~ **Tomada em 20/10: restrição 3 ampliada, InfoJobs adotado.** E quebra quando o site mudar o layout.

**Volume do InfoJobs, 1ª rodada — PISO, não medida.** A paginação estava errada (o parâmetro é `Page` maiúsculo, no fim da URL; `page` minúsculo é ignorado em silêncio) e só a 1ª página foi lida:

| cargo × cidade | lidas | em 7 dias |
|---|---|---|
| Auxiliar Administrativo, SP | 20 | 20 |
| Analista de Dados, SP | 20 | 17 |
| Enfermeiro, SP | 20 | 17 |
| Vendedor, BH | 20 | 13 |
| Product Manager, SP / BH | 9 / 6 | 1 / 1 |
| Front-end, SP | 7 | 0 |

Não-tech: a 1ª página inteira está na janela, então o volume real é maior. Tech/produto: o InfoJobs não serve. **Greenhouse (tech) e InfoJobs (não-tech) se complementam.** 15–30% das páginas vieram sem `datePosted` legível — não separei ausência de dado de falha do parser.

**Rodada completa, janela de 7 dias inteira (20/10).** `scripts/medir-infojobs.ts` → `infojobs-2026-10-20.json`; filtro de família em `scripts/infojobs-familia.ts`, sem requisição nova. A 1ª rodada acima ficou como registro do erro de paginação.

| cargo × cidade | InfoJobs bruto | InfoJobs na família | Gupy na família | mesma empresa | mesma vaga |
|---|---|---|---|---|---|
| Auxiliar Administrativo, SP | 267 | **94** | 20 | 2 | 1 |
| Analista de Dados, SP | 123 | **4** | 15 | 0 | 0 |
| Enfermeiro, SP | 22 | **14** | 25 | 0 | 0 |
| Vendedor, BH | 73 | **42** | 26 | 0 | 0 |
| Product Manager, SP | 1 | **1** | 6 | 0 | 0 |

- **Não é eco da Gupy.** Uma vaga em comum em 486. Universos quase disjuntos: Gupy é empresa média/grande com ATS; InfoJobs é anúncio direto e agência de RH. Mesmo padrão do achado 35, por outra fonte.
- **A busca do InfoJobs é frouxa, e o bruto engana por uma ordem de grandeza.** "Analista de dados" devolveu 123 e só 4 são da família — o resto é Analista Fiscal, de Suporte, Contábil. **O ganho real está em Auxiliar Administrativo (94 contra 20) e Vendedor (42 contra 26).** Em Dados e Enfermeiro a Gupy entrega mais.
- **O filtro pode estar cortando vaga boa:** "Consultor de Vendas" saiu da família de Vendedor. É recall do `familia.ts` aparecendo numa fonte nova — não medido.
- **Mesma empresa depende do nome bater.** "Empresa confidencial" e agência não casam com nada, o que subestima a sobreposição. Não explica um zero tão consistente.
- **Vendedor BH: 57 de 156 páginas sem `datePosted` legível (37%).** Não separei ausência de dado de falha do parser.

**Quadro de fontes que sai disso:** não-tech = Gupy + InfoJobs (se complementam); tech/fintech = Greenhouse; LinkedIn Jobs = descoberta, com descrição instável (achado 38).

**38. Revalidação das premissas, 20/10 — a Gupy estava quebrada em silêncio.** Primeira checagem depois de sete semanas parado.

| peça | estado |
|---|---|
| **API da Gupy** | ❌ → ✅ `employability-portal.gupy.io/api/v1/jobs` passou a devolver **404**. O portal agora chama `portal.gupy.io/api/job-search/jobs`, mesmo payload. Trocada uma linha em `src/fontes/gupy.ts`; 240 testes passam |
| Serper + dork de produção `linkedin_job` com `qdr:w` | ✅ 10 vagas reais, 1 crédito |
| `gemini-3.5-flash-lite` | ✅ 200 |
| Supabase | ✅ despausado; `jobs` com 294 linhas (121 Gupy, 155 LinkedIn Jobs, 18 posts) |
| build do `web/` | ✅ |
| página pública da vaga do LinkedIn (trava 4) | ⚠️ **instável** |

**A falha da Gupy é o achado 24 cumprido.** "Pode mudar sem aviso: tudo degrada para lista vazia." Degradou — e o tratamento de "fonte caída" fez o que devia, que é não quebrar nada e não avisar ninguém. **Cargo novo teria recebido feed vazio, indistinguível de "não há vaga".** Falta um teste de saúde das fontes que rode sozinho e grite.

**Trava 4 sob suspeita.** Oito GETs anônimos em `linkedin.com/jobs/view`, espaçados de 8s: **1** entregou `JobPosting` completo (data com hora, empresa, descrição de ~1.900 caracteres), **5** voltaram 200 numa variante SEM o `JobPosting`, **2** voltaram 429. A página tem o dado; o LinkedIn raciona e varia a resposta ao visitante anônimo. **Para o currículo adaptado, a descrição do LinkedIn Jobs não está garantida.** Saídas: tratá-lo como fonte de descoberta (título + link), ou medir ritmo e retentativa antes de decidir. Login e cookie continuam fora (restrição 2).

**Greenhouse × `jobs`:** das 294 linhas, só 2 são de empresas que estão no Greenhouse (Stone e RD Station, ambas via LinkedIn Jobs), e nenhuma das duas vagas existe hoje lá. Aponta para empresas novas, não eco — conta fraca: `jobs` é de agosto, de 6 cargos, e 28% do LinkedIn sem empresa.

**39. As vagas "em Todo Brasil" do InfoJobs: metade é remota de verdade, e a outra metade não tem cidade (22/10).** Elas não trazem `JobPosting` — o InfoJobs omite o bloco quando a vaga não tem endereço —, e o coletor as descartava todas: 55 de 147 páginas em Vendedor/BH.

Amostra de 21, de 8 buscas, lendo o campo de modelo da própria vaga:

| modelo | vagas | destino |
|---|---|---|
| Home office | 12 | ✅ remoto do Brasil, entra em qualquer feed |
| Presencial | 8 | ❌ "Operador de Loja Carrefour - Uberlândia": cidade só no título, sem feed onde caber |
| selo PCD lido como modelo | 1 | erro de parser, corrigido — o modelo sai do ÍCONE (`#user-home`, `#buildings`), não do primeiro campo do estilo |

- **"Todo Brasil" não é sinônimo de remoto.** Só o campo de modelo separa.
- **A qualidade das remotas surpreendeu para cima.** Só 3 de 12 eram comissão pura, todas da mesma empresa. **7 de 12 eram tech** (Back-End, Front-end Sênior, Full Stack, QA, SEO) — o InfoJobs quase não tem tech na busca por cidade, mas tem no balde remoto, que é justamente onde o produto é mais fraco.
- **Tipo de contrato vem em 21 de 21** ("Efetivo – CLT", "Prestador de Serviços (PJ)"). Virou `jobs.tipo_contrato` (migration 0009) e etiqueta no cartão — a pessoa vê "PJ" antes de clicar, em vez de o parser decidir o que é vaga de verdade.
- **Data sem ano nem hora** ("Hoje", "Ontem", "20 out"). Ano inferido para trás quando cairia no futuro; meio-dia de Brasília.

**Em produção, coleta seca de 22/10:** Vendedor/BH foi de **36 para 65** aproveitadas — 34 remotas lidas do bloco, 13 presenciais "Todo Brasil" contadas e descartadas, `semJobPosting` de 55 para 1. Desenvolvedor/SP: 2 remotas em 7.

**O que fica de olho:** 34 remotas de Vendedor entram no feed de Vendedor de TODA cidade. Se o balde for dominado por comissão/PJ, ele suja todos os feeds de uma vez. Amostra de 21 não decide isso.

**40. A dedup na gravação escondia a perda; a duplicata real era outra (23/10).** A medição da trava 5 deu **zero duplicatas** no feed — por construção: `jobs.dedup_key` (empresa + cargo) é única, então toda repetição era DESCARTADA no insert. O problema estava no que ia embora.

- **31% das vagas aprovadas de Gupy + InfoJobs não viravam linha de `jobs`** (515 de 1.645). Entre elas, a mesma rede em outra cidade: "Vendedor(a) de Loja" de BH descartada porque havia a de SP — quem buscava em BH nunca via.
- ⚠️ **Eu reportei 65% antes.** O script leu 1.000 linhas de cada tabela: **o PostgREST do Supabase devolve no máximo 1.000 linhas e ignora `limit` maior, em silêncio.** `SupabaseRest.selectTodos` pagina; a coleta diária e os scripts de medição passaram a usá-lo.

**E a duplicata que o usuário veria era outra:** a MESMA fonte publicando o mesmo anúncio dezenas de vezes. O McDonald's tinha 29 anúncios de "Atendente de Restaurante (Tijuca - Rio de Janeiro/RJ)", cada um com id, título e texto idênticos. **138 de 140 grupos repetidos tinham descrição idêntica.** Lojas diferentes não caem aí: a rede põe o bairro no título.

**O que mudou:**
1. **Gravação:** para Gupy e InfoJobs, `dedup_key = <fonte>:<id na fonte>`. A gravação também completa em `jobs` o que estava em `raw_results` sem linha — **autocura**: a primeira coleta recuperou 489 vagas sem apagar nada. Descarte: 31% → **1%** (o resto o InfoJobs recupera na próxima coleta).
2. **Exibição** (`src/feed/colapsar.ts`), a trava 5 de fato: (a) mesmo título exato + mesma descrição + mesmo lugar na mesma fonte = um cartão, com "N anúncios iguais"; (b) mesma empresa + cargo + lugar em fontes diferentes = um cartão, ficando a versão com data real e descrição mais longa.

Efeito medido: Atendente/Rio, 224 linhas → **99 cartões**, sem esconder vaga distinta; Auxiliar Administrativo/SP, 134 → 133. O feed passou a pedir 3× o que mostra, porque com folga pequena o Rio encolhia para 42 com vaga sobrando no banco.

**O que NÃO está medido:** a regra (b) nunca disparou em dado real — 0 grupos entre fontes, porque as linhas do LinkedIn Jobs de agosto já expiraram e só Gupy + InfoJobs estão na janela, e essas duas quase não se sobrepõem (achado 37). Ela está coberta por teste, não por produção.

**41. A página da vaga do LinkedIn entrega a data relativa, mas não o `JobPosting`, e o robots.txt proíbe a leitura (27/10).** `scripts/sondar-linkedin-data.ts`, 30 URLs frescas pela Serper (3 créditos), 20 s de intervalo, retentativa no 429. Bruto em `linkedin-data-2026-10-27.json`.

| | páginas |
|---|---|
| 200 | 30 |
| 429 | 0 |
| com `JobPosting` | 0 |
| com "Há X dias" no topo da vaga | 30 |

- **Com 20 s de intervalo, o racionamento do achado 38 sumiu.** Com 8 s, eram 2 bloqueios em 8.
- **Não há `JobPosting` em nenhuma página.** Não vem descrição estruturada nem data com hora; a precisão é de dia.
- **O `<time datetime>` da página é da lateral** (`aside-job-card__listdate`, 40 por página). Ler dali seria o achado 1 de novo.
- **23% do que o `qdr:w` devolve já está fora da janela:** 7 de 30 com "1 semana" ou mais, incluindo um "2 meses". Confirma o achado 19 sobre a vaga, não sobre o snippet.
- **`robots.txt`: `User-agent: * / Disallow: /`.** Pelas condições da restrição 3, isso deixaria o LinkedIn de fora, como aconteceu com o Hays. O Pedro abriu a exceção em 27/10.

**Implementado em 27/10:** `src/fontes/linkedin-pagina.ts` + `scripts/datar-linkedin.ts` (`npm run datar-linkedin`), como passo final do `classificador.yml`. O script pega as linhas `linkedin_job` sem data coletadas nos últimos 14 dias, abre uma página a cada 20 s e grava `data_publicacao` com origem `pagina_html`. Nada é cortado à mão: com a data real, `data_referencia` tira do feed sozinha o que passou de 7 dias. 429, 5xx e erro de rede contam como `falhou` e não gravam nada; o job falha se mais da metade das páginas falhar. Teste a seco em 3 linhas antigas, de agosto: 1 com data ("Há 2 meses") e 2 `sem_data`. Provavelmente é a variante de vaga encerrada, mas não conferi. **Rodou em produção em 30/10 (achado 42).**

A descrição continua faltando: para o currículo adaptado, o LinkedIn segue como fonte de segunda classe.

**42. A Serper passou a devolver redirect opaco, e a datação do LinkedIn funcionou na primeira coleta real (30/10).** Coleta com 1 página por consulta (48 créditos, saldo de 2.122 para 2.074).

**157 de 242 links (65%) vieram como `https://www.google.com/goto?url=<opaco>`**, não como a URL do resultado. É o mesmo defeito que eliminou o grounding do Gemini, agora na Serper: o coletor gravou tudo como `fonte = desconhecida`, e o pré-filtro cortou 126 por `fonte_sem_extrator`. A rodada parecia saudável: zero erro, 242 gravados.

O redirect resolve com um GET ao Google, que devolve 302 com a URL real no `Location`. Isso não toca o destino. `src/serper/redirect.ts` faz isso na coleta, e falha conta em `redirectsNaoResolvidos`. `scripts/resolver-goto.ts` recuperou as 157 sem crédito: 114 resolvidas (88 LinkedIn Jobs, 24 Gupy, 2 posts), 43 duplicatas, 0 falhas.

**Datação, sobre as vagas aprovadas da rodada:**

| | LinkedIn Jobs |
|---|---|
| páginas lidas | 81 (29 + 52, em duas execuções) |
| `falhou` / 429 | 0 |
| com data real | **81 (100%)** |
| mais de 7 dias, saem do feed sozinhas | 9 (11%) |
| sem empresa | 25 (31%) |
| sem modelo | 30 (37%) |

- **Os 20 s de intervalo seguem sem 429:** 0 em 81, somado ao 0 em 30 do achado 41.
- **11% fora da janela, contra 23% no achado 41.** Amostras diferentes; o ponto é que o `qdr:w` deixa passar vaga velha, e agora o feed corta.
- **A página não resolve empresa nem modelo.** Os números de 31% e 37% continuam os da SERP: a trava 4 fechou só a data.
- Feed de Product Manager em São Paulo: 28 vagas, 8 sem data real (as da Gupy via Serper e os posts). Aparece "ZENVIA" e "Zenvia Jobs" com o mesmo cargo: a regra (b) de colapso não pega grafias diferentes da empresa.

**43. Primeiros visitantes de fora, e a busca de tecnologia pela descrição (10/11).** Web Analytics ligado à 01h05 de 10/11; antes disso, o histórico do banco é quase todo o Pedro testando. Em 10/11: 20 visitantes, ~11 buscaram, ~7 clicaram em vaga, 2 adaptaram currículo (3 adaptações, 0 foram à vaga depois). Público vindo da rede do Pedro (LinkedIn, link direto) e **quase todo tech, com "Só remoto" ligado** — não é amostra do público-alvo.

As buscas específicas voltaram vazias: Python 0, "Desenvolvedor Javascript" 0, node 1, php 1. **Não era o filtro**: nenhuma vaga com o termo no título ficou de fora. Era a forma da busca — a pessoa busca a stack, e nenhuma fonte põe a stack no título:

| | Gupy remoto, 7 dias | InfoJobs SP | Greenhouse (12 empresas) | descrição no banco |
|---|---|---|---|---|
| Python | 0 | 1 (bolsa de mestrado) | 0 de 155 recentes | **17** |
| Javascript | 1 | 0 | 0 | **16** |

Pôr stacks na pré-carga foi medido e descartado: 22 stacks na Gupy somaram 53 vagas, quase todas já no banco.

**Implementado: segunda via do feed, pela descrição** (`termosDaDescricao`, `termoDeEngenharia` em `familia.ts`; `consultaPorDescricao` em `consulta.ts`). Dois portões, os dois medidos:
1. **O termo é de engenharia no próprio acervo** — dos títulos que o contêm, ≥ 2/3 são de engenharia. Separa sem léxico: Python 78%, Java 93%, React 100% contra Marketing 0%, Financeiro 1%, "dados" 3%, "software" 50%. Sem ele, "Enfermeiro" puxava técnico de enfermagem que "auxilia o enfermeiro" (**0 acertos em 26**) e "Marketing" ganhava 48 cartões de "graduação em marketing". Com ele, 20 buscas com função testadas ("Analista de Marketing", "Engenheiro Eletricista"...) ganharam zero.
2. **Título com função da classe da busca** (ou engenharia/análise, se a busca não tem função).

**Precisão: 52 de 63 (83%)**, rotuladas à mão em 5 stacks remotas. O erro é quase todo "desejável: React Native" ou "Python para scripts internos". Por isso o cartão diz "cita “Python” na descrição" e essas vagas vêm depois das de título. Python remoto: 0 → 16.

**O que NÃO está medido:** a precisão com cidade (Python/São Paulo traz 54, não rotuladas); o portão com 1 título só (Javascript, Typescript) é evidência fina; e a coleta continua cortando pelo título — a Gupy e o InfoJobs descartam na origem a vaga que só cita a stack, então a segunda via só acha o que entrou por outra busca.


**44. Greenhouse em código, medido a seco (14/11).** `src/fontes/greenhouse.ts`, `src/config/greenhouse.ts` (13 quadros), `src/coleta/greenhouse.ts`, `npm run greenhouse`, e um passo da coleta diária. Migration `0022_greenhouse.sql` (**aplicada** — conferido em 25/11): abre `ats_greenhouse` em `fonte` e `greenhouse_api` na origem da data.

- **O "0 no Brasil" da Arco no achado 36 não era a regex falhando.** O slug `arco` é a Arco dos EUA, uma construtora. `flash` é da República Dominicana. Saíram da lista os dois e o `blip`.
- **Coleta seca: 13 de 13 quadros responderam, 78 vagas na janela de 7 dias, 10 descartadas** (Buenos Aires, Lima, Cairo, Canadá...). Contra 114 do achado 36: a janela é outra semana, e a sonda contava Arco e afins.
- **Local é texto livre, e cada empresa escreve de um jeito.** Vaga em várias cidades ("BH, MG; Curitiba, PR; Recife, PE; SP") vira uma linha de `jobs` por cidade, com `dedup_key = ats_greenhouse:<id>@<cidade>`. "São Paulo, Rio de Janeiro" são duas cidades, não SP no estado do Rio. Quadro só brasileiro aceita "Salvador" e "Remoto" sem país; quadro internacional (QuintoAndar, Wellhub, EBANX, VTEX) só aceita país escrito ou capital.
- **Ler modelo de trabalho por palavra solta na descrição erra do jeito caro, medido.** A Stone escreve "Auxílio home office (apenas para contratos Híbridos ou Remotos)" em toda vaga, e com isso o vendedor externo virava híbrido. O QuintoAndar anuncia "Work From Anywhere", e um Account Manager Farming presencial virava **remoto**, entrando no feed remoto de todo mundo. Agora só conta o declarado: o título, o local, "Modelo de trabalho: X", a tag `#LI-ONSITE|HYBRID|REMOTE` ou "100% presencial". Nas 78 vagas: 4 vagas "Brasil" ficaram sem modelo e sem cidade, invisíveis no feed, o que é o erro barato.
- **Encerramento por quadro inteiro:** o Greenhouse devolve o quadro completo, então vaga ausente está fora do ar, sem a confirmação na página que a Gupy exige. Só roda quando todos os quadros responderam.
- **Família de cargo perde título em inglês: 12 de 78 sem classe** ("Account Executive", "Sales Executive", "Executivo(a) de Contas", "Intern", "Estagiário"). Essas vagas não aparecem em busca nenhuma. É recall do `familia.ts`, que nesta fonte pesa mais, e não foi mexido.
- **Não medido:** sobreposição com `jobs` depois da primeira gravação (trava 10), e se o volume de ~80/semana justifica a fonte. 13 empresas, quase todas fintech de SP.

**45. O InfoJobs abria a página de toda vaga listada; o cartão da listagem já dizia quase tudo (18/11).** A coleta diária de 17/11 levou 216 min no InfoJobs, contra 6 da Gupy e 7 do Greenhouse: ~12,5 mil requisições a 1 req/s para gravar 658 vagas. O coletor abria a página de cada vaga e só depois descobria que ela era de outra família ou que já estava no banco desde a véspera.

Cada cartão da listagem traz id, título e data com hora. Agora (`cartoesDaListagem` em `src/fontes/infojobs.ts`) a página só é aberta quando o título do cartão é da família, a data está na janela e o id não está em `jobs` (`idsConhecidosDoInfojobs`). A página continua decidindo tudo o mais. `scripts/sondar-cartao-infojobs.ts` abriu as 240 páginas de 6 pares (12 listagens) e comparou cartão com página. Bruto em `infojobs-cartao-2026-11-18.json`.

| | cartões |
|---|---|
| comparados com a página | 233 (7 páginas ilegíveis) |
| família igual no cartão e na página | 231 |
| **cartão cortaria vaga que a página aceita, por família** | **1** ("Enfermeira Do Trabalho" × "Enfermeiro do Trabalho") |
| cartão corta por família | 142 (61%) |
| cartão corta por data (com a folga abaixo) | 19 |
| passam pelo cartão e já estão em `jobs` | 19 de 72 |
| páginas que seriam abertas | **53 de 240 (22%)** |

- **A hora do cartão é de relógio de 12h sem AM/PM.** 74 cartões dizem 05:42 onde a página diz 17:42. Sem folga, 4 vagas na janela seriam cortadas. O corte dá ao cartão a hora mais tarde possível (+12h): 0 cortes errados.
- **O cartão mostra a data de renovação, a página a de publicação.** 49 cartões são mais novos que a página, até 2 meses. Não muda o filtro, porque a página continua decidindo a janela.
- **O erro de família não é do cartão, é do `familia.ts`:** `cargoBateNoTitulo('Enfermeiro', 'Enfermeira')` é `false`, e isso vale para toda fonte, não só aqui. A `demanda_descoberta` já trata gênero por sufixo (achado 26); a regra de família não.
- **Estimativa, não medida em produção:** de 252 para ~65 requisições por 6 pares, cerca de 75% a menos, ou seja, os 216 min devem cair para algo perto de 1h. A conta de "já conhecidas" foi feita no meio do dia, com a coleta da véspera; numa coleta às 04h a fração deve ser maior. O resumo da coleta diária passou a imprimir requisições, páginas abertas, cortes pelo cartão e conhecidas.
- **Se o layout do cartão mudar,** `cartoesDaListagem` cai para os links soltos, sem título nem data, e a coleta volta a abrir tudo: mais lenta e correta.

**46. Primeiras duas semanas de uso, e as contas anônimas eram 8 por visitante (25/11).** De 10 a 25/11: **119 visitantes e 235 pageviews** no Vercel Analytics, quase tudo em 10 e 11/11 (20 e 33 por dia); de 19/11 em diante, 2 a 5 por dia. 103 dos 119 sem referrer (link direto ou app de mensagem), LinkedIn 9, Facebook 5, Google e Bing 3 cada — ninguém chegava por busca **até ali**. Em dezembro isso mudou: ver achado 49.

| | linhas | pessoas |
|---|---|---|
| buscas | 74 | 29 (9 vazias; a última em 21/11) |
| cliques em "ver vaga" | 61 | 17 (24 de um usuário só em 15/11, provavelmente teste) |
| CVs adaptados | 10 | 3 |
| **voltaram 7+ dias depois** | — | **0** |

5 de 30 voltaram em outro dia, todos dentro da primeira semana. Público quase todo tech ("engenheiro de dados", "PM", "desenvolvedor", "TI", node, react, python), que é onde o acervo é mais fraco.

**A contagem de usuário estava inflada 8×.** `auth.users` tinha 939 contas anônimas (642 desde 10/11) contra ~120 visitantes. Em 22/11, 177 contas e 2 visitantes, em duas rajadas: 124 contas em 10 minutos e 48 em outros 10. O `proxy.ts` criava a sessão anônima a cada GET em `/` sem cookie, e robô sem cookie com user-agent de navegador passava pelo filtro. Os logs do plano Hobby da Vercel guardam 1 hora, então o user-agent não foi identificado. **Correção estrutural, não mais um filtro:** a sessão nasce em `usuarioOuVisitante`, dentro da Server Action de buscar, sugerir cargo e medir currículo. Robô carrega página; não submete formulário. Verificado no servidor local: 3 GETs sem cookie criaram 0 contas; uma busca criou 1 e gravou perfil e busca pela RLS no mesmo request. Buscas e cliques não foram afetados pela inflação (exigem ação); qualquer número por "usuário" tirado de `auth.users` antes de 25/11 está errado.

**E-mail semanal construído e ligado (25/11).** `src/email/semanal.ts`, `scripts/email-semanal.ts` (`npm run email-semanal -- --seco`), `email-semanal.yml` (segunda, 06h de Brasília), migration `0025_email_semanal.sql` (**aplicada pelo Pedro em 25/11**), convite em `/vagas`, `/email/descadastrar`, e `/ir/<id>?envio=` contando em `cliques_email`. Só conta com e-mail recebe: visitante anônimo é levado a entrar. Não manda e-mail vazio nem dois na mesma semana; teto de 80 por execução, porque o Resend gratuito dá 100/dia e o link mágico sai da mesma conta. Secret `RESEND_KEY` criado e disparo manual testado pelo Pedro em 25/11.

**Alertas no Mapa e funil de candidaturas (25/11), construídos, NÃO testados logados.** Pedido do Pedro: no Mapa, configurar todas as buscas que chegam por e-mail, e acompanhar as candidaturas. Aba "Alertas por e-mail" (`/mapa?aba=alertas`): chave geral (liga/desliga, a mesma de `/vagas`), a busca principal (a de `perfis`) e até 5 buscas extras. Todas chegam num e-mail só por semana, uma seção por busca (`distribuir` em `src/email/semanal.ts`: vaga repetida entre buscas fica só na primeira, teto de 5 cartões por seção). As extras só valem com o Mapa em dia. Os pares de quem tem alerta ligado entram na coleta diária como demanda do dia; sem isso, alerta de quem não volta ao site sairia da janela de 30 dias de `buscas` e o e-mail ficaria vazio. Migration `0026_alertas_do_mapa.sql` (**aplicada** — conferido em 26/11): `alertas_email_buscas` com o teto de 5 na policy de insert, e `envios_email.buscas`. Sem ela, o e-mail segue só com a busca principal (conferido a seco). Na aba Candidaturas entrou a contagem por fase, com filtro (`?status=`). **Escopo:** é recurso do Mapa (hoje gratuito, ver abaixo); o Passo 5 mede o e-mail com a busca principal, e as extras não mudam esse critério.

**O Mapa ficou gratuito em 25/11, "até segunda ordem" (decisão do Pedro).** `MAPA_GRATUITO = true` em `src/mapa/regras.ts`: toda conta com e-mail entra sem teste, ninguém trava, e as buscas extras do e-mail valem para todos. Visitante anônimo continua de fora (o Mapa grava dado da pessoa). O teto de comparações com o currículo continua o do teste (2 por dia), porque cada uma é uma chamada ao modelo. Para voltar ao teste de 3 dias, `false`; a regra do teste e os testes dela ficaram.

**Migrations conferidas em 26/11: as 28 estão aplicadas, de `0001` a `0026`.** Conferido pelo catálogo do PostgREST (tabelas, views, colunas e funções), por linhas gravadas com os valores que as `check` novas abrem (`portal_infojobs`, `ats_greenhouse`, `pagina_html`) e pelo comportamento com a chave pública: `demanda_descoberta` recusa (0019) e `jobs` responde sem login (0021). **Única coisa que o PostgREST não mostra:** o estado final das policies de `adaptacoes` (0019/0020). O esperado em `pg_policies` são só `adaptacoes_dono_le` (select) e `adaptacoes_dono_grava` (insert); update ou delete ali deixa a pessoa zerar o próprio teto diário.

**Atrito não resolvido:** quem entra com e-mail vindo de sessão anônima ganha outro usuário, e o perfil (cargo + cidade) fica no anônimo. A pessoa cai na landing e busca de novo. Para dez pessoas recrutadas à mão é tolerável; para conversão orgânica, não.

**47. Um concorrente aberto já faz o encaixe vaga + CV adaptado (26/11).** `github.com/DiegoHaefliger/atsresumeoptimizer`: Java 25/Spring + React, criado em 05/10/2026, v1.1.12, 34 estrelas, ~37 mil linhas de Java e 223 arquivos de teste. Lido o código, não instalado: nada aqui mede a qualidade da adaptação nem o volume das buscas.

| | ATS Resume Optimizer | wagas |
|---|---|---|
| entrega | app de desktop (`.msi`/`.dmg`/`.deb`, Postgres embutido, `localhost`), sem certificado: a pessoa passa pelo aviso do SmartScreen | site |
| IA | chave da própria pessoa (OpenAI, Anthropic, Gemini, Ollama): custo zero para o autor | Groq gratuito, ~1 adaptação/min para o produto inteiro |
| privacidade | CV não sai do computador, só para o provedor escolhido | CV salvo no Supabase, com consentimento |
| fontes | Gupy (`portal.gupy.io`, o mesmo do achado 38), InfoJobs, LinkedIn, Vagas.com.br, Programathor, Remotar, Himalayas, Jobicy, GetOnBoard | Gupy, InfoJobs, Greenhouse, LinkedIn via Serper |
| coleta | sob demanda, do IP da própria pessoa, sem cache compartilhado | coleta popula o cache; o usuário lê o cache |
| resultado | "sugestão" com nota de aderência às preferências (salário, modelo, local, empresas), aprovada uma a uma | feed por cargo × cidade, regra de família |
| escopo | nota de ATS em 7 dimensões, ortografia, carta, perguntas de entrevista, processo seletivo com Google Agenda, análise do perfil do LinkedIn, chat | feed + CV adaptado |
| licença | PolyForm Noncommercial: proíbe uso em produto pago | — |

- **O LinkedIn é lido de um jeito que as nossas restrições vetam.** `/jobs-guest/jobs/api/seeMoreJobPostings/search` e `/jobs-guest/jobs/api/jobPosting/{id}`: endpoint interno, sem login, user-agent de Chrome falsificado, 2–5 s entre requisições (a nossa exceção é a página pública, a 20 s). Num app de um usuário o risco se espalha pelos IPs de cada pessoa; num serviço central como o nosso, ficaria concentrado.
- **Coleta no request faz sentido para ele e não para nós.** Sem "dez usuários pedindo o mesmo par", a regra crítica não tem o que proteger. É o desenho que ela proíbe aqui.
- **As travas da reescrita corrigem, as nossas avisam.** `RewriteGuardRails`: termo técnico sem lastro derruba a frase ou devolve o bullet original mais próximo (`FabricatedTermGuard`); o termo precisa estar no trecho DAQUELE cargo, não em qualquer parte do CV (`EntryGroundingGuard`); a reescrita falha se a IA apagou bullets ou a seção de projetos. Essa última pegaria o JSON válido sem formação nem habilidades de 03/11.
- **E deixam passar o que o nosso alerta pega.** O vocabulário são 12 termos técnicos fixos mais as palavras-chave que o LLM extraiu da vaga. Acréscimo em prosa ("coordenando logística") passa. Não há equivalente ao `corrigirNomes`: o próprio código diz que checar empresa ou cargo "dá falso positivo demais".
- **O espaço está mais cheio do que se supunha.** O autor também estudou o freehire (`docs/pesquisa-freehire.md`): código aberto, ~4,9 milhões de vagas direto dos ATS, 97 canais de Telegram, adaptação de CV sem invenção.

**Ideias que valem para o wagas, sem copiar código (licença):**
1. ~~Quando a IA acrescentar algo sem lastro, voltar ao item original em vez de só alertar, com o grounding por cargo.~~ **Feito em 26/11:** `voltarAoOriginal` em `src/curriculo/adaptar.ts`. Item com 3+ palavras que o trecho DAQUELE cargo no CV não sustenta vira a linha do CV mais parecida; sem linha parecida, sai. O trecho vai da linha que cita a empresa (ou o cargo) até a próxima experiência ou o próximo título de seção, então "Ferramentas" no fim do CV não conta como do último cargo. O que a pessoa disse no chat ou editou à mão vale para qualquer cargo. Roda na gravação, no chat e na leitura (adaptação antiga sai corrigida, como o `corrigirNomes`), e a tela e o painel da extensão dizem quantos itens voltaram ou saíram.
2. ~~Recusar a adaptação que perder seção ou item do CV original.~~ **Feito em 26/11, só para seção:** `exigirSecoes` recusa a adaptação quando o CV tem título de experiência, formação, habilidades, idiomas, certificações ou cursos e a saída vem sem o campo correspondente. Vira `ok = false` com o motivo em `adaptacoes.erro`, e a pessoa vê a falha de resposta. **Item não**, de propósito: o prompt pede 2 a 6 itens, os relevantes primeiro, e cortar item é adaptação. Não vale no chat, onde a pessoa pode pedir para tirar uma seção.
   - **Não medido:** nenhum dos dois rodou numa adaptação real. Os testes usam CVs fictícios. Primeiro risco: o recorte por cargo depende de achar a empresa ou o cargo numa linha do CV, e PDF com colunas pode embaralhar essa ordem. Aí o recorte erra e reverte item bom. Segundo: `adaptacoes.alertas` conta o que sobra DEPOIS da reversão, e quantos itens voltaram não fica gravado.
3. Programathor, Remotar e Vagas.com.br como candidatas para tech remoto, nosso ponto fraco. Antes: sobreposição com `jobs` (trava 10) e `robots.txt` (restrição 3).

**48. LinkedIn Jobs pela página pública de busca, sem a Serper (27/11).** Pedido do Pedro: reproduzir o jeito do ATS Resume Optimizer. Recusei a API `/jobs-guest/` (endpoint interno, restrição 2). O Pedro abriu a exceção para a página pública (restrição 3). `src/fontes/linkedin-busca.ts`, `LINKEDIN_BUSCA` em `gupy-cache.ts`, etapa nova da coleta diária entre o Greenhouse e o InfoJobs (`--sem-linkedin` desliga).

Sondagem com 22 GETs anônimos. Página de busca da cidade e da busca remota:

| | resultado |
|---|---|
| cartões por página | **60**, em todas as consultas que responderam (é o teto: o resto só pela API interna) |
| user-agent honesto × Chrome | mesmos 60 cartões |
| empresa no cartão | **60 de 60** em todas (pela Serper, 31% sem — achado 42) |
| data no cartão (`datetime`, precisão de dia) | **60 de 60**, todas na janela com `f_TPR=r604800` |
| na família de cargo, por par | Aux. Administrativo/BH 31, Enfermeiro/SP 22, Analista de Dados/SP 37, Vendedor remoto 47, Product Manager remoto 54 |
| descrição | não vem: para o currículo adaptado, o LinkedIn segue fonte de segunda classe |

- **Sem `geoId`, "Brasil" é ignorado.** `location=Brasil&f_WT=2` devolveu 60 vagas remotas, **todas dos Estados Unidos**. Com `geoId=106057199`, 60 de 60 no Brasil. A busca por cidade pelo texto ("São Paulo, SP, Brasil") veio certa. Por garantia, vaga com país confirmado fora do Brasil é cortada.
- **O filtro remoto da página não basta para marcar a vaga como remota.** A busca remota de Vendedor trouxe "Vendedor de autos | Taguatinga" (Movida) e "Vendedor(a) - Outlet Premium Imigrantes" (Vivara). Marcada `remoto`, uma vaga dessas entra no feed de toda cidade (achado 44). Regra: o título manda quando diz o modelo; a busca remota só marca `remoto` quando o cartão não tem cidade; com cidade e título mudo, a vaga fica na cidade, com modelo desconhecido. É o erro barato: perde recall do balde remoto, que é onde o produto é mais fraco. O resumo da coleta conta quantas ficaram assim.
- **A busca raciona mais que `/jobs/view`.** 9 GETs em ~6 min, a 20 s → 429 no nono. Depois de 5 min parado, 12 a 45 s → 429 nos 3 primeiros minutos e 7 seguidos com 200. O bloqueio dura mais de 5 min. Ficou 45 s entre consultas e uma retentativa depois de 2 min no 429. **Não está medido se 45 s aguenta as ~70 consultas de uma madrugada**: a coleta falha alto se o LinkedIn cair na maioria.
- **A família corta bastante, porque a busca do LinkedIn é frouxa.** 29 de 60 em Aux. Administrativo, 38 de 60 em Enfermeiro. Entre os cortes, "Analista de BI" para Analista de Dados: é o recall do `familia.ts`, igual nas outras fontes.
- **Sobreposição com a rota da Serper:** mesma `fonte` e mesma URL canônica, então a vaga achada pelas duas é UMA linha de `raw_results`. Linha da Serper ainda não classificada vira linha de `jobs` por esta rota (a "autocura" do achado 40), e o classificador pode gravar outra depois, com outra `dedup_key`. O colapso na exibição (trava 5) segura o sintoma. Não medido.
- **Não medido:** sobreposição com Gupy e InfoJobs (trava 10), e quanto do feed muda.
- **Correção minha:** em 26/11 eu disse que nenhuma das nossas exceções inclui user-agent de navegador. Errado: `linkedin-pagina.ts`, a leitura de `/jobs/view`, manda user-agent de Chrome desde 27/10. A busca nova manda o honesto. Trocar o de `/jobs/view` não foi medido.

**49. O tráfego orgânico chegou, e não converte em nada que o Passo 5 mede (26/11 a 15/12).** Vercel Web Analytics cruzado com o banco, contas do Pedro fora. O plano Hobby só guarda 31 dias: o período de 10 a 25/11 só existe no achado 46.

Dos 244 visitantes que a Vercel conta, ~140 são robô:

| origem | visitantes | pageviews | leitura |
|---|---|---|---|
| China, Singapura, Hong Kong, Holanda, sem referrer | 101 | 101 | robô (1 página por visita) |
| EUA, celular, sem referrer | 10 | 254 | robô: 1 "visitante" com 93 páginas em 09/12, outro com 138 em 14/12 |
| **Brasil** | **103** | **221** | público |

Brasil por canal: direto 56, **Google 37, ChatGPT 12, Gemini 7**. A entrada é `/vagas-de/[cargo]/[cidade]` (198 visitantes, robôs incluídos), não a home (27). As páginas de SEO de 11/11 levaram cerca de um mês para trazer gente: de 28/11 a 08/12, 0 a 4 visitantes por dia; desde 10/12, 13 a 25 brasileiros por dia. O que entra é majoritariamente não-tech de capital (assistente administrativo, enfermeiro, técnico de enfermagem, analista de suporte, vendedor), que é o segmento forte do acervo e o recorte do Passo 5. "Visitante" da Vercel é reidentificado a cada dia, então 103 em 20 dias é teto.

**Funil, pelo banco:**

| etapa | desde 26/11 |
|---|---|
| buscaram ou clicaram | 18 (16 anônimos, 1 é o Pedro) |
| buscas | 33, todas de 09/12 em diante; 3 vazias (Propagandista/MG 2×, Enfermeiro auditor/SP) |
| clicaram em "ver vaga" | 11 pessoas, 45 cliques, **26 de uma pessoa só** |
| contas novas com e-mail | **2** |
| recebem o e-mail semanal | **0**: os 3 envios (30/11, 07/12, 15/12) foram só para o Pedro |
| alertas extras, candidaturas no Mapa | 0 |
| adaptações de CV | **0**. Total da vida: 3, todas na semana de 09/11 |

Retorno no histórico inteiro: 24 pessoas ativas, 3 voltaram em outro dia, 1 voltou 7+ dias depois. É piso: anônimo que limpa cookie vira outra pessoa.

- **O gargalo saiu da aquisição e foi para a captura de e-mail.** O Passo 5 usa o e-mail semanal como gatilho de retorno, e ele tem zero inscritos de fora. O atrito do achado 46 (perfil fica no anônimo quando a pessoa entra com e-mail) deixou de ser tolerável.
- **O diferencial declarado não está sendo testado.** Zero adaptação de fora em cinco semanas. Antes de mexer na qualidade da adaptação, saber se o visitante de `/vagas-de/...` vê o botão; exigir conta para adaptar pode ser o bloqueio.
- **IA já recomenda o site** (19 visitantes vindos de ChatGPT e Gemini). Depende só de as páginas seguirem abertas a robôs.
- **Ruído no dado de busca:** "minas-gerais" gravado como cidade (é estado); "Junior" como cargo devolve 100 vagas, conferir se o feed não vira "tudo".
- **Não decidido:** usar o tráfego orgânico como amostra do Passo 5 no lugar das dez pessoas recrutadas à mão. Muda o critério declarado; decisão do Pedro.
- **Não medido:** consultas e impressões no Google (Search Console não foi conferido); a Vercel não diz por que termo a pessoa chegou.

---

## As dez travas — decididas em 28/08/2026

Estavam paradas como "decisão não tomada" espalhadas pelo documento. Foram fechadas de uma vez; o que sobra de cada uma é execução, não escolha.

**1. O post do LinkedIn é fonte secundária. A base do feed é Gupy + LinkedIn Jobs.** O achado 27 deixa de ser bloqueador: se o Google indexa o post tarde, o produto não depende mais disso para entregar feed. A sonda de 1 crédito vira curiosidade, não caminho crítico. **O que isso custa está no cabeçalho e não deve ser suavizado:** sem o post e sem o Telegram, o produto é um agregador de ATS a mais.

**2. Telegram entra como medição, não como fonte.** Nada de código antes do número. Dez canais brasileiros por `t.me/s/<canal>`, e uma pergunta só: **qual fração das mensagens é vaga que a Gupy não tem.** Custo: uma tarde, zero real. Critério de morte declarado antes de medir — se a maioria for republicação de portal, o canal é eco, a hipótese morre e o produto assume que não tem diferencial de fonte.

> **MEDIDO EM 29/08 — achado 35. A hipótese sobreviveu, estreitada.** 10,8% das 739 mensagens são anúncio informal com cargo, com zero sobreposição de empresa com a Gupy, fluxo de ~15/dia e frescor de minutos. Mas 70 das 80 vêm de UM canal, os canais de tech são 100% robô republicando LinkedIn, e descobrir canal novo é curadoria manual — o mesmo limite que tirou o Google Alerts de fonte principal. **Serve não-tech local; não serve o perfil tech/São Paulo do acervo atual.** A decisão de adotar como fonte de produção não está tomada.

**3. Passo 4 antes do Passo 5, com critério de parada.** Melhorar o feed vem primeiro. Mas "melhorar" sem fim é como o passo não termina nunca, então o Passo 4 fecha quando as três valerem: `data_publicacao` real na maioria das linhas, zero duplicata no feed, Telegram medido. Fora dessas três, não mexe — vai para o Passo 5.

**4. Uma requisição por item, em `linkedin_job` e `linkedin_post`.** É a decisão que o achado 16 registrou como "à parte, não tomada": GET anônimo em página pública vira coleta de produção. Sem cookie, sem conta, sem endpoint interno — **não é a restrição 2**, que trata do LinkedIn autenticado. Resolve quatro pendências de uma vez: `data_publicacao` real (metatag `JobPosting`), empresa nos 28% sem, modelo nos 53% null, e o corpo do post que o título reescrito pelo Google esconde.

Duas condições que fazem parte da decisão:
- **Roda só na coleta, no Actions.** A regra crítica vale igual aqui: nada de fetch no caminho request-do-usuário, mesmo sendo gratuito. Latência de N requisições é motivo tão bom quanto custo.
- **Página caída não é página vazia** (a lição do achado 24). Falha de rede precisa ser distinguível de campo ausente, senão carimbamos "sem empresa" em cima de um soluço.

**5. A mesma vaga nunca aparece duas vezes no mesmo feed.** Vira requisito de **exibição**, não só de gravação: a garantia é dada na leitura do feed, mesmo que `jobs` tenha duas linhas. Colapsar linhas no banco é destrutivo e depende de acertar a chave; colapsar na exibição é reversível e resolve o sintoma que o usuário vê. A decisão 4 barateia esta — com empresa real extraída da página, a chave `empresa + cargo` para de quebrar nos 28% sem empresa, que é a causa de boa parte das duplicatas entre fontes (achado 7). A dedup semântica continua sendo o caso de fundo, para URLs diferentes da mesma vaga.

**6. Região metropolitana vira tabela determinística.** Sai do LLM. `cidade_slug` + tabela de municípios por RM, conjunto fechado como as 27 UFs. Fecha o achado 22: São Bernardo do Campo deixa de entrar ou sair do feed por sorteio.

**7. Visitante usa o produto sem login, com teto de buscas.** Mecanismo: **ligar Anonymous Sign-ins no Supabase**. Não é tela de login para visitante — é sessão invisível criada no primeiro acesso, que é exatamente o que o teto precisa para existir. As alternativas sem sessão são piores e ficam registradas: cookie o visitante limpa e volta, IP corta gente inocente atrás do NAT da operadora.

**8. O `intitle:` no bloco de posts fica como está.** Decorrência da 1: rotular à mão os 35 casos do achado 15 era trabalho para decidir o volume de uma fonte que acabou de ser rebaixada. Sai do caminho crítico.

**9. O gasto da Serper continua manual.** O último passo de `coletar-demanda.ts` segue sendo colar em `alvos.ts` na mão. São ~118 pares na vida inteira do saldo; automatizar antes da fila estar provada esvazia crédito sem ninguém notar.

**10. Mais de uma fonte é permitido — e fonte nova só entra depois de medida a sobreposição.** O schema aguenta (`fonte` já é coluna, dedup já é por chave). O que cada fonte cobra não é crédito: é normalizador próprio, modo de falha próprio e dedup contra todas as outras. **Volume que já temos não é ganho.** Risco específico de agregador: Jooble e Adzuna, que a restrição 3 autoriza, republicam vaga da Gupy — entrariam medindo redundância, não volume. ATS brasileiro direto tem chance maior de trazer acervo novo, mas nenhum foi verificado; é sonda de uma tarde, igual à do Telegram.

---

## Decisões de produto

- **Cargo adjacente conta como vaga relevante.** Product Owner entra numa busca por Product Manager. Como a ferramenta é multi-cargo, isso precisa virar regra de **família de cargo**, genérica — nunca uma lista de exceções por segmento, que viraria manutenção manual a cada cargo novo.
  **Implementado em `src/classificar/familia.ts` (24/08):** título decomposto em senioridade + função + domínio; mesma família = mesmo domínio + mesma classe de função. O léxico é de gramática de título de vaga (`manager` é gestão para qualquer cargo), não de segmento. Se acrescentar um cargo ao produto exigir editar o léxico, a regra está errada.

---

## Decisões de schema que não podem ser adiadas

1. **Chave de dedup desde a primeira linha:** `empresa + cargo normalizado` (`chaveDedupVaga` em `src/dedupe.ts`). Sem ela o feed mostra a mesma vaga duas vezes e parece quebrado.
   **Elevado em 28/08 (trava 5): "duas vezes no mesmo feed" é proibido, não indesejado.** A garantia passou a ser de exibição — o feed colapsa na leitura mesmo quando `jobs` tem duas linhas —, porque a chave de gravação depende da extração de cargo pelo LLM, que é instável (achado 11), e de empresa, que falta em 28% das linhas.
2. **Data de publicação separada da data de coleta,** com a **origem** da data junto (`gupy_snippet` | `metatag` | `desconhecida`). Guardar só "quando coletei" perde o frescor para sempre.
3. Guardar `fonte` (`linkedin_job` | `linkedin_post` | `ats_gupy`), para o feed poder facetar por origem.

---

## Métricas

**A métrica que importa não é vaga coletada.** É **clique em "ver vaga" por usuário por semana** e **retenção no dia 7**.

O que importa é **fluxo** (vagas novas por semana por segmento), não **estoque**. Com a janela de 7 dias, fluxo e estoque passam a ser a mesma coisa por construção — o feed é, por definição, só o fluxo da semana.

`collection_runs` grava uma linha por execução com quantos resultados eram inéditos.

Sempre distinguir **problema de produto** de **problema de infraestrutura**.

---

## Pendências abertas

As travas de decisão saíram desta lista em 28/08 e viraram a seção "As dez travas". O que sobrou aqui é trabalho, não escolha. **Ordenado pelo critério de parada do Passo 4 (trava 3): as três primeiras fecham o passo.**

- ~~**[fecha o Passo 4] Testar o Telegram**~~ — feito em 29/08 (achado 35) e **descartado em 19/10**.
- **InfoJobs em produção (20/10).** Restrição 3 ampliada; `src/fontes/infojobs.ts` + `scripts/coletar-infojobs.ts` (`npm run infojobs`), gravando pela mesma rota da Gupy (`gupy-cache.ts`, agora parametrizada por fonte). Só na coleta. `migrations/0008_infojobs.sql` **aplicada** (26/11: 10.940 linhas `portal_infojobs` em `jobs`). Michael Page e Robert Half passam nas mesmas condições e não foram medidos.
  - Primeira coleta seca, Auxiliar Administrativo/SP: 278 páginas, **43 servem**; 145 outra família, 49 fora da janela, **39 cortadas por local**. Hipótese não verificada: a busca do InfoJobs por "São Paulo" inclui a região metropolitana, e o portão corta Osasco, Guarulhos e afins — seria a trava 6 cobrando. Conferir as 39 antes de mexer. Medição do achado 37 dizia 94 porque não aplicava o portão de local.
  - Sem cron. Rodar à mão até haver uso.
- **Revisão da janela de 7 dias, 21/10 — recomendações guardadas, nada implementado.**
  - O filtro de 7 dias POR FONTE está bom onde há data: Gupy e InfoJobs ordenam por publicação (verificado em 21/10, inclusive no endpoint novo da Gupy). LinkedIn Jobs e posts não têm data — `qdr:w` filtra índice, não publicação (achado 19).
  - **O que quebra a janela é a falta de coleta contínua.** Em 21/10 o feed servia 79 de 373 linhas: todo o resto expirou porque nada coleta todo dia.
  - **(1) feito em 22/10:** `.github/workflows/coleta-diaria.yml` + `scripts/coleta-diaria.ts` (`npm run diaria`), cron às 04h de Brasília, pré-carga em `src/config/pre-carga.ts` (10 cargos × 5 capitais; 24 desde 08/12, com 14 de tech em português) + pares de `buscas` dos últimos 30 dias, demanda primeiro. Falha o job quando uma fonte cai na maioria das consultas — é o teste de saúde do achado 38. Primeira rodada da Gupy: 60 consultas, 0 falhas, **839 vagas novas em 1 minuto**; o feed foi de 79 para **938 linhas na janela, 100% com data real**. **O cron só dispara no branch padrão (`main`)**, que está atrás desde `f7136c7`.
  - **Recomendado, em ordem:** (1) agendamento diário no Actions para Gupy + InfoJobs nos pares que já tiveram demanda; (2) pré-carga antes de abrir ao público — cargos mais buscados × capitais, ~50 pares cabem numa madrugada; (3) Greenhouse coletado inteiro por empresa (cobre tech em qualquer busca, ~50 requisições/dia); (4) depois, par novo dispara coleta do InfoJobs em segundo plano, com aviso na tela. **(4) feito em 30/10:** a busca grava `pedidos_outra_fonte` (migration `0017_pedidos_outra_fonte.sql`, **aplicada** — conferido em 25/11: a tabela tem 24 pedidos) e dispara `outra-fonte.yml` pela API do GitHub; o Actions coleta o par e a tela mostra "Consultando outra fonte…" até terminar. A fonte não é nomeada no aviso, por decisão do Pedro. Se a coleta diária estiver rodando, o pedido vira `adiado`, para os dois juntos não passarem de 1 req/s ao InfoJobs. Precisa do secret `GITHUB_DISPATCH_TOKEN` no servidor do site.
  - **Decidido pelo Pedro em 22/10: o LinkedIn Jobs continua no feed**, mesmo sem data real (janela efetiva de até 14 dias para ele, dita no cartão como "vista em").
  - ~~Vagas "em Todo Brasil" do InfoJobs~~ — **decidido em 22/10: entram, só as de home office** (achado 39). `migrations/0009_contrato_e_pagina_html.sql` **aplicada** (26/11: `tipo_contrato` existe e 313 linhas têm origem `pagina_html`).
  - **Bug corrigido em 21/10 (`f6985be`):** busca do InfoJobs sem UF virava estadual (`sao-paulo`) ou nacional (`belo-horizonte`). As "39 cortadas por local" eram o estado inteiro, não região metropolitana.
  - **Buraco que nenhuma das quatro fecha:** tech fora das capitais.
- **Cargos abrangidos na landing (03/11).** Carrossel logo abaixo do hero + modal com a lista e a opção de sugerir cargo. Lista = pré-carga + `cargos_sugeridos` (migration `0014`, **aplicada em 03/11**). Sugerido entra na coleta diária (até 20 por noite, depois da pré-carga fixa) e **só aparece na lista pública depois que a Gupy achou vaga para ele** — o texto vem de qualquer visitante. Teto de 3 sugestões por pessoa por dia, na policy de insert. Primeira rodada: Garçom 1, Eletricista 2, Cozinheiro 6 vagas.
- **`migrations/0027_saldo_sem_public.sql` NÃO está aplicada (19/12).** Revisão de segurança: a 0002 tirou `execute` de `anon`/`authenticated` nas funções `reservar_saldo` e `devolver_saldo`, mas não de `PUBLIC`, de quem os dois herdam. Como são `security definer`, a chave pública zerava ou "devolvia" o saldo da Serper pelo PostgREST. Não testado contra produção. A conferência está no fim da migration. No mesmo dia, o firewall da Vercel devolveu 404 pelo conector mesmo depois de reconectar. O mais provável é que não haja regra própria e valha só o padrão; não conferido no painel.
- **Teste de saúde das fontes** (achado 38). A Gupy ficou em 404 por semanas sem ninguém saber. Uma consulta conhecida por fonte, rodando sozinha, falhando alto.
- **Trava 4 em xeque** (achado 38): medir ritmo e retentativa na página pública do LinkedIn antes de construir em cima dela.
- ~~**`migrations/0024_mapa_comparacoes.sql` não está aplicada**~~ — **aplicada pelo Pedro em 18/11**; `mapa_comparacoes` e `vaga_requisitos` respondem no PostgREST, junto com as três tabelas da 0023. A comparação ainda não rodou nenhuma vez (as duas tabelas estão vazias). A policy que entrou é a corrigida: conferida pelo Pedro em `pg_policies`, cita `is_anonymous`. A policy de leitura de `vaga_requisitos` foi corrigida na própria 0024 antes de aplicar: era `to authenticated using (true)`, e sessão anônima é `authenticated`, então qualquer um com a chave pública leria a tabela pelo PostgREST. Agora exclui `is_anonymous`, como o resto do Mapa.
- **Greenhouse como fonte** (achados 36 e 44): código pronto, `0022_greenhouse.sql` aplicada e gravando: **152 linhas em `jobs` com `fonte = ats_greenhouse` em 25/11**. Falta: medir a sobreposição com `jobs`, e só então descobrir mais slugs por SERP (gasta crédito que não renova).
- **InHire como 4º bloco da SERP — código pronto, NÃO medido (escrito em 30/10, isolado em 03/11).** Dork `site:inhire.app "<cargo>" "<cidade>"|"remoto"`, molde da Gupy herdado sem sonda própria; URL canônica `<empresa>.inhire.app/vagas/<id>`; página de carreira (`/vagas` sem id) cai como `pagina_de_listagem`; empresa sai do subdomínio. Migration `0016_inhire.sql` (era `0012`, colidia com o main) só abre o `check` de `fonte`. **O check já aceita `ats_inhire` nas duas tabelas** — testado em 25/11 com insert fadado a falhar: `ats_inhire` passa pelo check e para na chave duplicada, fonte inventada é recusada pelo check. Não dá para saber se foi a 0016 ou a 0022 (que recria a mesma constraint incluindo `ats_inhire`); o efeito é o mesmo. **Pendência antes de coletar:** medir o dork (volume, precisão, sobreposição com `jobs`, trava 10). Entrar em `BLOCOS` põe +2 consultas em todo alvo de `alvos.ts`, ~12% a mais por varredura, num saldo que não renova.
- **Currículo adaptado — construído e ligado em 03/11.** Decidido pelo Pedro: CV **salvo** com consentimento gravado e botão de apagar; **só conta com e-mail**; entrada por **texto colado ou PDF**, saída em **PDF** de uma coluna (legível por ATS); provedor **só o Groq** (`openai/gpt-oss-120b`) — o tier gratuito do Gemini pode usar o conteúdo enviado, então não há queda para ele. `src/curriculo/adaptar.ts` (prompt, validação, `verificarFidelidade`: empresa ou número fora do CV vira alerta na tela), `web/app/curriculo`, `web/app/adaptar/[id]`, `web/lib/adaptacao.ts`, migration `0015_curriculos_adaptados.sql` (aplicada no banco como `0013`, número que colidiu com o estruturador ao entrar no main). O arquivo é lido pelo MESMO leitor do medidor (`web/lib/curriculo.ts`, PDF e DOCX). Métrica: view `adaptacoes_conversao` (CV gerado → clique em `/ir` na mesma vaga). Só vaga com descrição ≥ 300 caracteres: 98,4% da janela em 03/11; o LinkedIn fica de fora.
  - **Ligado em 03/11:** migration aplicada, `GROQ_KEY` criada; fluxo logado exercitado pelo Pedro (PDF real, adaptação, PDF baixado).
  - **O Groq inventou na primeira rodada, e o alerta não viu.** CV fictício de marketing: o modelo acrescentou "monitorando ROI", "coordenando logística", "garantindo alinhamento com a identidade da marca" — atividade que o original não tinha —, e as checagens de empresa e número deram zero. Duas correções: o prompt proíbe acréscimo com exemplo, e `verificarFidelidade` ganhou o alerta `acrescimo` (3+ palavras de conteúdo ausentes do CV num item; heurística, acusa sinônimo agressivo também). Depois disso, **6 rodadas em 2 segmentos (marketing e enfermagem), 0 alertas**, itens fiéis, lacunas corretas (psiquiatria, Excel avançado).
  - **O custo disso: a adaptação fiel é modesta.** Os itens saem quase literais; o que muda é título, resumo, ordem e a lista de lacunas. O título varia a cada rodada (3 de 3 distintos, achado 11 de novo) e às vezes promete ("pronto para atuar em psiquiatria").
  - **A primeira adaptação real falhou, e o motivo é orçamento de tokens (03/11).** CV real de ~5 mil caracteres + vaga de 6 mil = prompt de 3.376 tokens; o raciocínio do `gpt-oss-120b` comeu o teto padrão de saída (3.072) e o JSON saiu cortado (`finish_reason: length`). Numa das rodadas o modo JSON **fechou as chaves e devolveu JSON válido sem formação nem habilidades** — teria passado na validação. Corrigido: `finish_reason: length` agora é erro em `ProvedorGroq` (vale para o classificador também), `reasoning_effort: low` e `max_completion_tokens: 4000`. Raciocínio caiu de ~1.200 para 114 tokens; 2 de 2 rodadas ok, idênticas, em 4 s.
  - **Capacidade: ~1 adaptação por minuto para o produto inteiro.** O Groq conta o teto de saída INTEIRO contra os 8.000 tokens/minuto do tier gratuito, não o que sai: uma chamada reserva ~7.400 (3.376 + 4.000). Serve para 10 pessoas que não adaptam ao mesmo tempo; não serve para lançamento. O usuário que bate no limite vê "IA no limite, tente em alguns minutos".
  - **O modelo copia nome de empresa com uma letra trocada, sempre (03/11).** CV real do Pedro: 3 de 4 empresas erradas, confirmado por ele na tela. Cargo e período saíam idênticos ao CV; só o nome próprio errava, cada um a distância de edição **1** de um trecho do CV. Não era a extração do PDF (nenhuma ligadura nem caractere invisível). Saída determinística, não de prompt: `corrigirNomes` troca empresa e cargo ausentes do CV pelo trecho do CV a até 1 letra (2 em nome ≥ 15 letras), na gravação e na leitura. 3 vagas, 3 de 3 com os mesmos 3 nomes errados antes, 0 alertas depois. **O erro é sistemático para esse CV** — a mesma troca nas 3 vagas —, então não é sorteio; outro CV pode errar diferente. `adaptacoes.alertas` grava o número DEPOIS da correção: a taxa de erro de cópia do modelo não fica registrada.
  - **Extensão do Chrome, 06/11 — construída, NÃO testada logada.** Pedido do Pedro: adaptar o CV enquanto olha a vaga em outro site. Decidido por ele: **a extensão não lê a página**; a pessoa cola a vaga, o CV é o salvo. Painel lateral em `extensao/` (MV3, sem permissão de aba, sem content script), rotas `web/app/api/extensao/*` com o cookie do site e conferência de `Origin` (`EXTENSAO_ID` fixa a extensão em produção), validação em `src/curriculo/vaga-colada.ts`. Migration `0018_adaptacao_vaga_colada.sql` (**aplicada** — `adaptacoes.origem` existe, conferido em 25/11): `adaptacoes.origem` (`feed` | `colada`), cargo, empresa e hash da vaga colada; o texto da vaga não é gravado; `adaptacoes_conversao` passa a contar só `feed`. Riscos ditos ao Pedro antes de construir: é o formato do Jobscan/Teal, ou seja, a commodity sem o encaixe; precisa de deploy para existir fora do computador dele; e a cota do Groq (~1 adaptação/min no produto inteiro) é a mesma. **A métrica que decide se a extensão ajuda ou esvazia o diferencial: a fração de `origem = 'colada'` entre as adaptações.** Se dominar, o feed não está segurando o uso.
    - **Loja, 06/11:** o Pedro pagou a conta de desenvolvedor (US$ 5). Prontos: `/privacidade` (política do site e da extensão; contato em `NEXT_PUBLIC_CONTATO_PRIVACIDADE`), `npm run extensao -- --site=...` (zip com `host_permissions` só de produção, `src/extensao/pacote.ts`), imagens e textos em `extensao/loja/`. **Bloqueado pelo deploy:** sem site em https, a extensão publicada não tem com quem falar. O GET da extensão para host em `host_permissions` chega SEM `Origin` (medido no Chrome do Pedro: 403); a API exige o cabeçalho `x-wagas-extensao`.
  - **Revisão antes do PDF, com chat de ajuste — construída em 16/11, NÃO testada logada.** Pedido do Pedro: a adaptação não gera PDF de cara; a pessoa lê, pede ajustes à IA em texto livre e confirma antes de baixar. Vale no site (`/adaptar/[id]`) e na extensão (que passou a mostrar o CV inteiro, não só título e resumo). `src/curriculo/corrigir.ts` (prompt, leitura, `fonteDaVerdade`), `corrigir`/`confirmar` em `web/lib/adaptacao.ts`, rotas `api/extensao/adaptacoes/[id]/corrigir` e `/confirmar`. Migration `0022_revisao_da_adaptacao.sql` (**aplicada em 16/11**, ver abaixo): tabela `adaptacao_correcoes` (uma linha por pedido, com o CV inteiro da versão nova) e `adaptacoes.confirmada_versao`. O PDF só sai da versão confirmada; ajuste depois da confirmação a desfaz. Teto próprio: `LIMITE_CORRECOES_DIARIO`, padrão 15 — cada ajuste é uma chamada inteira ao Groq.
    - **Decisão minha, a confirmar com o Pedro: o que a pessoa afirma no chat sobre si vale como fato** ("reduzi infecções em 40%" entra no CV, e os pedidos somam à fonte de `verificarFidelidade`, para não acusar de invenção o que ela acabou de dizer). O que a regra "não inventa" protege é o candidato contra a IA, não contra ele mesmo. A IA continua recusando "coloca uma porcentagem qualquer".
    - **Fumaça em 16/11, CV fictício de enfermagem, 6 chamadas:** remover experiência, acrescentar pós afirmada (tirando a lacuna) e recusar porcentagem inventada funcionaram, em 0,5–1,5 s, prompt de ~3,5 mil caracteres (a descrição da vaga não vai). A primeira versão do prompt recusava até o número que a pessoa afirmava e pedia "o dado concreto"; corrigido com exemplo. **Logo depois de recusar um "inventa uma porcentagem", o modelo também recusou o "40%" afirmado** — cauteloso pelo histórico. Defensável, mas é a fricção a olhar nos primeiros pedidos reais.
    - **A métrica que sai disso de graça:** `adaptacao_correcoes.pedido` é a lista do que as pessoas acham errado no que a IA entregou.
    - **Migration 0022 aplicada e fluxo testado pelo Pedro em 16/11.** No mesmo dia: o chat virou box flutuante (canto inferior direito no site, minimizável; faixa fixa no pé do painel da extensão) e entrou a **edição manual**: botão "Editar à mão" troca a prévia por formulário campo a campo (listas como uma linha por item). A edição é uma versão em `adaptacao_correcoes` com `provedor = 'manual'` e `pedido = ''`, sem IA e fora do teto de ajustes; o texto editado soma à fonte da verdade, então salvar endossa o CV inteiro e zera os alertas daquela versão. Rota da extensão: `api/extensao/adaptacoes/[id]/editar`.
    - **Compatibilidade com a extensão 0.1.0 (publicada):** ela baixa o PDF sem confirmar. O painel 0.2.0 manda `x-wagas-revisao`, e a rota de PDF da extensão só exige confirmação de quem manda o cabeçalho (`exigeConfirmacao` em `src/curriculo/vaga-colada.ts`); a 0.1.0 segue baixando como antes. **Tirar a exceção quando a 0.1.0 sumir** — até lá, quem chamar a API sem o cabeçalho pula a confirmação, o que só afeta o próprio CV da pessoa. Ordem de publicação: merge → deploy na Vercel → zip da 0.2.0 na loja.
  - **Não decidido:** retenção do CV de conta inativa (hoje fica até a pessoa apagar).
  - **Duas regras de privacidade para o mesmo dado.** O medidor e o estruturador mandam o currículo ao **Gemini gratuito** (efêmero, nada gravado); a adaptação manda só ao Groq, porque os termos do tier gratuito do Gemini permitem uso do conteúdo. Não decidido qual vale para o produto.
- **[fecha o Passo 4] Uma requisição por item na coleta** (trava 4). Fecha `data_publicacao`, empresa, modelo e corpo do post de uma vez. Só no Actions, nunca no request do usuário, e com falha de rede distinguível de campo ausente.
- ~~**[fecha o Passo 4] Garantir zero duplicata na exibição do feed** (trava 5)~~ — **feito em 23/10, achado 40.** Colapso na exibição em duas regras, dedup de gravação por id da fonte, autocura das vagas descartadas. A regra entre fontes não disparou em produção ainda.
- ~~**Ligar Anonymous Sign-ins no Supabase** (trava 7)~~ — **ligado** (conferido em 25/11, `anonymous_users: true`). Desde 25/11 a sessão nasce na Server Action, não no proxy (achado 46).
- **Região metropolitana determinística** (trava 6, achado 22). `cidade_slug` + tabela de municípios por RM.
- **Segunda fonte gratuita brasileira** (trava 10). A Gupy sustenta o caso de cargo novo sozinha, o que é risco de fonte única. Nenhum candidato foi verificado; a sonda mede **sobreposição com o acervo atual**, não volume.
- **Medir se post converte — mas só no Passo 5.** Posts são 19 de 248 itens (7,7%) com a MAIOR taxa de aprovação de todas as fontes (95%): quando aparece, é vaga boa. Cliques por usuário por semana não existem porque ainda não há usuário (o deploy existe desde 06/11). Com o post rebaixado (trava 1), essa medição deixou de ser urgente: ela decide se vale reinvestir na fonte, não se o produto entrega feed. `/ir/[id]` já grava o clique.
- **Fechar a conta do achado 27 custa 1 crédito** e continua sem ser feito. Repetir a sonda da frase exata do post e ver quando ele aparece no índice. Não é mais caminho crítico — é a diferença entre "o Google demora" e "o Google não indexa", que muda o que se escreve sobre a fonte, não o que se constrói.
- **Telemetria escreve durante o render** (achado 25). A janela de 60s remenda o dobro; a correção estrutural é tirar a escrita do render.
- ~~**Deploy da tela e SMTP próprio.**~~ **Feito em 06/11. Domínio e e-mail:**
  - **`www.wagas.com.br`** no projeto `wagas` da Vercel, HTTPS emitido; `wagas.com.br` redireciona 308 para o www. Domínio no Registro.br, DNS no **modo avançado** (servidores `a.sec.dns.br`/`c.sec.dns.br`): A `216.198.79.1` e `64.29.17.1` na raiz, CNAME `www` para a Vercel.
  - **Envio: Resend** (região sa-east-1) como SMTP próprio do Supabase Auth, remetente `login@wagas.com.br`. Registros `resend._domainkey`, CNAME `send` e `rsend`, `_dmarc` com `p=none`. **Teto do plano gratuito: 100 e-mails por dia** — sobra para dez pessoas; se o link mágico parar de chegar, olhar os logs do Resend primeiro.
  - **Recebimento: ImprovMX**, MX `mx1`/`mx2` + SPF na raiz, encaminhando para o Gmail do Pedro. O plano gratuito não envia.
  - Site URL e Redirect URLs do Supabase apontam para `https://www.wagas.com.br`.
  - Cloudflare Email Routing (previsto na arquitetura para a ingestão por e-mail) exigiria mover os nameservers para a Cloudflare e refazer a zona. Fica para quando a ingestão for construída.
- **`data_publicacao` continua null na prática,** e enquanto isso a janela de 7 dias é uma janela de até 14. O fix da regex da Gupy recupera 9 de 57 na próxima coleta; o LinkedIn não tem sinal na SERP (achado 19), mas tem na página (trava 4).
- **58% das vagas sem modelo de trabalho,** e a leitura determinística recuperou 0 (achado 20). Sem modelo, a vaga não entra no balde remoto do feed. Resolvido pela trava 4.
- **30% das vagas gravadas ficaram sem empresa** e aparecem como `"não identificada"`. Ruim de mostrar no feed e impede dedup entre fontes. Resolvido pela trava 4.
- **`GROQ_KEY` existe desde 03/11, só no `web/.env.local`** (currículo adaptado). O `classificador.yml` continua sem ela no Actions: sem reserva quando a cota diária do Gemini estourar. O `llama-3.3-70b-versatile` continua em produção no Groq (conferido em 03/11), mas nunca foi exercitado pelo classificador.
- **Repetir o harness três vezes antes de citar 95% como número.** Duas rodadas idênticas deram conjuntos diferentes de falso negativo, com `temperature: 0`.
- **Recoletar guardando o snippet no golden set.** Hoje ele só tem título e URL, e sem snippet o bloco de posts não é avaliável — 23 dos 49 casos de post estão `indeterminado`.
- **A dedup de cargo por chave continua frágil,** porque a chave depende da extração de cargo pelo LLM, que varia entre rodadas (achado 11). A trava 5 tirou o sintoma do feed; a causa segue lá, e reaparece em qualquer lugar que use `chaveDedupVaga` para outra coisa que não exibição.
- **Classificar cargo que não seja Product Manager.** A única rodada de produção foi 100% PM. Roda o coletor nos outros alvos (~84 créditos) e classifica de novo.
- **Desenho dos tiers** (precisão × quantidade × preço). Base de custo: ~16 créditos por par cargo×cidade. Continua bloqueado por não haver dado de retenção.
- **Saldo da Serper é finito.** 2.500 créditos, sem renovação, validade de **6 meses** (vence por volta de 22/02/2027). Consumidos até 30/10: 426 (restam 2.074). Uma rodada completa custa ~84.
- **A coleta não roda em cron, por decisão do Pedro (24/08).** Coletar todo dia sem front-end lendo o banco seria gastar saldo para ninguém. O `schedule` está comentado no workflow. Religar quando o Passo 4 existir — ou antes disso, se for medir fluxo semanal.
- **Sem cron, o Supabase pausa por ociosidade.** O plano free suspende projeto sem atividade. Depois de algumas semanas parado, a primeira coleta vai falhar na conexão até despausar pelo dashboard. Não é bug do coletor.

---

## Roadmap

| Passo | Estado |
|---|---|
| 1 — Validação manual com Google Dorks | ✅ concluído (com correção sobre filtro de data) |
| 2 — Coletor | ✅ **pronto, rodando sob demanda.** Repo em github.com/OrdepPedro/wagas (privado). Sem cron: o saldo da Serper não renova e não há front-end lendo o banco ainda |
| 3 — Classificador com harness de avaliação | ✅ **pronto e medido.** Pipeline completo com precisão 100% e recall 95% sobre 120 casos rotulados. Roda sob demanda pelo Actions |
| 4 — Feed mínimo (Next.js + Supabase Auth) | 🔨 **no ar em www.wagas.com.br desde 06/11.** Migrations 0004–0007, `web/` com Auth por link mágico, busca de qualquer cargo pela API pública da Gupy, toggle Só Remoto, teto diário, clique em `/ir/[id]` e fila de coleta paga |
| 5 — Teste com 10 usuários reais, com e-mail semanal como gatilho de retorno | 🔨 **redefinido em 25/11** (achado 46). Ingestão por e-mail saiu. E-mail semanal ligado: `0025` aplicada, `RESEND_KEY` criado e disparo manual testado em 25/11. Falta recrutar. Em 15/12, zero inscritos de fora no e-mail, com ~100 visitantes orgânicos em 20 dias (achado 49) |

**O Passo 4 fecha com três condições, e só com elas** (trava 3, 28/08): `data_publicacao` real na maioria das linhas, zero duplicata no feed, Telegram medido. Melhoria fora dessas três é o Passo 4 não terminando nunca — o resto vai para o Passo 5.

**Telegram medido em 29/08** (achado 35) — a terceira condição está cumprida. Faltam as duas de dado.

**As três cumpridas em 23/10:** data real em 100% das vagas da janela (938 de 938 em 22/10, pela coleta diária de Gupy + InfoJobs); zero duplicata no feed (achado 40); Telegram medido. **O Passo 4 fecha quando este trabalho chegar ao `main`.**

**Passo 5 redefinido em 25/11.** A definição antiga ("ingestão por e-mail e teste com 10 usuários") era de antes da virada de 19/10: ingestão por e-mail servia a alerta de vaga e post de recrutador, que saíram do diferencial. Saiu. O Passo 5 agora é:

1. **Dez pessoas recrutadas fora da bolha tech**, de segmentos variados. O acervo é forte em não-tech (Gupy + InfoJobs) e o público de 10/11 foi quase todo dev remoto, que mede o ponto fraco.
2. **Com o e-mail semanal ligado.** Sem gatilho de retorno, retenção no dia 7 mede se a pessoa lembrou que o site existe.
3. **Critério declarado antes de começar:** das dez, quantas clicam em vaga na SEGUNDA semana (`cliques` + `cliques_email`), e quantas adaptam CV e clicam na mesma vaga (`adaptacoes_conversao`). Envio com clique sobre envio sai de `email_conversao`. Se der zero de novo, a hipótese do encaixe perde força — e isso é resultado, não falha do teste.

**Não ajude o Pedro a pular etapas.**

---

## Como trabalhar com o Pedro

- **Português do Brasil, prosa direta, sem preâmbulo.**
- É PM com background em UX Writing e Product Design. Assuma vocabulário de produto e de tecnologia; não explique o básico.
- Priorize por **impacto na validação da hipótese**, não por elegância técnica.
- Quando ele trouxer dados, **analise como cético, não como parceiro entusiasmado**. Aponte o que contradiz a hipótese antes do que a confirma.
- Se ele estiver ampliando escopo antes de validar o passo anterior, diga isso.
- Exija números. "Foi bom" não é medição — peça contagem, precisão e duplicação.
- **Calibre o ceticismo ao contexto.** O padrão é MVP, onde o objetivo é aprendizado barato. Não confunda "não é ótimo ainda" com "não deve existir".
- Quando ele contestar uma leitura sua e tiver razão, conceda de forma explícita e diga o que você errou.
- **Verifique premissa antes de afirmar.** Esta sessão queimou tempo dele em quatro tentativas contra uma API descontinuada porque a hipótese "é erro de configuração" não foi checada contra a possibilidade mais simples. Erro repetido com a mesma mensagem é sinal de premissa errada, não de configuração.
- **Não invente variante de dork.** Acrescentar um termo a um dork validado invalida a precisão medida. Se mudar, meça de novo.
