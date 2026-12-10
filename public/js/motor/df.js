/*
 * Normaliza Aí - dependências funcionais (DFs).
 *
 * Módulo PURO: não usa DOM, não usa navegador. Roda no Node (testes) e no navegador.
 *
 * Representação:
 *   atributo  -> string (ex.: 'id_suspeito')
 *   DF        -> { de: ['a', 'b'], para: ['c'] }   (de -> para)
 *   conjunto  -> array de strings (a ordem não importa)
 */

/** Remove repetições e ordena (forma canônica de um conjunto de atributos). */
export function canon(atributos) {
  return [...new Set(atributos)].sort();
}

/** Normaliza uma DF: lados sem repetição e ordenados. */
export function normalizarDF(df) {
  return { de: canon(df.de), para: canon(df.para) };
}

/** true se todo elemento de a está em b. */
export function contido(a, b) {
  const sb = b instanceof Set ? b : new Set(b);
  for (const x of a) if (!sb.has(x)) return false;
  return true;
}

/** true se os dois conjuntos têm os mesmos elementos. */
export function mesmoConjunto(a, b) {
  const sa = new Set(a);
  const sb = new Set(b);
  return sa.size === sb.size && contido(sa, sb);
}

/** Fecho de atributos X+ em relação ao conjunto de DFs. Devolve um Set. */
export function fecho(atributos, dfs) {
  const r = new Set(atributos);
  let mudou = true;
  while (mudou) {
    mudou = false;
    for (const { de, para } of dfs) {
      if (contido(de, r)) {
        for (const b of para) {
          if (!r.has(b)) { r.add(b); mudou = true; }
        }
      }
    }
  }
  return r;
}

/** true se as DFs implicam df (teste pelo fecho do lado esquerdo). */
export function implica(dfs, df) {
  return contido(df.para, fecho(df.de, dfs));
}

/** true se F e G são equivalentes (cada um implica todas as DFs do outro). */
export function equivalentes(F, G) {
  return G.every((d) => implica(F, d)) && F.every((d) => implica(G, d));
}

/** true se a DF é trivial (lado direito contido no esquerdo). */
export function trivial(df) {
  return contido(df.para, df.de);
}

/** Separa cada DF em DFs com um único atributo à direita (sem as triviais). */
export function dividir(dfs) {
  const out = [];
  const visto = new Set();
  for (const df of dfs) {
    const de = canon(df.de);
    for (const b of df.para) {
      if (de.includes(b)) continue;
      const chave = de.join(',') + '>' + b;
      if (visto.has(chave)) continue;
      visto.add(chave);
      out.push({ de, para: [b] });
    }
  }
  return out;
}

/** Junta DFs com o mesmo lado esquerdo. */
export function agrupar(dfs) {
  const mapa = new Map();
  for (const df of dfs) {
    const k = canon(df.de).join(',');
    if (!mapa.has(k)) mapa.set(k, { de: canon(df.de), para: [] });
    mapa.get(k).para.push(...df.para);
  }
  return [...mapa.values()].map(normalizarDF);
}

/**
 * Cobertura mínima (canônica):
 *  1. um atributo à direita por DF;
 *  2. remove atributos estranhos do lado esquerdo;
 *  3. remove DFs redundantes;
 *  4. junta as DFs de mesmo lado esquerdo.
 */
export function coberturaMinima(dfs) {
  let G = dividir(dfs);
  // 2. atributos estranhos à esquerda
  G = G.map((df) => {
    let de = [...df.de];
    for (const a of [...de]) {
      if (de.length <= 1) break;
      const sem = de.filter((x) => x !== a);
      if (fecho(sem, G).has(df.para[0])) de = sem;
    }
    return { de: canon(de), para: df.para };
  });
  G = dividir(G);
  // 3. DFs redundantes
  for (let i = 0; i < G.length; ) {
    const resto = G.filter((_, j) => j !== i);
    if (implica(resto, G[i])) G = resto;
    else i++;
  }
  return agrupar(G);
}

/** Todos os subconjuntos não vazios, em ordem crescente de tamanho. */
export function subconjuntos(atributos) {
  const n = atributos.length;
  const out = [];
  for (let m = 1; m < (1 << n); m++) {
    const s = [];
    for (let i = 0; i < n; i++) if (m & (1 << i)) s.push(atributos[i]);
    out.push(s);
  }
  out.sort((a, b) => a.length - b.length);
  return out;
}

/** true se X determina todos os atributos de R (com as DFs do universo). */
export function superchave(X, R, dfs) {
  return contido(R, fecho(X, dfs));
}

/**
 * Chaves candidatas da tabela R (superchaves mínimas), usando as DFs F do
 * universo. Para X contido em R, o fecho em relação à projeção de F sobre R
 * é igual a X+ (em F) intersectado com R; por isso não é preciso projetar.
 */
export function chavesCandidatas(R, dfs) {
  const attrs = canon(R);
  const chaves = [];
  for (const X of subconjuntos(attrs)) {
    if (chaves.some((k) => contido(k, X))) continue;
    if (superchave(X, attrs, dfs)) chaves.push(X);
  }
  return chaves;
}

/** Projeção das DFs sobre R (todas as DFs X -> A não triviais com X e A em R). */
export function projetar(dfs, R) {
  const attrs = canon(R);
  const out = [];
  for (const X of subconjuntos(attrs)) {
    const f = fecho(X, dfs);
    const para = attrs.filter((a) => f.has(a) && !X.includes(a));
    if (para.length) out.push({ de: X, para });
  }
  return coberturaMinima(out);
}

/** Texto de uma DF, ex.: "a, b → c". */
export function textoDF(df) {
  return `${canon(df.de).join(', ')} → ${canon(df.para).join(', ')}`;
}
