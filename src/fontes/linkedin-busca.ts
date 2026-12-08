/**
 * Descoberta de vaga do LinkedIn pela página PÚBLICA de busca, sem a Serper.
 *
 * Exceção ao robots.txt decidida pelo Pedro em 27/11, a segunda depois da de
 * `/jobs/view` (27/10). Mesmas condições: GET anônimo, sem cookie e sem conta
 * (restrição 2 intacta); só na coleta, nunca no request do usuário; 20 s entre
 * requisições.
 *
 * O que NÃO é, e não pode virar: a API `/jobs-guest/jobs/api/...` que a própria
 * página chama para rolar a lista. É endpoint interno, que a restrição 2 veta.
 * O ATS Resume Optimizer usa essa API, com user-agent de Chrome e 2–5 s de
 * intervalo (achado 47). Aqui só entra o HTML que um visitante recebe ao abrir
 * `linkedin.com/jobs/search?...`, e por isso a lista para no primeiro lote (60
 * cartões, medido em 27/11): o resto só vem pela API.
 *
 * User-agent honesto, com o endereço do site. Medido em 27/11: a página
 * entrega os mesmos 60 cartões para ele e para um user-agent de Chrome.
 *
 * Contra a rota da Serper, o cartão traz o que lá faltava: empresa (31% sem,
 * achado 42) e a data de publicação (só com uma segunda requisição por vaga,
 * achado 41). Não traz descrição: para o currículo adaptado, o LinkedIn
 * continua fonte de segunda classe.
 *
 * A data do cartão (`job-search-card__listdate`) é DESTA vaga. O `<time>` que o
 * achado 41 recusou era da lateral da página de uma vaga, que é outra coisa.
 */
import { cargoBateNoTitulo } from '../classificar/familia.ts';
import { modeloDoTexto, normalizarLocal, type Modelo } from '../normalize/local.ts';
import { decodificarEntidades } from '../normalize/texto.ts';
import type { VagaDaGupy } from './gupy.ts';

export const USER_AGENT = 'wagas-coletor/0.1 (+https://www.wagas.com.br)';
/**
 * A busca raciona mais que `/jobs/view` (0 de 111 com 429 a 20 s, achados 41 e
 * 42). Medido em 27/11: 9 GETs em ~6 min, quase todos a 20 s → 429 no nono.
 * Depois de 5 min de pausa, 12 a 45 s → 3 com 429 nos primeiros 4 minutos e 7
 * seguidos com 200. O bloqueio dura mais de 5 min, e 45 s deixa recuperar.
 */
export const INTERVALO_MS = 45_000;
/** Depois de um 429, uma retentativa só, e bem depois. */
export const ESPERA_APOS_429_MS = 120_000;
/** Quantos cartões a página entrega sem a API interna. Lista cheia = a busca tinha mais. */
export const CARTOES_POR_PAGINA = 60;
const JANELA_DIAS = 7;

export interface CartaoLinkedin {
  id: string;
  titulo: string;
  empresa: string;
  localizacao: string | null;
  /** `AAAA-MM-DD`, como o atributo `datetime` do cartão. */
  data: string | null;
}

const limpar = (s: string | undefined): string =>
  decodificarEntidades((s ?? '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

/**
 * Os cartões da lista de resultados. `null` quando a página não tem a lista:
 * tela de login, bloqueio ou layout novo. Lista vazia é busca sem resultado, e
 * as duas coisas não podem se confundir (lição do achado 24).
 */
export function cartoesDaBusca(html: string): CartaoLinkedin[] | null {
  const temLista = /class="jobs-search__results-list/.test(html) || /data-entity-urn="urn:li:jobPosting:/.test(html);
  if (!temLista) return /no-results|jobs-search-no-results/.test(html) ? [] : null;

  const cartoes: CartaoLinkedin[] = [];
  const vistos = new Set<string>();
  const blocos = html.split(/data-entity-urn="urn:li:jobPosting:/).slice(1);
  for (const bloco of blocos) {
    const id = /^(\d+)"/.exec(bloco)?.[1];
    if (!id || vistos.has(id)) continue;
    // O cartão termina no próximo `</li>`: nada depois dele é desta vaga.
    const corpo = bloco.slice(0, bloco.indexOf('</li>') >= 0 ? bloco.indexOf('</li>') : undefined);
    const titulo = limpar(/class="base-search-card__title[^"]*"[^>]*>([\s\S]*?)<\/h3>/.exec(corpo)?.[1]);
    if (titulo === '') continue;
    vistos.add(id);
    const localizacao = limpar(/class="job-search-card__location[^"]*"[^>]*>([\s\S]*?)<\/span>/.exec(corpo)?.[1]);
    cartoes.push({
      id,
      titulo,
      empresa: limpar(/class="base-search-card__subtitle[^"]*"[^>]*>([\s\S]*?)<\/h4>/.exec(corpo)?.[1]),
      localizacao: localizacao === '' ? null : localizacao,
      data: /class="job-search-card__listdate[^"]*"\s+datetime="(\d{4}-\d{2}-\d{2})"/.exec(corpo)?.[1] ?? null,
    });
  }
  return cartoes;
}

export interface PedidoDeBusca {
  cargo: string;
  /** Null com `soRemoto`: a busca é o Brasil inteiro. */
  cidade: string | null;
  uf: string | null;
  soRemoto: boolean;
}

/**
 * O país pelo id, não pelo nome. Medido em 27/11: `location=Brasil&f_WT=2` sem
 * `geoId` devolveu 60 vagas remotas, TODAS dos Estados Unidos; com o `geoId`,
 * 60 de 60 no Brasil. A busca por cidade pelo texto ("São Paulo, SP, Brasil")
 * veio certa sem ele.
 */
export const GEO_ID_BRASIL = '106057199';

/** `f_TPR=r604800` = última semana; `f_WT=2` = remoto. Os dois são filtros da própria página. */
export function urlDeBusca(p: PedidoDeBusca): string {
  const local = p.soRemoto || !p.cidade ? 'Brasil' : [p.cidade, p.uf, 'Brasil'].filter(Boolean).join(', ');
  const params = new URLSearchParams({ keywords: p.cargo, location: local, f_TPR: 'r604800' });
  if (p.soRemoto || !p.cidade) params.set('geoId', GEO_ID_BRASIL);
  if (p.soRemoto) params.set('f_WT', '2');
  return `https://www.linkedin.com/jobs/search?${params.toString()}`;
}

/** A data do cartão é só o dia: meio-dia de Brasília, como no InfoJobs (achado 39). */
function dataIso(dia: string): string {
  return `${dia}T15:00:00.000Z`;
}

export interface ResultadoDaBusca {
  vagas: VagaDaGupy[];
  /** Cartões lidos na página. */
  vistos: number;
  /** A página veio cheia: havia mais vagas do que ela mostra sem a API interna. */
  saturou: boolean;
  cortadasPorFamilia: number;
  cortadasPorData: number;
  cortadasPorLocal: number;
  /** Veio da busca remota, mas o cartão tinha cidade e o título não dizia "remoto": não foi marcada remota. */
  remotoNaoConfirmado: number;
  falhou: boolean;
  motivo?: string;
  /** HTTP 429: o LinkedIn pediu para ir mais devagar. Quem chama decide se repete. */
  limitado?: boolean;
}

/**
 * Os cartões viram vagas na forma que `gravarNoCache` espera.
 *
 * A busca do LinkedIn é frouxa ("Analista de BI" para "Analista de Dados"),
 * então o cargo passa pela mesma regra de família que a Gupy e o InfoJobs usam.
 * Sem data no cartão a vaga sai: o feed não tem como saber se ela está na janela.
 */
export function vagasDosCartoes(cartoes: CartaoLinkedin[], p: PedidoDeBusca, agora: Date) {
  const corte = new Date(agora.getTime() - JANELA_DIAS * 864e5).toISOString().slice(0, 10);
  const vagas: VagaDaGupy[] = [];
  let remotoNaoConfirmado = 0;
  let cortadasPorFamilia = 0;
  let cortadasPorData = 0;
  let cortadasPorLocal = 0;
  for (const c of cartoes) {
    if (!cargoBateNoTitulo(p.cargo, c.titulo).bate) { cortadasPorFamilia++; continue; }
    if (!c.data || c.data < corte) { cortadasPorData++; continue; }
    const local = normalizarLocal(c.localizacao);
    // Segunda trava do país, para o dia em que o `geoId` ou o texto da cidade
    // falharem: vaga confirmada fora do Brasil não entra. Desconhecido entra,
    // como no feed (`pais_br IS NOT FALSE`).
    if (local.paisBr === false) { cortadasPorLocal++; continue; }
    // O filtro remoto da página (`f_WT=2`) não basta para marcar a vaga como
    // remota. Medido em 27/11: a busca remota de Vendedor trouxe "Vendedor de
    // autos | Taguatinga" e "Vendedor(a) - Outlet Premium Imigrantes". Marcada
    // `remoto`, uma vaga dessas entra no feed de TODA cidade (achado 44). Então:
    // o título manda quando diz; a busca remota só marca `remoto` quando o
    // cartão não tem cidade ("Brasil"). Com cidade e título mudo, a vaga fica
    // naquela cidade, com modelo desconhecido. É o erro barato.
    const doTitulo = modeloDoTexto(c.titulo);
    const semCidade = local.cidadeSlug === null || local.cidadeSlug === 'remoto';
    const modelo: Modelo | null = doTitulo ?? (p.soRemoto && semCidade ? 'remoto' : null);
    if (p.soRemoto && modelo !== 'remoto') remotoNaoConfirmado++;
    vagas.push({
      fonteId: c.id,
      url: `https://www.linkedin.com/jobs/view/${c.id}`,
      cargo: c.titulo,
      empresa: c.empresa === '' ? 'não identificada' : c.empresa,
      localizacao: c.localizacao,
      cidadeSlug: local.cidadeSlug,
      uf: local.uf,
      modelo,
      dataPublicacao: dataIso(c.data),
      descricao: null,
      bruto: c,
    });
  }
  return { vagas, cortadasPorFamilia, cortadasPorData, cortadasPorLocal, remotoNaoConfirmado };
}

/** Uma requisição. 429, 5xx, erro de rede e página sem lista viram `falhou`, nunca lista vazia. */
export async function buscarNoLinkedin(
  p: PedidoDeBusca,
  agora = new Date(),
  fetchImpl: typeof fetch = fetch,
): Promise<ResultadoDaBusca> {
  const vazio = { vagas: [], vistos: 0, saturou: false, cortadasPorFamilia: 0, cortadasPorData: 0, cortadasPorLocal: 0, remotoNaoConfirmado: 0 };
  let html: string;
  try {
    const r = await fetchImpl(urlDeBusca(p), {
      headers: { 'User-Agent': USER_AGENT, 'Accept-Language': 'pt-BR,pt;q=0.9' },
      redirect: 'follow',
    });
    if (!r.ok) return { ...vazio, falhou: true, motivo: `HTTP ${r.status}`, limitado: r.status === 429 };
    html = await r.text();
  } catch (e) {
    return { ...vazio, falhou: true, motivo: e instanceof Error ? e.message : String(e) };
  }
  const cartoes = cartoesDaBusca(html);
  if (cartoes === null) return { ...vazio, falhou: true, motivo: 'página sem a lista de vagas (login, bloqueio ou layout novo)' };
  return {
    ...vagasDosCartoes(cartoes, p, agora),
    vistos: cartoes.length,
    saturou: cartoes.length >= CARTOES_POR_PAGINA,
    falhou: false,
  };
}
