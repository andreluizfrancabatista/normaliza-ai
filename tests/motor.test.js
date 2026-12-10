/*
 * Testes unitários do motor de normalização (casos clássicos de livro-texto).
 * Rodar: npm test
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  fecho, implica, equivalentes, coberturaMinima, chavesCandidatas, projetar, dividir
} from '../public/js/motor/df.js';
import { analisarTabela, violacaoParaAlvo, formaNormal } from '../public/js/motor/formas-normais.js';
import { juncaoSemPerda, dependenciasPerdidas, juntarAmostra } from '../public/js/motor/decomposicao.js';
import { gerarSQL } from '../public/js/motor/sql.js';
import { prepararFase, linhasAtomicas } from '../public/js/motor/fase.js';
import {
  validarDependencias, validarDecomposicao, validarAtomizacao, validarAnomalia
} from '../public/js/motor/validador.js';

const df = (de, para) => ({ de: de.split(''), para: para.split('') });
const conj = (s) => [...s].sort().join('');

test('fecho de atributos', () => {
  const F = [df('A', 'B'), df('B', 'C'), df('CD', 'E')];
  assert.equal(conj(fecho(['A'], F)), 'ABC');
  assert.equal(conj(fecho(['A', 'D'], F)), 'ABCDE');
  assert.equal(conj(fecho(['E'], F)), 'E');
});

test('implicação e equivalência comparam fechos, não listas', () => {
  const F = [df('A', 'B'), df('B', 'C')];
  assert.ok(implica(F, df('A', 'C')));
  assert.ok(!implica(F, df('C', 'A')));
  const G = [df('A', 'BC'), df('B', 'C')];
  assert.ok(equivalentes(F, G));
  assert.ok(!equivalentes(F, [df('A', 'B')]));
});

test('cobertura mínima remove atributos estranhos e DFs redundantes', () => {
  const F = [df('A', 'BC'), df('B', 'C'), df('AB', 'C'), df('A', 'B')];
  const M = coberturaMinima(F);
  assert.ok(equivalentes(F, M));
  assert.deepEqual(M.map((d) => d.de.join('') + '>' + d.para.join('')).sort(), ['A>B', 'B>C']);
});

test('chaves candidatas', () => {
  // R(A,B,C,D), AB -> C, C -> D, D -> A : chaves AB, BC, BD
  const F = [df('AB', 'C'), df('C', 'D'), df('D', 'A')];
  const k = chavesCandidatas(['A', 'B', 'C', 'D'], F).map((x) => x.join('')).sort();
  assert.deepEqual(k, ['AB', 'BC', 'BD']);
});

test('projeção de DFs numa tabela', () => {
  const F = [df('A', 'B'), df('B', 'C')];
  const P = projetar(F, ['A', 'C']);
  assert.ok(equivalentes(P, [df('A', 'C')]));
});

test('2FN: dependência parcial é detectada', () => {
  // (aluno, disciplina, nome_aluno, nota): aluno -> nome_aluno
  const F = [{ de: ['aluno'], para: ['nome'] }, { de: ['aluno', 'disc'], para: ['nota'] }];
  const v = violacaoParaAlvo(['aluno', 'disc', 'nome', 'nota'], F, '2FN');
  assert.equal(v.tipo, 'fn2_parcial');
  assert.equal(v.atributo, 'nome');
  assert.equal(formaNormal(['aluno', 'nome'], F), 'FNBC');
});

test('3FN: dependência transitiva é detectada, 2FN não acusa', () => {
  const F = [df('A', 'B'), df('B', 'C')];
  assert.equal(violacaoParaAlvo(['A', 'B', 'C'], F, '2FN'), null);
  const v = violacaoParaAlvo(['A', 'B', 'C'], F, '3FN');
  assert.equal(v.tipo, 'fn3_transitiva');
  assert.equal(v.atributo, 'C');
});

test('FNBC: 3FN mas não FNBC (aluno, disciplina, professor)', () => {
  // SD -> P, P -> D
  const F = [df('SD', 'P'), df('P', 'D')];
  const a = analisarTabela(['S', 'D', 'P'], F);
  assert.equal(a.forma, '3FN');
  assert.equal(violacaoParaAlvo(['S', 'D', 'P'], F, '3FN'), null);
  assert.equal(violacaoParaAlvo(['S', 'D', 'P'], F, 'FNBC').tipo, 'fnbc');
});

test('chase: junção sem perda e com perda', () => {
  const F = [df('A', 'B'), df('B', 'C')];
  assert.ok(juncaoSemPerda(['A', 'B', 'C'], [['A', 'B'], ['B', 'C']], F));
  assert.ok(!juncaoSemPerda(['A', 'B', 'C'], [['A', 'C'], ['B']], F));
  assert.ok(!juncaoSemPerda(['A', 'B', 'C'], [['A', 'C'], ['B', 'C']], F));
  // exemplo clássico com 5 atributos (Ullman): R(ABCDE)
  const G = [df('A', 'C'), df('B', 'C'), df('C', 'D'), df('DE', 'C'), df('CE', 'A')];
  assert.ok(juncaoSemPerda(['A', 'B', 'C', 'D', 'E'],
    [['A', 'D'], ['A', 'B'], ['B', 'E'], ['C', 'D', 'E'], ['A', 'E']], G));
});

test('preservação de dependências', () => {
  const F = [df('A', 'B'), df('B', 'C')];
  assert.equal(dependenciasPerdidas(F, [['A', 'B'], ['B', 'C']]).length, 0);
  // decompor em AB e AC perde B -> C
  const p = dependenciasPerdidas(F, [['A', 'B'], ['A', 'C']]);
  assert.equal(p.length, 1);
  assert.deepEqual(p[0].de, ['B']);
  // FNBC de (S,D,P) perde SD -> P
  const G = [df('SD', 'P'), df('P', 'D')];
  assert.equal(dependenciasPerdidas(G, [['P', 'D'], ['S', 'P']]).length, 1);
  // DF preservada só pela combinação de tabelas
  const H = [df('A', 'B'), df('B', 'C'), df('C', 'A')];
  assert.equal(dependenciasPerdidas(H, [['A', 'B'], ['B', 'C']]).length, 0);
});

test('junção da amostra mostra linhas fantasma', () => {
  const linhas = [{ A: 1, B: 'x', C: 'p' }, { A: 2, B: 'y', C: 'p' }];
  const r = juntarAmostra(linhas, ['A', 'B', 'C'], [['A', 'C'], ['B', 'C']]);
  assert.equal(r.original, 2);
  assert.equal(r.extras, 2);
  assert.equal(juntarAmostra(linhas, ['A', 'B', 'C'], [['A', 'B'], ['A', 'C']]).extras, 0);
});

test('dividir separa o lado direito e ignora triviais', () => {
  assert.equal(dividir([df('A', 'ABC')]).length, 2);
});

/* ------------------------------------------------------------ fase de exemplo */

const faseExemplo = prepararFase({
  id: 'teste', formaAlvo: '3FN',
  tabela: {
    nome: 'ficha',
    colunas: [
      { id: 'id', tipo: 'inteiro' }, { id: 'nome', tipo: 'texto' },
      { id: 'endereco', tipo: 'texto' }, { id: 'fones', tipo: 'texto' },
      { id: 'cod_bairro', tipo: 'inteiro' }, { id: 'nome_bairro', tipo: 'texto' }
    ]
  },
  atomizacao: {
    compostos: [{ coluna: 'endereco', partes: [{ id: 'rua', tipo: 'texto' }, { id: 'num', tipo: 'inteiro' }] }],
    multivalorados: [{ coluna: 'fones', vira: { id: 'fone', tipo: 'texto' } }]
  },
  dependencias: [
    { de: ['id'], para: ['nome', 'rua', 'num', 'cod_bairro'] },
    { de: ['cod_bairro'], para: ['nome_bairro'] }
  ],
  linhas: [
    { id: 1, nome: 'Ana', endereco: { rua: 'A', num: 1 }, fones: ['11', '12'], cod_bairro: 7, nome_bairro: 'Centro' },
    { id: 2, nome: 'Bia', endereco: { rua: 'B', num: 2 }, fones: ['21'], cod_bairro: 7, nome_bairro: 'Centro' }
  ]
});

test('atomização: universo e linhas', () => {
  assert.deepEqual(faseExemplo.universo, ['id', 'nome', 'rua', 'num', 'fone', 'cod_bairro', 'nome_bairro']);
  assert.equal(faseExemplo.linhasAtomicas.length, 3);
  assert.equal(linhasAtomicas({ tabela: { colunas: [{ id: 'a' }] }, linhas: [{ a: 1 }] }).length, 1);
});

test('validarAtomizacao', () => {
  const certo = { endereco: 'composto', fones: 'multivalorado' };
  assert.ok(validarAtomizacao(faseExemplo, certo).ok);
  const r = validarAtomizacao(faseExemplo, { endereco: 'composto' });
  assert.deepEqual(r.erros.map((e) => e.tipo), ['fn1_multivalorado_faltando']);
  const r2 = validarAtomizacao(faseExemplo, { ...certo, nome: 'composto' });
  assert.equal(r2.erros[0].tipo, 'fn1_marcacao_errada');
});

test('validarDependencias aceita conjunto equivalente', () => {
  const ok = validarDependencias(faseExemplo, [
    { de: ['id'], para: ['nome', 'rua', 'num', 'cod_bairro', 'nome_bairro'] },
    { de: ['cod_bairro'], para: ['nome_bairro'] }
  ]);
  assert.ok(ok.ok, JSON.stringify(ok.erros));
});

test('validarDependencias aponta DF falsa (com contraexemplo nos dados) e DF faltando', () => {
  const r = validarDependencias(faseExemplo, [{ de: ['id'], para: ['fone'] }]);
  assert.equal(r.erros[0].tipo, 'df_falsa_dados');
  assert.equal(r.erros[0].params.atributo, 'fone');
  const r2 = validarDependencias(faseExemplo, [{ de: ['nome_bairro'], para: ['cod_bairro'] }]);
  assert.equal(r2.erros[0].tipo, 'df_falsa');
  const r3 = validarDependencias(faseExemplo, [{ de: ['id'], para: ['nome', 'rua', 'num', 'cod_bairro'] }]);
  assert.equal(r3.erros[0].tipo, 'df_faltando');
  assert.equal(r3.erros[0].params.atributo, 'nome_bairro');
  assert.equal(validarDependencias(faseExemplo, [{ de: ['id'], para: ['id'] }]).erros[0].tipo, 'df_trivial');
  assert.equal(validarDependencias(faseExemplo, []).erros[0].tipo, 'df_nenhuma');
});

const T = (nome, atributos, pk, fks = []) => ({ nome, atributos, pk, fks });

test('validarDecomposicao: solução correta em 3FN', () => {
  const r = validarDecomposicao(faseExemplo, { tabelas: [
    T('pessoa', ['id', 'nome', 'rua', 'num', 'cod_bairro'], ['id'], [{ atributos: ['cod_bairro'], referencia: 'bairro' }]),
    T('bairro', ['cod_bairro', 'nome_bairro'], ['cod_bairro']),
    T('telefone', ['id', 'fone'], ['id', 'fone'], [{ atributos: ['id'], referencia: 'pessoa' }])
  ] });
  assert.ok(r.ok, JSON.stringify(r.erros));
  assert.equal(r.formaAlcancada, 'FNBC');
  const sql = gerarSQL(r.tabelas, faseExemplo.tipos);
  assert.match(sql, /CREATE TABLE bairro/);
  assert.ok(sql.indexOf('CREATE TABLE bairro') < sql.indexOf('CREATE TABLE pessoa'));
  assert.match(sql, /FOREIGN KEY \(cod_bairro\) REFERENCES bairro \(cod_bairro\)/);
});

test('validarDecomposicao: erros típicos', () => {
  const tipo = (tabelas) => validarDecomposicao(faseExemplo, { tabelas }).erros[0]?.tipo;
  const bairro = T('bairro', ['cod_bairro', 'nome_bairro'], ['cod_bairro']);
  const fone = T('telefone', ['id', 'fone'], ['id', 'fone'], [{ atributos: ['id'], referencia: 'pessoa' }]);
  const fkB = [{ atributos: ['cod_bairro'], referencia: 'bairro' }];

  assert.equal(tipo([]), 'nenhuma_tabela');
  assert.equal(tipo([T('Pessoa X', ['id'], ['id'])]), 'nome_invalido');
  assert.equal(tipo([T('pessoa', ['id', 'nome', 'rua', 'num', 'cod_bairro'], ['id'], fkB), bairro]), 'atributo_faltando');
  assert.equal(tipo([T('pessoa', ['id', 'nome', 'rua', 'num', 'cod_bairro'], [], fkB), bairro, fone]), 'pk_ausente');
  assert.equal(tipo([T('pessoa', ['id', 'nome', 'rua', 'num', 'cod_bairro'], ['nome'], fkB), bairro, fone]), 'pk_nao_identifica');
  assert.equal(tipo([T('pessoa', ['id', 'nome', 'rua', 'num', 'cod_bairro'], ['id', 'nome'], fkB), bairro, fone]), 'pk_nao_minima');
  // transitiva: nome_bairro junto da pessoa
  assert.equal(tipo([T('pessoa', ['id', 'nome', 'rua', 'num', 'cod_bairro', 'nome_bairro'], ['id']), fone]), 'fn3_transitiva');
  // parcial: tudo numa tabela com chave (id, fone)
  assert.equal(tipo([T('tudo', faseExemplo.universo, ['id', 'fone'])]), 'fn2_parcial');
  // com perda: bairro sem ligação com a pessoa
  assert.equal(tipo([T('pessoa', ['id', 'nome', 'rua', 'num'], ['id']), T('bairro', ['cod_bairro', 'nome_bairro'], ['cod_bairro']), fone]), 'juncao_com_perda');
  // FK ausente e FK inválida
  assert.equal(tipo([T('pessoa', ['id', 'nome', 'rua', 'num', 'cod_bairro'], ['id']), bairro, fone]), 'fk_ausente');
  assert.equal(tipo([T('pessoa', ['id', 'nome', 'rua', 'num', 'cod_bairro'], ['id'], [{ atributos: ['nome'], referencia: 'bairro' }]), bairro, fone]), 'fk_invalida');
  // tabela contida em outra
  assert.equal(tipo([T('pessoa', ['id', 'nome', 'rua', 'num', 'cod_bairro'], ['id'], fkB), bairro, fone, T('so_id', ['id'], ['id'])]), 'tabela_contida');
});

test('validarDecomposicao: alvo 2FN aceita tabela com transitiva', () => {
  const f = { ...faseExemplo, formaAlvo: '2FN' };
  const r = validarDecomposicao(f, { tabelas: [
    T('pessoa', ['id', 'nome', 'rua', 'num', 'cod_bairro', 'nome_bairro'], ['id']),
    T('telefone', ['id', 'fone'], ['id', 'fone'], [{ atributos: ['id'], referencia: 'pessoa' }])
  ] });
  assert.ok(r.ok, JSON.stringify(r.erros));
  assert.equal(r.formaAlcancada, '2FN');
});

test('validarDecomposicao: preservação de dependências', () => {
  const f = prepararFase({
    id: 'fnbc', formaAlvo: 'FNBC',
    tabela: { nome: 't', colunas: [{ id: 's' }, { id: 'd' }, { id: 'p' }] },
    dependencias: [{ de: ['s', 'd'], para: ['p'] }, { de: ['p'], para: ['d'] }],
    linhas: []
  });
  const decomp = { tabelas: [
    T('prof', ['p', 'd'], ['p']),
    T('aluno_prof', ['s', 'p'], ['s', 'p'], [{ atributos: ['p'], referencia: 'prof' }])
  ] };
  assert.equal(validarDecomposicao(f, decomp).erros[0].tipo, 'dependencia_perdida');
  assert.ok(validarDecomposicao({ ...f, exigirPreservacao: false }, decomp).ok);
});

test('validarAnomalia', () => {
  const p = { tipo: 'atualizacao', selecao: 'celulas', esperado: [[0, 'end'], [2, 'end']] };
  assert.ok(validarAnomalia(p, { tipo: 'atualizacao', selecao: [[2, 'end'], [0, 'end']] }).ok);
  const r = validarAnomalia(p, { tipo: 'exclusao', selecao: [[0, 'end'], [1, 'end']] });
  assert.deepEqual(r.erros.map((e) => e.tipo).sort(), ['anomalia_faltando', 'anomalia_sobrando', 'anomalia_tipo']);
});
