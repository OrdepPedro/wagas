// Medição do Passo 5: o grupo de dez pessoas recrutadas, e só ele.
//
// As views `adaptacoes_conversao` e `email_conversao` somam todo mundo, e o
// banco tem o uso de teste do Pedro e o público tech de 10/11 misturados.
// Aqui cada pessoa é medida a partir da SUA entrada, em semanas relativas:
// semana 1 = dias 0 a 6 depois de entrar, semana 2 = dias 7 a 13.
//
// O critério foi declarado no CLAUDE.md antes do primeiro participante:
//   1. das dez, quantas clicam em vaga na SEGUNDA semana (site ou e-mail);
//   2. quantas adaptam o CV e clicam na mesma vaga;
//   3. envios do e-mail semanal com clique, sobre envios.
// Quem ainda não completou a semana 2 fica fora do denominador do item 1, e
// o relatório diz quantos são: zero clique em semana que não acabou não é zero.

export const DIA_MS = 86_400_000;
export const SEMANA_MS = 7 * DIA_MS;

export interface Participante {
  email: string;
  /** Quando a pessoa entrou no teste. Sem ela, vale a criação da conta. */
  entrada?: string;
  segmento?: string;
  cidade?: string;
}

export interface Uso {
  buscas: Array<{ user_id: string; criado_em: string; resultados: number }>;
  cliques: Array<{ user_id: string; job_id: number; criado_em: string }>;
  envios: Array<{ id: string; user_id: string | null; enviado_em: string }>;
  cliquesEmail: Array<{ envio_id: string; job_id: number; criado_em: string }>;
  adaptacoes: Array<{ user_id: string | null; job_id: number | null; criado_em: string; ok: boolean; origem: string }>;
  alertas: Array<{ user_id: string; ativo: boolean }>;
}

export interface Semana {
  buscas: number;
  buscasVazias: number;
  cliquesSite: number;
  cliquesEmail: number;
  emailsRecebidos: number;
  adaptacoes: number;
  diasAtivos: number;
}

export interface MedidaDaPessoa {
  email: string;
  segmento: string | null;
  cidade: string | null;
  userId: string | null;
  entrada: string | null;
  /** Semanas completas desde a entrada (0 = ainda na primeira). */
  semanasCompletas: number;
  alertaAtivo: boolean;
  semanas: Semana[];
  /** Adaptações de vaga do feed seguidas de clique na mesma vaga. */
  adaptouEClicou: number;
  adaptacoesColadas: number;
}

export interface Resumo {
  participantes: number;
  semConta: number;
  /** Os que já completaram a semana 2: o denominador do critério 1. */
  comSemana2Completa: number;
  clicaramNaSemana2: number;
  adaptaramEClicaram: number;
  envios: number;
  enviosComClique: number;
}

function semanaVazia(): Semana {
  return { buscas: 0, buscasVazias: 0, cliquesSite: 0, cliquesEmail: 0, emailsRecebidos: 0, adaptacoes: 0, diasAtivos: 0 };
}

/** Índice da semana relativa (0 = semana 1), ou null se antes da entrada. */
export function semanaDe(quando: string, entrada: Date): number | null {
  const t = new Date(quando).getTime();
  if (Number.isNaN(t) || t < entrada.getTime()) return null;
  return Math.floor((t - entrada.getTime()) / SEMANA_MS);
}

export function medirPessoa(
  p: Participante,
  userId: string | null,
  criadaEm: string | null,
  uso: Uso,
  agora: Date,
  numSemanas = 4,
): MedidaDaPessoa {
  const base = {
    email: p.email, segmento: p.segmento ?? null, cidade: p.cidade ?? null, userId,
  };
  const entradaTxt = p.entrada ?? criadaEm;
  const entrada = entradaTxt ? new Date(entradaTxt) : null;
  if (!userId || !entrada || Number.isNaN(entrada.getTime())) {
    return {
      ...base, entrada: null, semanasCompletas: 0, alertaAtivo: false,
      semanas: Array.from({ length: numSemanas }, semanaVazia), adaptouEClicou: 0, adaptacoesColadas: 0,
    };
  }

  const semanas = Array.from({ length: numSemanas }, semanaVazia);
  const dias = semanas.map(() => new Set<string>());
  const marcar = (quando: string, f: (s: Semana) => void, ativo = true) => {
    const i = semanaDe(quando, entrada);
    if (i === null || i >= numSemanas) return;
    f(semanas[i]!);
    if (ativo) dias[i]!.add(quando.slice(0, 10));
  };

  for (const b of uso.buscas) {
    if (b.user_id !== userId) continue;
    marcar(b.criado_em, (s) => { s.buscas++; if (b.resultados === 0) s.buscasVazias++; });
  }
  for (const c of uso.cliques) {
    if (c.user_id === userId) marcar(c.criado_em, (s) => s.cliquesSite++);
  }
  const meusEnvios = new Set(uso.envios.filter((e) => e.user_id === userId).map((e) => e.id));
  for (const e of uso.envios) {
    if (e.user_id === userId) marcar(e.enviado_em, (s) => s.emailsRecebidos++, false);
  }
  for (const c of uso.cliquesEmail) {
    if (meusEnvios.has(c.envio_id)) marcar(c.criado_em, (s) => s.cliquesEmail++);
  }

  let adaptouEClicou = 0;
  let adaptacoesColadas = 0;
  for (const a of uso.adaptacoes) {
    if (a.user_id !== userId || !a.ok) continue;
    if ((semanaDe(a.criado_em, entrada) ?? -1) < 0) continue;
    marcar(a.criado_em, (s) => s.adaptacoes++);
    if (a.origem === 'colada') { adaptacoesColadas++; continue; }
    // Mesma regra da view `adaptacoes_conversao`: clique na mesma vaga, depois.
    const t = new Date(a.criado_em).getTime();
    const foi = uso.cliques.some(
      (c) => c.user_id === userId && c.job_id === a.job_id && new Date(c.criado_em).getTime() >= t,
    );
    if (foi) adaptouEClicou++;
  }

  semanas.forEach((s, i) => { s.diasAtivos = dias[i]!.size; });

  return {
    ...base,
    entrada: entrada.toISOString(),
    semanasCompletas: Math.max(0, Math.floor((agora.getTime() - entrada.getTime()) / SEMANA_MS)),
    alertaAtivo: uso.alertas.some((a) => a.user_id === userId && a.ativo),
    semanas,
    adaptouEClicou,
    adaptacoesColadas,
  };
}

export function resumir(medidas: MedidaDaPessoa[], uso: Uso): Resumo {
  const comConta = medidas.filter((m) => m.userId);
  const completas = comConta.filter((m) => m.semanasCompletas >= 2);
  const ids = new Set(comConta.map((m) => m.userId!));
  const envios = uso.envios.filter((e) => e.user_id && ids.has(e.user_id));
  const clicados = new Set(uso.cliquesEmail.map((c) => c.envio_id));
  return {
    participantes: medidas.length,
    semConta: medidas.length - comConta.length,
    comSemana2Completa: completas.length,
    clicaramNaSemana2: completas.filter((m) => {
      const s = m.semanas[1];
      return !!s && s.cliquesSite + s.cliquesEmail > 0;
    }).length,
    adaptaramEClicaram: comConta.filter((m) => m.adaptouEClicou > 0).length,
    envios: envios.length,
    enviosComClique: envios.filter((e) => clicados.has(e.id)).length,
  };
}

/** Lê a lista de participantes, recusando o que viraria medida errada em silêncio. */
export function lerParticipantes(json: unknown): Participante[] {
  if (!Array.isArray(json)) throw new Error('o arquivo de participantes deve ser uma lista');
  const vistos = new Set<string>();
  return json.map((x, i) => {
    const p = x as Partial<Participante>;
    const email = typeof p?.email === 'string' ? p.email.trim().toLowerCase() : '';
    if (!email.includes('@')) throw new Error(`participante ${i + 1}: e-mail ausente ou inválido`);
    if (vistos.has(email)) throw new Error(`participante ${i + 1}: e-mail repetido (${email})`);
    vistos.add(email);
    if (p.entrada !== undefined && Number.isNaN(new Date(p.entrada).getTime())) {
      throw new Error(`participante ${i + 1}: data de entrada ilegível (${p.entrada})`);
    }
    return {
      email,
      ...(p.entrada ? { entrada: p.entrada } : {}),
      ...(p.segmento ? { segmento: p.segmento } : {}),
      ...(p.cidade ? { cidade: p.cidade } : {}),
    };
  });
}
