// Relatório do Passo 5: as dez pessoas recrutadas, e só elas.
//
//   npm run passo5                                  lê passo5-participantes.json
//   npm run passo5 -- --participantes=outro.json
//   npm run passo5 -- --json                        imprime o relatório em JSON
//
// O arquivo de participantes tem e-mail de gente real: fica fora do git
// (.gitignore). O formato está em passo5-participantes.exemplo.json.
//
// Só lê o banco, com a chave secreta (as tabelas de uso não abrem pela RLS).
// O critério e as regras de contagem estão em src/passo5/medir.ts.

import { readFileSync } from 'node:fs';
import { carregarConfigClassificador } from '../src/config/env.ts';
import { SupabaseRest } from '../src/db/supabase.ts';
import { lerParticipantes, medirPessoa, resumir, type MedidaDaPessoa, type Uso } from '../src/passo5/medir.ts';

const args = process.argv.slice(2);
const ARQUIVO = args.find((a) => a.startsWith('--participantes='))?.slice('--participantes='.length)
  ?? 'passo5-participantes.json';
const JSON_SAIDA = args.includes('--json');
const SEMANAS = 4;

let participantes;
try {
  participantes = lerParticipantes(JSON.parse(readFileSync(ARQUIVO, 'utf8')));
} catch (erro) {
  console.error(`Não deu para ler ${ARQUIVO}: ${(erro as Error).message}`);
  console.error('Copie passo5-participantes.exemplo.json para passo5-participantes.json e preencha.');
  process.exit(1);
}

const config = carregarConfigClassificador({ precisaDb: true });
const db = new SupabaseRest(config.supabaseUrl, config.supabaseServiceKey);

// E-mail → conta. A API de admin pagina; a base tem ~1.000 contas anônimas
// (achado 46), então a leitura percorre as páginas até achar todo mundo.
interface Conta { id: string; email?: string | null; created_at: string; is_anonymous?: boolean }
async function contasPorEmail(emails: Set<string>): Promise<Map<string, Conta>> {
  const achadas = new Map<string, Conta>();
  for (let pagina = 1; achadas.size < emails.size; pagina++) {
    const r = await fetch(`${config.supabaseUrl}/auth/v1/admin/users?page=${pagina}&per_page=1000`, {
      headers: { apikey: config.supabaseServiceKey, authorization: `Bearer ${config.supabaseServiceKey}` },
    });
    if (!r.ok) throw new Error(`admin/users ${r.status}: ${(await r.text()).slice(0, 200)}`);
    const { users } = (await r.json()) as { users: Conta[] };
    for (const u of users) {
      const e = u.email?.trim().toLowerCase();
      if (e && emails.has(e) && !u.is_anonymous) achadas.set(e, u);
    }
    if (users.length < 1000) break;
  }
  return achadas;
}

const contas = await contasPorEmail(new Set(participantes.map((p) => p.email)));
const ids = [...contas.values()].map((c) => c.id);
const filtro = `user_id=in.(${ids.join(',')})`;

let uso: Uso = { buscas: [], cliques: [], envios: [], cliquesEmail: [], adaptacoes: [], alertas: [] };
if (ids.length) {
  const [buscas, cliques, envios, adaptacoes, alertas] = await Promise.all([
    db.selectTodos<Uso['buscas'][number]>('buscas', `select=user_id,criado_em,resultados&${filtro}&order=id`),
    db.selectTodos<Uso['cliques'][number]>('cliques', `select=user_id,job_id,criado_em&${filtro}&order=id`),
    db.selectTodos<Uso['envios'][number]>('envios_email', `select=id,user_id,enviado_em&${filtro}&order=id`),
    db.selectTodos<Uso['adaptacoes'][number]>('adaptacoes', `select=user_id,job_id,criado_em,ok,origem&${filtro}&order=id`),
    db.select<Uso['alertas'][number]>('alertas_email', `select=user_id,ativo&${filtro}`),
  ]);
  const envioIds = envios.map((e) => e.id);
  const cliquesEmail = envioIds.length
    ? await db.selectTodos<Uso['cliquesEmail'][number]>(
      'cliques_email', `select=envio_id,job_id,criado_em&envio_id=in.(${envioIds.join(',')})&order=id`)
    : [];
  uso = { buscas, cliques, envios, cliquesEmail, adaptacoes, alertas };
}

const agora = new Date();
const medidas: MedidaDaPessoa[] = participantes.map((p) => {
  const c = contas.get(p.email);
  return medirPessoa(p, c?.id ?? null, c?.created_at ?? null, uso, agora, SEMANAS);
});
const resumo = resumir(medidas, uso);

if (JSON_SAIDA) {
  // Sem e-mail na saída JSON: ela costuma ir parar em arquivo versionado.
  console.log(JSON.stringify({ geradoEm: agora.toISOString(), resumo, pessoas: medidas.map(({ email: _, userId: __, ...m }, i) => ({ participante: i + 1, ...m })) }, null, 2));
  process.exit(0);
}

const pct = (a: number, b: number) => (b ? `${Math.round((100 * a) / b)}%` : '—');
const dia = (iso: string | null) => (iso ? iso.slice(0, 10) : '—');

console.log(`Passo 5 — ${agora.toISOString().slice(0, 16).replace('T', ' ')} UTC\n`);
console.log('Critério declarado antes do teste:');
console.log(`  1. clicaram em vaga na 2ª semana:  ${resumo.clicaramNaSemana2} de ${resumo.comSemana2Completa}`
  + ` que já completaram a 2ª semana (${pct(resumo.clicaramNaSemana2, resumo.comSemana2Completa)})`);
console.log(`  2. adaptaram CV e clicaram na mesma vaga:  ${resumo.adaptaramEClicaram} de ${resumo.participantes - resumo.semConta}`);
console.log(`  3. e-mails semanais com clique:  ${resumo.enviosComClique} de ${resumo.envios} (${pct(resumo.enviosComClique, resumo.envios)})`);
const ainda = resumo.participantes - resumo.semConta - resumo.comSemana2Completa;
if (ainda > 0) console.log(`  ${ainda} ainda não completaram a 2ª semana: fora do denominador do item 1.`);
if (resumo.semConta > 0) console.log(`  ${resumo.semConta} sem conta com e-mail: não entraram ou entraram com outro endereço.`);

console.log('\nPor pessoa (S1..S4 = semanas desde a entrada; b busca, c clique no site, e clique no e-mail, a CV adaptado):');
medidas.forEach((m, i) => {
  const rotulo = `#${String(i + 1).padStart(2)} ${(m.segmento ?? '').padEnd(14).slice(0, 14)} ${(m.cidade ?? '').padEnd(14).slice(0, 14)}`;
  if (!m.userId) { console.log(`${rotulo}  sem conta  (${m.email})`); return; }
  const semanas = m.semanas
    .map((s, j) => (j > m.semanasCompletas ? '   —   ' : `${s.buscas}b ${s.cliquesSite}c ${s.cliquesEmail}e ${s.adaptacoes}a`).padEnd(13))
    .join(' ');
  const extra = [
    m.alertaAtivo ? 'e-mail ligado' : 'e-mail DESLIGADO',
    m.adaptouEClicou ? `adaptou+clicou ${m.adaptouEClicou}` : '',
    m.adaptacoesColadas ? `coladas ${m.adaptacoesColadas}` : '',
  ].filter(Boolean).join(', ');
  console.log(`${rotulo}  entrou ${dia(m.entrada)}  ${semanas} ${extra}`);
});
