/**
 * Pares coletados todo dia mesmo sem ninguém ter pedido — para que a PRIMEIRA
 * busca de quem chega pela internet já encontre o cache cheio.
 *
 * É escolha de produto, não medida: cargos de volume alto e variados (não só
 * tech, que é o viés do acervo antigo) × as maiores capitais. Quando houver uso
 * real, a tabela `buscas` diz quais pares importam, e esta lista deve encolher
 * para dar lugar a eles — a coleta diária já soma os dois.
 *
 * Custo: a Gupy é uma chamada por par (segundos). O InfoJobs leva de 1 a 5
 * minutos por par, a uma requisição por segundo. A busca do LinkedIn espera
 * 45 s entre consultas e roda ANTES do InfoJobs, no mesmo orçamento de tempo:
 * cada cargo custa ~6 consultas (5 cidades + remoto), ~4,5 min por noite. Com
 * 24 cargos × 5 = 120 pares, não está medido se o InfoJobs ainda termina.
 *
 * O nome da cidade vai com acento, como a Gupy exige: "sao paulo" devolve zero.
 * A UF vai junto porque o InfoJobs sem ela busca o estado ou o Brasil inteiro.
 */

export interface CidadeAlvo {
  nome: string;
  uf: string;
}

export const CARGOS_PRE_CARGA = [
  'Auxiliar Administrativo',
  'Assistente Administrativo',
  'Vendedor',
  'Atendente',
  'Recepcionista',
  'Enfermeiro',
  'Técnico de Enfermagem',
  'Motorista',
  'Analista de Dados',
  'Desenvolvedor',
  // Tech, acrescentados em 08/12. Em português de propósito: a Gupy casa por
  // substring, e "Data Analyst" devolveu 0 vagas na janela onde "Analista de
  // Dados" devolveu 11. Mobile, iOS e ML Engineer ficaram de fora: 0 na Gupy.
  'Engenheiro de Software',
  'Engenheiro de Dados',
  'Cientista de Dados',
  'Analista de QA',
  'Analista de Marketing',
  'Analista de Suporte',
  'Analista de Negócios',
  'Desenvolvedor Full Stack',
  'Desenvolvedor Front-end',
  'Desenvolvedor Back-end',
  'Desenvolvedor Java',
  'DevOps',
  'Product Manager',
  'Designer',
];

export const CIDADES_PRE_CARGA: CidadeAlvo[] = [
  { nome: 'São Paulo', uf: 'SP' },
  { nome: 'Rio de Janeiro', uf: 'RJ' },
  { nome: 'Belo Horizonte', uf: 'MG' },
  { nome: 'Curitiba', uf: 'PR' },
  { nome: 'Porto Alegre', uf: 'RS' },
];
