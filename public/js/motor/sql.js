/*
 * Normaliza Aí - geração dos CREATE TABLE a partir da decomposição do jogador.
 * Módulo PURO. SQL simples e portátil (o mesmo estilo usado no SQL Planet).
 */

const TIPOS_SQL = {
  inteiro: 'INTEGER',
  texto: 'VARCHAR(100)',
  data: 'DATE',
  hora: 'TIME',
  decimal: 'DECIMAL(10,2)'
};

/** Ordena as tabelas para que as referenciadas venham antes das que as referenciam. */
function ordenar(tabelas) {
  const porNome = new Map(tabelas.map((t) => [t.nome, t]));
  const feitas = new Set();
  const out = [];
  const visitar = (t, pilha) => {
    if (feitas.has(t.nome) || pilha.has(t.nome)) return;
    pilha.add(t.nome);
    for (const fk of t.fks || []) {
      const alvo = porNome.get(fk.referencia);
      if (alvo && alvo !== t) visitar(alvo, pilha);
    }
    feitas.add(t.nome);
    out.push(t);
  };
  tabelas.forEach((t) => visitar(t, new Set()));
  return out;
}

/**
 * tabelas: [{ nome, atributos, pk, fks: [{ atributos, referencia }] }]
 * tipos: { atributo: 'inteiro' | 'texto' | 'data' | 'hora' | 'decimal' }
 */
export function gerarSQL(tabelas, tipos) {
  return ordenar(tabelas).map((t) => {
    const linhas = t.atributos.map((a) => {
      const tipo = TIPOS_SQL[tipos[a]] || 'VARCHAR(100)';
      const notNull = t.pk.includes(a) ? ' NOT NULL' : '';
      return `  ${a} ${tipo}${notNull}`;
    });
    linhas.push(`  PRIMARY KEY (${t.pk.join(', ')})`);
    for (const fk of t.fks || []) {
      // no jogo, a FK sempre usa os mesmos nomes de atributo da PK referenciada
      linhas.push(`  FOREIGN KEY (${fk.atributos.join(', ')}) REFERENCES ${fk.referencia} (${fk.atributos.join(', ')})`);
    }
    return `CREATE TABLE ${t.nome} (\n${linhas.join(',\n')}\n);`;
  }).join('\n\n');
}
