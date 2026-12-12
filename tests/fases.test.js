/*
 * Testes de TODAS as fases declaradas em public/fases/indice.json.
 *
 * Para cada fase:
 *  - o arquivo tem os campos obrigatórios e os textos em pt-BR;
 *  - as DFs só usam atributos que existem e as linhas de exemplo respeitam as DFs;
 *  - as respostas das anomalias apontam para linhas e colunas que existem;
 *  - a tabela original NÃO está na forma alvo (a fase tem o que ensinar);
 *  - a fase tem solução: uma decomposição gerada automaticamente (síntese da 3FN)
 *    passa no validador (exceto FNBC, que usa a solução de tests/solucoes);
 *  - as soluções corretas de tests/solucoes/<historia>/<NN>.json passam;
 *  - as respostas erradas dessas soluções falham com o tipo de erro esperado.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

import { prepararFase, classificacaoEsperada } from '../public/js/motor/fase.js';
import { coberturaMinima, chavesCandidatas, contido } from '../public/js/motor/df.js';
import {
  validarDependencias, validarDecomposicao, validarAtomizacao, validarAnomalia, contraexemplo
} from '../public/js/motor/validador.js';

const raiz = new URL('../public/fases/', import.meta.url);
const indice = JSON.parse(readFileSync(new URL('indice.json', raiz), 'utf8'));
const pt = JSON.parse(readFileSync(new URL('../public/i18n/pt-BR.json', import.meta.url), 'utf8'));

test('textos da interface: sem travessão', () => {
  assert.ok(!/\u2014/.test(JSON.stringify(pt)), 'use hífen no lugar de travessão');
});

/** Síntese clássica da 3FN (Bernstein) com PK e FKs, para provar que a fase tem solução. */
function sintese3FN(fase) {
  const F = coberturaMinima(fase.dfs);
  let tabelas = F.map((d, i) => ({ nome: `t${i}`, atributos: [...d.de, ...d.para], pk: [...d.de], fks: [] }));
  const chave = chavesCandidatas(fase.universo, fase.dfs)[0];
  if (!tabelas.some((t) => contido(chave, t.atributos))) {
    tabelas.push({ nome: 'tchave', atributos: [...chave], pk: [...chave], fks: [] });
  }
  // remove tabelas contidas em outras
  tabelas = tabelas.filter((t, i) => !tabelas.some((o, j) => j !== i && contido(t.atributos, o.atributos)
    && (t.atributos.length < o.atributos.length || j < i)));
  for (const t of tabelas) {
    for (const u of tabelas) {
      if (t !== u && contido(u.pk, t.atributos) && !(t.pk.length === u.pk.length && contido(t.pk, u.pk) && t.nome > u.nome)) {
        t.fks.push({ atributos: [...u.pk], referencia: u.nome });
      }
    }
  }
  return { tabelas };
}

for (const historia of indice.historias) {
  for (const n of historia.fases) {
    const caminho = new URL(`${historia.id}/${n}.json`, raiz);
    const json = JSON.parse(readFileSync(caminho, 'utf8'));
    const fase = prepararFase(json);
    const nome = `${historia.id}/${n}`;

    test(`${nome}: estrutura e textos`, () => {
      assert.equal(json.id, `${historia.id}-${n}`);
      assert.equal(json.historia, historia.id);
      assert.ok(Array.isArray(json.etapas) && json.etapas.length);
      const tx = json.textos && json.textos['pt-BR'];
      assert.ok(tx, 'faltam textos pt-BR');
      for (const k of ['titulo', 'resumo', 'missao']) assert.ok(tx[k], `falta textos.${k}`);
      assert.ok(tx.falas.length && tx.conclusao.length);
      assert.ok(tx.dicas.length >= 1 && tx.dicas.length <= 3, 'de 1 a 3 dicas');
      const quem = Object.keys(historia.personagens);
      for (const f of [...tx.falas, ...tx.conclusao]) {
        assert.ok(quem.includes(f.quem), `personagem desconhecido: ${f.quem}`);
        assert.ok(historia.personagens[f.quem].expressoes.includes(f.expressao || 'neutro'), `expressão sem sprite: ${f.quem}-${f.expressao}`);
        assert.ok(!/\u2014/.test(f.texto), 'sem travessão');
      }
      assert.ok(!/\u2014/.test(JSON.stringify(json)), 'sem travessão no arquivo');
      for (const e of json.etapas) assert.ok(pt.etapas[e], `etapa sem texto na interface: ${e}`);
    });

    if (json.etapas.includes('anomalias')) {
      test(`${nome}: anomalias`, () => {
        const cols = json.tabela.colunas.map((c) => c.id);
        for (const q of json.anomalias) {
          assert.ok(json.textos['pt-BR'].anomalias[q.id], `texto da pergunta ${q.id}`);
          for (const s of q.esperado) {
            if (q.selecao === 'celulas') { assert.ok(s[0] < json.linhas.length); assert.ok(cols.includes(s[1])); }
            if (q.selecao === 'linhas') assert.ok(s < json.linhas.length);
            if (q.selecao === 'colunas') assert.ok(cols.includes(s));
          }
          assert.ok(validarAnomalia(q, { tipo: q.tipo, selecao: q.esperado }).ok);
          assert.ok(!validarAnomalia(q, { tipo: q.tipo, selecao: [] }).ok);
        }
      });
      continue;
    }

    test(`${nome}: DFs coerentes com atributos e dados`, () => {
      assert.ok(fase.dfs.length);
      for (const d of fase.dfs) {
        for (const a of [...d.de, ...d.para]) assert.ok(fase.universo.includes(a), `atributo inexistente: ${a}`);
        assert.equal(contraexemplo(fase.linhasAtomicas, d), null, `linhas violam ${d.de} -> ${d.para}`);
      }
      assert.ok(json.textos['pt-BR'].regras.length);
      assert.ok(validarDependencias(fase, fase.dfs).ok);
    });

    const sol = existsSync(new URL(`../tests/solucoes/${nome}.json`, import.meta.url))
      ? JSON.parse(readFileSync(new URL(`../tests/solucoes/${nome}.json`, import.meta.url), 'utf8'))
      : null;

    if (json.etapas.includes('atomizacao')) {
      test(`${nome}: atomização`, () => {
        assert.ok(validarAtomizacao(fase, classificacaoEsperada(fase)).ok);
        assert.ok(!validarAtomizacao(fase, {}).ok, 'a tabela original deveria precisar de atomização');
      });
    }

    if (json.etapas.includes('decomposicao')) {
      test(`${nome}: a tabela original não está na forma alvo e a fase tem solução`, () => {
        const chave = chavesCandidatas(fase.universo, fase.dfs)[0];
        const original = { tabelas: [{ nome: json.tabela.nome, atributos: fase.universo, pk: chave, fks: [] }] };
        const r = validarDecomposicao(fase, original);
        if (json.formaAlvo !== '1FN') assert.ok(!r.ok, 'a tabela original já está na forma alvo');
        if (json.formaAlvo !== 'FNBC') {
          const s = validarDecomposicao(fase, sintese3FN(fase));
          assert.ok(s.ok, JSON.stringify(s.erros));
        }
      });
    }

    if (sol) {
      test(`${nome}: soluções de referência e erros típicos`, () => {
        if (sol.atomizacao) assert.ok(validarAtomizacao(fase, sol.atomizacao).ok);
        for (const d of sol.dependencias || []) {
          const r = validarDependencias(fase, d);
          assert.ok(r.ok, JSON.stringify(r.erros));
        }
        for (const d of sol.decomposicoes || []) {
          const r = validarDecomposicao(fase, d);
          assert.ok(r.ok, JSON.stringify(r.erros));
        }
        for (const e of sol.erradas || []) {
          const r = e.etapa === 'atomizacao' ? validarAtomizacao(fase, e.resposta)
            : e.etapa === 'dependencias' ? validarDependencias(fase, e.resposta)
              : validarDecomposicao(fase, e.resposta);
          assert.ok(!r.ok, `deveria falhar com ${e.erro}`);
          assert.ok(r.erros.some((x) => x.tipo === e.erro), `esperava ${e.erro}, veio ${r.erros.map((x) => x.tipo)}`);
          for (const x of r.erros) assert.ok(pt.erros[x.tipo], `erro sem texto no pt-BR.json: ${x.tipo}`);
        }
      });
    } else if (json.etapas.includes('decomposicao')) {
      test(`${nome}: tem arquivo de soluções`, () => assert.fail('crie tests/solucoes/' + nome + '.json'));
    }
  }
}

test('páginas legais existem e o jogo aponta para elas', () => {
  for (const f of ['privacidade.pt-BR.html', 'termos.pt-BR.html']) {
    const html = readFileSync(new URL(`../public/legal/${f}`, import.meta.url), 'utf8');
    assert.ok(!/—/.test(html), `sem travessão em ${f}`);
  }
  const aviso = readFileSync(new URL('../public/js/ui/aviso-privacidade.js', import.meta.url), 'utf8');
  assert.match(aviso, /legal\/privacidade\.pt-BR\.html/);
  assert.match(aviso, /legal\/termos\.pt-BR\.html/);
  const pol = readFileSync(new URL('../public/legal/privacidade.pt-BR.html', import.meta.url), 'utf8');
  const cons = readFileSync(new URL('../public/js/consentimento.js', import.meta.url), 'utf8');
  const versao = cons.match(/VERSAO_POLITICA = '([^']+)'/)[1];
  assert.match(pol, new RegExp(`Versão ${versao.replace('.', '\\.')}`), 'versão da política igual à do consentimento.js');
});
