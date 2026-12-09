import test from 'node:test';
import assert from 'node:assert/strict';
import { lerParticipantes, medirPessoa, resumir, semanaDe, type Uso } from '../src/passo5/medir.ts';

const ENTRADA = '2026-12-01T12:00:00Z';
const AGORA = new Date('2026-12-20T12:00:00Z'); // 2 semanas completas e mais um pouco

function uso(extra: Partial<Uso> = {}): Uso {
  return { buscas: [], cliques: [], envios: [], cliquesEmail: [], adaptacoes: [], alertas: [], ...extra };
}

test('semana relativa à entrada da pessoa, não ao calendário', () => {
  const e = new Date(ENTRADA);
  assert.equal(semanaDe('2026-12-01T11:59:00Z', e), null);
  assert.equal(semanaDe('2026-12-01T12:00:00Z', e), 0);
  assert.equal(semanaDe('2026-12-08T11:59:00Z', e), 0);
  assert.equal(semanaDe('2026-12-08T12:00:00Z', e), 1);
});

test('uso de antes da entrada não conta: o teste começa quando a pessoa entra', () => {
  const m = medirPessoa({ email: 'a@x.com', entrada: ENTRADA }, 'u1', null, uso({
    cliques: [{ user_id: 'u1', job_id: 1, criado_em: '2026-11-20T10:00:00Z' }],
  }), AGORA);
  assert.equal(m.semanas.reduce((s, x) => s + x.cliquesSite, 0), 0);
});

test('clique do e-mail é atribuído pelo envio, e só aos envios da pessoa', () => {
  const m = medirPessoa({ email: 'a@x.com', entrada: ENTRADA }, 'u1', null, uso({
    envios: [
      { id: 'e1', user_id: 'u1', enviado_em: '2026-12-08T13:00:00Z' },
      { id: 'e2', user_id: 'u2', enviado_em: '2026-12-08T13:00:00Z' },
    ],
    cliquesEmail: [
      { envio_id: 'e1', job_id: 5, criado_em: '2026-12-09T10:00:00Z' },
      { envio_id: 'e2', job_id: 6, criado_em: '2026-12-09T10:00:00Z' },
    ],
  }), AGORA);
  assert.equal(m.semanas[1]!.cliquesEmail, 1);
  assert.equal(m.semanas[0]!.emailsRecebidos, 0);
  assert.equal(m.semanas[1]!.emailsRecebidos, 1);
});

test('adaptou e clicou segue a view: mesma vaga, clique depois da adaptação', () => {
  const m = medirPessoa({ email: 'a@x.com', entrada: ENTRADA }, 'u1', null, uso({
    adaptacoes: [
      { user_id: 'u1', job_id: 10, criado_em: '2026-12-02T10:00:00Z', ok: true, origem: 'feed' },
      { user_id: 'u1', job_id: 11, criado_em: '2026-12-02T10:00:00Z', ok: true, origem: 'feed' },
      { user_id: 'u1', job_id: 12, criado_em: '2026-12-02T10:00:00Z', ok: false, origem: 'feed' },
      { user_id: 'u1', job_id: null, criado_em: '2026-12-02T10:00:00Z', ok: true, origem: 'colada' },
    ],
    cliques: [
      { user_id: 'u1', job_id: 10, criado_em: '2026-12-02T10:05:00Z' },
      { user_id: 'u1', job_id: 11, criado_em: '2026-12-02T09:00:00Z' }, // antes: não conta
      { user_id: 'u1', job_id: 12, criado_em: '2026-12-02T10:05:00Z' }, // adaptação falhou
    ],
  }), AGORA);
  assert.equal(m.adaptouEClicou, 1);
  assert.equal(m.adaptacoesColadas, 1);
  assert.equal(m.semanas[0]!.adaptacoes, 3);
});

test('sem data de entrada, vale a criação da conta', () => {
  const m = medirPessoa({ email: 'a@x.com' }, 'u1', '2026-12-10T00:00:00Z', uso(), AGORA);
  assert.equal(m.entrada, '2026-12-10T00:00:00.000Z');
  assert.equal(m.semanasCompletas, 1);
});

test('quem não completou a semana 2 fica fora do denominador, não vira zero', () => {
  const u = uso({
    cliques: [{ user_id: 'u1', job_id: 1, criado_em: '2026-12-10T10:00:00Z' }],
  });
  const medidas = [
    medirPessoa({ email: 'a@x.com', entrada: ENTRADA }, 'u1', null, u, AGORA),
    medirPessoa({ email: 'b@x.com', entrada: ENTRADA }, 'u2', null, u, AGORA),
    medirPessoa({ email: 'c@x.com', entrada: '2026-12-15T00:00:00Z' }, 'u3', null, u, AGORA),
    medirPessoa({ email: 'd@x.com', entrada: ENTRADA }, null, null, u, AGORA),
  ];
  const r = resumir(medidas, u);
  assert.equal(r.participantes, 4);
  assert.equal(r.semConta, 1);
  assert.equal(r.comSemana2Completa, 2);
  assert.equal(r.clicaramNaSemana2, 1);
});

test('envios com clique contam só envios do grupo', () => {
  const u = uso({
    envios: [
      { id: 'e1', user_id: 'u1', enviado_em: '2026-12-08T09:00:00Z' },
      { id: 'e2', user_id: 'u1', enviado_em: '2026-12-15T09:00:00Z' },
      { id: 'e3', user_id: 'fora', enviado_em: '2026-12-15T09:00:00Z' },
    ],
    cliquesEmail: [
      { envio_id: 'e1', job_id: 1, criado_em: '2026-12-08T10:00:00Z' },
      { envio_id: 'e1', job_id: 2, criado_em: '2026-12-08T10:01:00Z' },
      { envio_id: 'e3', job_id: 3, criado_em: '2026-12-15T10:00:00Z' },
    ],
  });
  const r = resumir([medirPessoa({ email: 'a@x.com', entrada: ENTRADA }, 'u1', null, u, AGORA)], u);
  assert.equal(r.envios, 2);
  assert.equal(r.enviosComClique, 1);
});

test('lista de participantes: normaliza e-mail e recusa o que mediria errado', () => {
  assert.deepEqual(lerParticipantes([{ email: ' Ana@X.com ', segmento: 'varejo' }]), [{ email: 'ana@x.com', segmento: 'varejo' }]);
  assert.throws(() => lerParticipantes({}), /lista/);
  assert.throws(() => lerParticipantes([{ email: 'sem-arroba' }]), /inválido/);
  assert.throws(() => lerParticipantes([{ email: 'a@x.com' }, { email: 'A@x.com' }]), /repetido/);
  assert.throws(() => lerParticipantes([{ email: 'a@x.com', entrada: 'ontem' }]), /ilegível/);
});
