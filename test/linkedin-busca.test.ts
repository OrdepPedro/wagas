import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  buscarNoLinkedin,
  cartoesDaBusca,
  GEO_ID_BRASIL,
  urlDeBusca,
  USER_AGENT,
  vagasDosCartoes,
} from '../src/fontes/linkedin-busca.ts';

/** O formato do cartão como a página pública entregou em 27/11, enxugado. */
function cartao(id: string, titulo: string, empresa: string, local: string, data: string | null): string {
  return `<li>
    <div class="base-card base-search-card job-search-card" data-entity-urn="urn:li:jobPosting:${id}" data-row="1">
      <a class="base-card__full-link" href="https://br.linkedin.com/jobs/view/x-${id}?position=1"><span class="sr-only">${titulo}</span></a>
      <div class="base-search-card__info">
        <h3 class="base-search-card__title">
          ${titulo}
        </h3>
        <h4 class="base-search-card__subtitle"><a class="hidden-nested-link" href="#">
          ${empresa}
        </a></h4>
        <div class="base-search-card__metadata">
          <span class="job-search-card__location">
            ${local}
          </span>
          ${data ? `<time class="job-search-card__listdate" datetime="${data}">Há 3 dias</time>` : ''}
        </div>
      </div>
    </div>
  </li>`;
}
const pagina = (...cartoes: string[]) => `<html><body><ul class="jobs-search__results-list">${cartoes.join('\n')}</ul></body></html>`;

const AGORA = new Date('2026-11-27T12:00:00Z');
const SP = { cargo: 'Analista de Dados', cidade: 'São Paulo', uf: 'SP', soRemoto: false };
const REMOTO = { cargo: 'Analista de Dados', cidade: null, uf: null, soRemoto: true };

describe('cartoesDaBusca', () => {
  it('lê id, título, empresa, local e data de cada cartão, com entidade decodificada', () => {
    const c = cartoesDaBusca(pagina(
      cartao('4494116784', 'Analista de Dados Sênior', 'Thomson Reuters &amp; Co', 'São Paulo, SP', '2026-11-24'),
      cartao('4494116785', 'Analista de BI', 'Porto', 'São Paulo e Região', null),
    ));
    assert.deepEqual(c, [
      { id: '4494116784', titulo: 'Analista de Dados Sênior', empresa: 'Thomson Reuters & Co', localizacao: 'São Paulo, SP', data: '2026-11-24' },
      { id: '4494116785', titulo: 'Analista de BI', empresa: 'Porto', localizacao: 'São Paulo e Região', data: null },
    ]);
  });

  it('a data de um cartão não vaza para o seguinte', () => {
    const c = cartoesDaBusca(pagina(
      cartao('1000000001', 'Analista de Dados', 'A', 'São Paulo, SP', null),
      cartao('1000000002', 'Analista de Dados', 'B', 'São Paulo, SP', '2026-11-25'),
    ))!;
    assert.equal(c[0]!.data, null);
    assert.equal(c[1]!.data, '2026-11-25');
  });

  it('página sem a lista é null (login, bloqueio, layout novo); busca sem resultado é lista vazia', () => {
    assert.equal(cartoesDaBusca('<html><form class="authwall">Entre para ver</form></html>'), null);
    assert.deepEqual(cartoesDaBusca('<section class="jobs-search-no-results">Nenhuma vaga</section>'), []);
  });
});

describe('vagasDosCartoes', () => {
  const cartoes = cartoesDaBusca(pagina(
    cartao('1', 'Analista de Dados Pleno', 'Elo', 'São Paulo, SP', '2026-11-25'),
    cartao('2', 'Analista de BI', 'Porto', 'São Paulo, SP', '2026-11-25'),
    cartao('3', 'Data Analyst', 'Revena', 'Osasco, SP', '2026-11-10'),
    cartao('4', 'Senior Data Analyst', 'Optum', 'Salt Lake City, Utah, Estados Unidos', '2026-11-26'),
    cartao('5', 'Data Analyst', '', 'Brasil', '2026-11-26'),
  ))!;

  it('corta outra família, data fora da janela e vaga confirmada fora do Brasil', () => {
    const r = vagasDosCartoes(cartoes, SP, AGORA);
    assert.deepEqual(r.vagas.map((v) => v.fonteId), ['1', '5']);
    assert.equal(r.cortadasPorFamilia, 1);
    assert.equal(r.cortadasPorData, 1);
    assert.equal(r.cortadasPorLocal, 1);
  });

  it('monta a vaga com URL canônica, cidade normalizada e data de meio-dia de Brasília', () => {
    const v = vagasDosCartoes(cartoes, SP, AGORA).vagas[0]!;
    assert.equal(v.url, 'https://www.linkedin.com/jobs/view/1');
    assert.equal(v.empresa, 'Elo');
    assert.equal(v.cidadeSlug, 'sao-paulo');
    assert.equal(v.uf, 'SP');
    assert.equal(v.dataPublicacao, '2026-11-25T15:00:00.000Z');
    assert.equal(v.modelo, null);
    assert.equal(v.descricao, null);
  });

  it('a busca remota marca o modelo quando o cartão só diz "Brasil"; empresa vazia vira "não identificada"', () => {
    const v = vagasDosCartoes(cartoes, REMOTO, AGORA).vagas.find((x) => x.fonteId === '5')!;
    assert.equal(v.modelo, 'remoto');
    assert.equal(v.empresa, 'não identificada');
  });

  it('busca remota com cartão de cidade não vira remota — o caso real do Vendedor de autos (27/11)', () => {
    const c = cartoesDaBusca(pagina(
      cartao('10', 'Vendedor de Autos | Taguatinga', 'Movida', 'Brasília, DF', '2026-11-25'),
      cartao('11', 'Vendedor Interno - Home Office', 'Acme', 'Joinville, SC', '2026-11-25'),
      cartao('12', 'Vendedor presencial', 'Loja', 'Brasil', '2026-11-25'),
    ))!;
    const r = vagasDosCartoes(c, { cargo: 'Vendedor', cidade: null, uf: null, soRemoto: true }, AGORA);
    const modelo = (id: string) => r.vagas.find((v) => v.fonteId === id)!.modelo;
    assert.equal(modelo('10'), null); // fica em Brasília, modelo desconhecido
    assert.equal(r.vagas.find((v) => v.fonteId === '10')!.cidadeSlug, 'brasilia');
    assert.equal(modelo('11'), 'remoto'); // o título diz
    assert.equal(modelo('12'), 'presencial'); // o título vence o filtro
    assert.equal(r.remotoNaoConfirmado, 2);
  });

  it('na busca da cidade o título também decide o modelo', () => {
    const c = cartoesDaBusca(pagina(cartao('20', 'Analista de Dados (Híbrido)', 'Elo', 'São Paulo, SP', '2026-11-25')))!;
    assert.equal(vagasDosCartoes(c, SP, AGORA).vagas[0]!.modelo, 'hibrido');
  });
});

describe('urlDeBusca', () => {
  it('cidade pelo texto; remoto pelo geoId do Brasil — sem ele vieram 60 vagas dos EUA (27/11)', () => {
    const cidade = new URL(urlDeBusca(SP));
    assert.equal(cidade.pathname, '/jobs/search');
    assert.equal(cidade.searchParams.get('location'), 'São Paulo, SP, Brasil');
    assert.equal(cidade.searchParams.get('f_TPR'), 'r604800');
    assert.equal(cidade.searchParams.get('geoId'), null);
    assert.equal(cidade.searchParams.get('f_WT'), null);

    const remoto = new URL(urlDeBusca(REMOTO));
    assert.equal(remoto.searchParams.get('geoId'), GEO_ID_BRASIL);
    assert.equal(remoto.searchParams.get('f_WT'), '2');
  });

  it('nunca a API interna /jobs-guest/ (restrição 2)', () => {
    assert.ok(!urlDeBusca(SP).includes('jobs-guest'));
    assert.ok(!urlDeBusca(REMOTO).includes('jobs-guest'));
  });
});

describe('buscarNoLinkedin', () => {
  const resposta = (corpo: string, status = 200) => async () => new Response(corpo, { status });

  it('manda o user-agent honesto e lê os cartões', async () => {
    let ua = '';
    const fetchFalso = (async (_url: string, init?: RequestInit) => {
      ua = new Headers(init?.headers).get('User-Agent') ?? '';
      return new Response(pagina(cartao('1', 'Analista de Dados', 'Elo', 'São Paulo, SP', '2026-11-25')));
    }) as typeof fetch;
    const r = await buscarNoLinkedin(SP, AGORA, fetchFalso);
    assert.equal(ua, USER_AGENT);
    assert.equal(r.falhou, false);
    assert.equal(r.vagas.length, 1);
    assert.equal(r.saturou, false);
  });

  it('429, erro de rede e página sem lista são falha, nunca "zero vagas"', async () => {
    const limitado = await buscarNoLinkedin(SP, AGORA, resposta('', 429) as typeof fetch);
    assert.equal(limitado.falhou, true);
    assert.equal(limitado.limitado, true); // a coleta espera e repete uma vez
    assert.equal((await buscarNoLinkedin(SP, AGORA, resposta('', 503) as typeof fetch)).limitado, false);
    assert.equal((await buscarNoLinkedin(SP, AGORA, (async () => { throw new Error('ECONNRESET'); }) as typeof fetch)).falhou, true);
    const bloqueio = await buscarNoLinkedin(SP, AGORA, resposta('<html>authwall</html>') as typeof fetch);
    assert.equal(bloqueio.falhou, true);
    assert.match(bloqueio.motivo ?? '', /sem a lista/);
  });

  it('página cheia (60 cartões) avisa que havia mais', async () => {
    const cheia = pagina(...Array.from({ length: 60 }, (_, i) => cartao(String(1000 + i), 'Analista de Dados', 'Elo', 'São Paulo, SP', '2026-11-25')));
    assert.equal((await buscarNoLinkedin(SP, AGORA, resposta(cheia) as typeof fetch)).saturou, true);
  });
});
