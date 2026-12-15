// macros.ts — núcleo do ARA 685 Macros Universais.
//
// Uma biblioteca é uma lista de macros nomeadas. Cada macro é uma
// sequência de passos reutilizável em qualquer app:
//
//   abrir     abre um app ou endereço (alvo)
//   tecla     pressiona um atalho (valor, ex.: "ctrl+shift+p")
//   texto     digita um texto (valor)
//   clique    clica num alvo nomeado ou coordenada (alvo)
//   espera    aguarda ms milissegundos
//   comando   descreve um comando (valor) — nunca executado aqui
//   definir   grava uma variável (variavel = valor)
//   macro     chama outra macro da biblioteca (composição)
//   condicao  se variável <operador> valor, roda "entao"; senão "senao"
//
// Passos são parametrizados: qualquer campo de texto aceita
// {{nome}}, substituído pelos parâmetros da chamada (com padrões
// declarados na macro). A simulação é um dry-run puro: monta o trace
// passo a passo com tempos estimados e NÃO executa nada de verdade —
// nenhum app abre, nenhuma tecla é pressionada, nenhum comando roda.
// Ciclos de composição (macro que chama a si mesma, direta ou
// indiretamente) são detectados na validação e na simulação.

export type TipoPasso =
  | "abrir"
  | "tecla"
  | "texto"
  | "clique"
  | "espera"
  | "comando"
  | "definir"
  | "macro"
  | "condicao";

export const TIPOS_PASSO: TipoPasso[] = [
  "abrir",
  "tecla",
  "texto",
  "clique",
  "espera",
  "comando",
  "definir",
  "macro",
  "condicao",
];

export type Operador = "==" | "!=" | "contem" | ">" | "<";

export interface Condicao {
  variavel: string;
  operador: Operador;
  valor: string;
}

export interface Passo {
  tipo: TipoPasso;
  alvo?: string;
  valor?: string;
  ms?: number;
  variavel?: string;
  macro?: string;
  parametros?: Record<string, string>;
  se?: Condicao;
  entao?: Passo[];
  senao?: Passo[];
}

export interface Macro {
  nome: string;
  descricao?: string;
  tags?: string[];
  /** Parâmetros declarados e seus valores padrão ("" = sem padrão). */
  parametros?: Record<string, string>;
  passos: Passo[];
}

export interface Biblioteca {
  macros: Macro[];
}

export class ErroMacro extends Error {}

const RE_VARIAVEL = /\{\{\s*([A-Za-z_][A-Za-z0-9_]*)\s*\}\}/g;
const RE_NOME = /^[a-z0-9][a-z0-9-]*$/;

/** Tempos estimados (ms) por tipo de passo, para o dry-run. */
export const TEMPO_BASE_MS: Record<TipoPasso, number> = {
  abrir: 1200,
  tecla: 180,
  texto: 0, // 45 ms por caractere, calculado à parte
  clique: 350,
  espera: 0, // o próprio ms do passo
  comando: 800,
  definir: 10,
  macro: 0,
  condicao: 5,
};
export const MS_POR_CARACTERE = 45;
export const PROFUNDIDADE_MAXIMA = 32;
export const PASSOS_MAXIMOS = 10000;

// ---------------------------------------------------------------------
// Variáveis {{nome}}
// ---------------------------------------------------------------------

/** Nomes de variáveis citados num texto, sem repetir, em ordem. */
export function variaveisDe(texto: string): string[] {
  const achadas: string[] = [];
  for (const m of texto.matchAll(RE_VARIAVEL)) {
    if (!achadas.includes(m[1])) achadas.push(m[1]);
  }
  return achadas;
}

/** Substitui {{nome}} pelos valores; variável sem valor é erro. */
export function substituir(
  texto: string,
  valores: Record<string, string>,
  contexto: string,
): string {
  return texto.replace(RE_VARIAVEL, (_todo, nome: string) => {
    if (!(nome in valores)) {
      throw new ErroMacro(
        `variável {{${nome}}} sem valor em ${contexto} — passe o parâmetro ou declare um padrão`,
      );
    }
    return valores[nome];
  });
}

function textosDoPasso(passo: Passo): string[] {
  const textos: string[] = [];
  for (const campo of [passo.alvo, passo.valor, passo.variavel]) {
    if (typeof campo === "string") textos.push(campo);
  }
  if (passo.parametros) textos.push(...Object.values(passo.parametros));
  if (passo.se) textos.push(passo.se.valor);
  return textos;
}

/** Todas as variáveis citadas nos passos (inclui ramos de condição). */
export function variaveisDaMacro(macro: Macro): string[] {
  const achadas: string[] = [];
  const visitar = (passos: Passo[]): void => {
    for (const passo of passos) {
      for (const texto of textosDoPasso(passo)) {
        for (const nome of variaveisDe(texto)) {
          if (!achadas.includes(nome)) achadas.push(nome);
        }
      }
      if (passo.entao) visitar(passo.entao);
      if (passo.senao) visitar(passo.senao);
    }
  };
  visitar(macro.passos);
  return achadas;
}

// ---------------------------------------------------------------------
// Validação da biblioteca
// ---------------------------------------------------------------------

export interface Problema {
  macro: string;
  mensagem: string;
}

export interface ResultadoValidacao {
  ok: boolean;
  problemas: Problema[];
  avisos: Problema[];
}

function validarPasso(
  passo: Passo,
  nomeMacro: string,
  nomes: Set<string>,
  problemas: Problema[],
  caminho: string,
): void {
  const onde = `${caminho} da macro "${nomeMacro}"`;
  if (!TIPOS_PASSO.includes(passo.tipo)) {
    problemas.push({ macro: nomeMacro, mensagem: `${onde}: tipo desconhecido "${String(passo.tipo)}"` });
    return;
  }
  const exige = (campo: string, valor: unknown): void => {
    if (typeof valor !== "string" || valor.trim() === "") {
      problemas.push({ macro: nomeMacro, mensagem: `${onde}: passo ${passo.tipo} exige o campo "${campo}"` });
    }
  };
  switch (passo.tipo) {
    case "abrir":
    case "clique":
      exige("alvo", passo.alvo);
      break;
    case "tecla":
    case "texto":
    case "comando":
      exige("valor", passo.valor);
      break;
    case "espera":
      if (typeof passo.ms !== "number" || !Number.isFinite(passo.ms) || passo.ms < 0 || passo.ms > 600000) {
        problemas.push({ macro: nomeMacro, mensagem: `${onde}: espera exige ms entre 0 e 600000` });
      }
      break;
    case "definir":
      exige("variavel", passo.variavel);
      if (typeof passo.valor !== "string") {
        problemas.push({ macro: nomeMacro, mensagem: `${onde}: definir exige o campo "valor"` });
      }
      break;
    case "macro":
      exige("macro", passo.macro);
      if (passo.macro && !nomes.has(passo.macro)) {
        problemas.push({ macro: nomeMacro, mensagem: `${onde}: chama a macro inexistente "${passo.macro}"` });
      }
      break;
    case "condicao": {
      if (!passo.se || typeof passo.se.variavel !== "string" || passo.se.variavel === "") {
        problemas.push({ macro: nomeMacro, mensagem: `${onde}: condicao exige se.variavel` });
      } else if (!["==", "!=", "contem", ">", "<"].includes(passo.se.operador)) {
        problemas.push({ macro: nomeMacro, mensagem: `${onde}: operador inválido "${String(passo.se.operador)}"` });
      }
      if (!Array.isArray(passo.entao) || passo.entao.length === 0) {
        problemas.push({ macro: nomeMacro, mensagem: `${onde}: condicao exige ao menos um passo em "entao"` });
      } else {
        passo.entao.forEach((p, i) => validarPasso(p, nomeMacro, nomes, problemas, `${caminho}.entao[${i}]`));
      }
      if (passo.senao) {
        passo.senao.forEach((p, i) => validarPasso(p, nomeMacro, nomes, problemas, `${caminho}.senao[${i}]`));
      }
      break;
    }
  }
}

/** Chamadas diretas (nomes) que uma macro faz a outras, sem repetir. */
export function chamadasDiretas(macro: Macro): string[] {
  const achadas: string[] = [];
  const visitar = (passos: Passo[]): void => {
    for (const passo of passos) {
      if (passo.tipo === "macro" && passo.macro && !achadas.includes(passo.macro)) {
        achadas.push(passo.macro);
      }
      if (passo.entao) visitar(passo.entao);
      if (passo.senao) visitar(passo.senao);
    }
  };
  visitar(macro.passos);
  return achadas;
}

/** Ciclos de composição, cada um como caminho "a → b → a". */
export function detectarCiclos(biblioteca: Biblioteca): string[][] {
  const porNome = new Map(biblioteca.macros.map((m) => [m.nome, m]));
  const ciclos: string[][] = [];
  const vistos = new Set<string>();
  const estado = new Map<string, "visitando" | "pronto">();
  const pilha: string[] = [];

  const dfs = (nome: string): void => {
    estado.set(nome, "visitando");
    pilha.push(nome);
    const macro = porNome.get(nome);
    if (macro) {
      for (const chamada of chamadasDiretas(macro)) {
        if (!porNome.has(chamada)) continue;
        if (estado.get(chamada) === "visitando") {
          const inicio = pilha.indexOf(chamada);
          const ciclo = [...pilha.slice(inicio), chamada];
          const chave = [...new Set(ciclo)].sort().join("|");
          if (!vistos.has(chave)) {
            vistos.add(chave);
            ciclos.push(ciclo);
          }
        } else if (!estado.has(chamada)) {
          dfs(chamada);
        }
      }
    }
    pilha.pop();
    estado.set(nome, "pronto");
  };

  for (const macro of biblioteca.macros) {
    if (!estado.has(macro.nome)) dfs(macro.nome);
  }
  return ciclos;
}

export function validarBiblioteca(biblioteca: Biblioteca): ResultadoValidacao {
  const problemas: Problema[] = [];
  const avisos: Problema[] = [];
  if (!biblioteca || !Array.isArray(biblioteca.macros)) {
    return {
      ok: false,
      problemas: [{ macro: "", mensagem: 'a biblioteca precisa ser um objeto com a lista "macros"' }],
      avisos,
    };
  }
  const nomes = new Set<string>();
  for (const macro of biblioteca.macros) {
    if (typeof macro.nome !== "string" || !RE_NOME.test(macro.nome)) {
      problemas.push({
        macro: String(macro.nome ?? ""),
        mensagem: `nome de macro inválido "${String(macro.nome)}" (use minúsculas, dígitos e hífens)`,
      });
      continue;
    }
    if (nomes.has(macro.nome)) {
      problemas.push({ macro: macro.nome, mensagem: `macro "${macro.nome}" duplicada na biblioteca` });
    }
    nomes.add(macro.nome);
  }
  for (const macro of biblioteca.macros) {
    if (!Array.isArray(macro.passos) || macro.passos.length === 0) {
      problemas.push({ macro: macro.nome, mensagem: `macro "${macro.nome}" sem passos` });
      continue;
    }
    macro.passos.forEach((passo, i) =>
      validarPasso(passo, macro.nome, nomes, problemas, `passo ${i + 1}`),
    );
    const declaradas = new Set(Object.keys(macro.parametros ?? {}));
    for (const nome of variaveisDaMacro(macro)) {
      if (!declaradas.has(nome)) {
        avisos.push({
          macro: macro.nome,
          mensagem: `variável {{${nome}}} usada sem parâmetro declarado em "${macro.nome}" (precisa vir da chamada)`,
        });
      }
    }
    for (const nome of declaradas) {
      if (!variaveisDaMacro(macro).includes(nome)) {
        avisos.push({
          macro: macro.nome,
          mensagem: `parâmetro "${nome}" declarado em "${macro.nome}" mas nunca usado`,
        });
      }
    }
  }
  for (const ciclo of detectarCiclos(biblioteca)) {
    problemas.push({
      macro: ciclo[0],
      mensagem: `ciclo de composição: ${ciclo.join(" → ")} (macro chamando a si mesma)`,
    });
  }
  return { ok: problemas.length === 0, problemas, avisos };
}

/** Aceita o JSON cru (objeto) e devolve a biblioteca tipada. */
export function bibliotecaDeJson(dados: unknown): Biblioteca {
  if (typeof dados !== "object" || dados === null) {
    throw new ErroMacro('a biblioteca precisa ser um objeto JSON com a lista "macros"');
  }
  const macros = (dados as Record<string, unknown>).macros;
  if (!Array.isArray(macros)) {
    throw new ErroMacro('a biblioteca precisa da lista "macros"');
  }
  return { macros: macros as Macro[] };
}

// ---------------------------------------------------------------------
// Busca e estatísticas da biblioteca
// ---------------------------------------------------------------------

function normalizar(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

export function buscarPorTag(biblioteca: Biblioteca, tag: string): Macro[] {
  const alvo = normalizar(tag.trim());
  return biblioteca.macros.filter((m) =>
    (m.tags ?? []).some((t) => normalizar(t) === alvo),
  );
}

/** Busca livre em nome, descrição e tags (sem acento/caixa). */
export function buscar(biblioteca: Biblioteca, termo: string): Macro[] {
  const alvo = normalizar(termo.trim());
  if (alvo === "") return [...biblioteca.macros];
  return biblioteca.macros.filter((m) =>
    normalizar([m.nome, m.descricao ?? "", ...(m.tags ?? [])].join(" ")).includes(alvo),
  );
}

export interface Estatisticas {
  totalMacros: number;
  totalPassos: number;
  passosPorTipo: Record<string, number>;
  macrosPorTag: Record<string, number>;
  /** Quantas vezes cada macro é chamada por outras (composição). */
  chamadasRecebidas: Record<string, number>;
  maisChamada: string | null;
  profundidadeMaxima: number;
  variaveisMaisUsadas: { nome: string; usos: number }[];
}

function contarPassos(passos: Passo[], porTipo: Record<string, number>): number {
  let total = 0;
  for (const passo of passos) {
    total += 1;
    porTipo[passo.tipo] = (porTipo[passo.tipo] ?? 0) + 1;
    if (passo.entao) total += contarPassos(passo.entao, porTipo);
    if (passo.senao) total += contarPassos(passo.senao, porTipo);
  }
  return total;
}

export function estatisticas(biblioteca: Biblioteca): Estatisticas {
  const passosPorTipo: Record<string, number> = {};
  const macrosPorTag: Record<string, number> = {};
  const chamadasRecebidas: Record<string, number> = {};
  const usosVariavel = new Map<string, number>();
  let totalPassos = 0;

  for (const macro of biblioteca.macros) {
    totalPassos += contarPassos(macro.passos, passosPorTipo);
    for (const tag of macro.tags ?? []) {
      macrosPorTag[tag] = (macrosPorTag[tag] ?? 0) + 1;
    }
    for (const chamada of chamadasDiretas(macro)) {
      chamadasRecebidas[chamada] = (chamadasRecebidas[chamada] ?? 0) + 1;
    }
    for (const nome of variaveisDaMacro(macro)) {
      usosVariavel.set(nome, (usosVariavel.get(nome) ?? 0) + 1);
    }
  }

  const porNome = new Map(biblioteca.macros.map((m) => [m.nome, m]));
  const profundidade = (nome: string, vistos: Set<string>): number => {
    if (vistos.has(nome)) return 0; // ciclo: não desce mais
    const macro = porNome.get(nome);
    if (!macro) return 0;
    const chamadas = chamadasDiretas(macro);
    if (chamadas.length === 0) return 1;
    const novo = new Set(vistos).add(nome);
    return 1 + Math.max(...chamadas.map((c) => profundidade(c, novo)));
  };
  const profundidadeMaxima =
    biblioteca.macros.length === 0
      ? 0
      : Math.max(...biblioteca.macros.map((m) => profundidade(m.nome, new Set())));

  let maisChamada: string | null = null;
  let maior = 0;
  for (const [nome, vezes] of Object.entries(chamadasRecebidas)) {
    if (vezes > maior) {
      maior = vezes;
      maisChamada = nome;
    }
  }

  return {
    totalMacros: biblioteca.macros.length,
    totalPassos,
    passosPorTipo,
    macrosPorTag,
    chamadasRecebidas,
    maisChamada,
    profundidadeMaxima,
    variaveisMaisUsadas: [...usosVariavel.entries()]
      .map(([nome, usos]) => ({ nome, usos }))
      .sort((a, b) => b.usos - a.usos || a.nome.localeCompare(b.nome)),
  };
}

// ---------------------------------------------------------------------
// Simulação (dry-run com trace)
// ---------------------------------------------------------------------

export interface EntradaTrace {
  ordem: number;
  profundidade: number;
  macro: string;
  tipo: TipoPasso;
  descricao: string;
  duracaoMs: number;
  inicioMs: number;
  status: "simulado" | "pulado";
}

export interface ResultadoSimulacao {
  macro: string;
  parametros: Record<string, string>;
  trace: EntradaTrace[];
  duracaoTotalMs: number;
  passosSimulados: number;
  passosPulados: number;
  /** Estatísticas de uso nesta simulação: execuções por macro. */
  usoPorMacro: Record<string, number>;
  dryRun: true;
}

function avaliarCondicao(
  condicao: Condicao,
  valores: Record<string, string>,
  contexto: string,
): { resultado: boolean; texto: string } {
  const atual = valores[condicao.variavel];
  if (atual === undefined) {
    throw new ErroMacro(
      `condição em ${contexto} lê a variável "${condicao.variavel}", que não tem valor`,
    );
  }
  const esperado = substituir(condicao.valor, valores, contexto);
  let resultado: boolean;
  switch (condicao.operador) {
    case "==":
      resultado = atual === esperado;
      break;
    case "!=":
      resultado = atual !== esperado;
      break;
    case "contem":
      resultado = atual.includes(esperado);
      break;
    case ">":
    case "<": {
      const a = Number(atual);
      const b = Number(esperado);
      if (Number.isNaN(a) || Number.isNaN(b)) {
        throw new ErroMacro(
          `condição "${condicao.variavel} ${condicao.operador} ${esperado}" em ${contexto} exige números (veio "${atual}")`,
        );
      }
      resultado = condicao.operador === ">" ? a > b : a < b;
      break;
    }
  }
  return {
    resultado,
    texto: `se ${condicao.variavel} ${condicao.operador} "${esperado}" (atual: "${atual}") → ${resultado ? "verdadeiro" : "falso"}`,
  };
}

function descrever(
  passo: Passo,
  valores: Record<string, string>,
  contexto: string,
): { descricao: string; duracaoMs: number } {
  const sub = (texto: string | undefined): string =>
    substituir(texto ?? "", valores, contexto);
  switch (passo.tipo) {
    case "abrir":
      return { descricao: `abrir ${sub(passo.alvo)}`, duracaoMs: TEMPO_BASE_MS.abrir };
    case "tecla":
      return { descricao: `tecla ${sub(passo.valor)}`, duracaoMs: TEMPO_BASE_MS.tecla };
    case "texto": {
      const texto = sub(passo.valor);
      return {
        descricao: `digitar "${texto}"`,
        duracaoMs: texto.length * MS_POR_CARACTERE,
      };
    }
    case "clique":
      return { descricao: `clicar em ${sub(passo.alvo)}`, duracaoMs: TEMPO_BASE_MS.clique };
    case "espera":
      return { descricao: `esperar ${passo.ms} ms`, duracaoMs: passo.ms ?? 0 };
    case "comando":
      return {
        descricao: `comando (só descrito, nunca executado): ${sub(passo.valor)}`,
        duracaoMs: TEMPO_BASE_MS.comando,
      };
    case "definir":
      return {
        descricao: `definir ${passo.variavel} = "${sub(passo.valor)}"`,
        duracaoMs: TEMPO_BASE_MS.definir,
      };
    case "macro":
      return { descricao: `chamar macro "${passo.macro}"`, duracaoMs: 0 };
    case "condicao":
      return { descricao: "condição", duracaoMs: TEMPO_BASE_MS.condicao };
  }
}

/**
 * Simula a macro nomeada sem executar nada: expande a composição,
 * substitui variáveis, avalia condições (o ramo não tomado entra no
 * trace como "pulado") e soma os tempos estimados.
 */
export function simular(
  biblioteca: Biblioteca,
  nomeMacro: string,
  parametros: Record<string, string> = {},
): ResultadoSimulacao {
  const validacao = validarBiblioteca(biblioteca);
  if (!validacao.ok) {
    throw new ErroMacro(
      `biblioteca inválida: ${validacao.problemas.map((p) => p.mensagem).join("; ")}`,
    );
  }
  const porNome = new Map(biblioteca.macros.map((m) => [m.nome, m]));
  if (!porNome.has(nomeMacro)) {
    throw new ErroMacro(
      `macro "${nomeMacro}" não existe na biblioteca (há: ${[...porNome.keys()].join(", ") || "nenhuma"})`,
    );
  }

  const trace: EntradaTrace[] = [];
  const usoPorMacro: Record<string, number> = {};
  let relogio = 0;
  let ordem = 0;

  const registrar = (
    profundidade: number,
    macro: string,
    tipo: TipoPasso,
    descricao: string,
    duracaoMs: number,
    status: "simulado" | "pulado",
  ): void => {
    ordem += 1;
    if (ordem > PASSOS_MAXIMOS) {
      throw new ErroMacro(`simulação passou de ${PASSOS_MAXIMOS} passos — pare e revise a macro`);
    }
    trace.push({
      ordem,
      profundidade,
      macro,
      tipo,
      descricao,
      duracaoMs: status === "pulado" ? 0 : duracaoMs,
      inicioMs: relogio,
      status,
    });
    if (status === "simulado") relogio += duracaoMs;
  };

  const registrarPulado = (
    passos: Passo[],
    profundidade: number,
    macro: string,
    valores: Record<string, string>,
  ): void => {
    for (const passo of passos) {
      let descricao: string;
      try {
        descricao =
          passo.tipo === "condicao"
            ? `condição pulada (se ${passo.se?.variavel} ${passo.se?.operador} "${passo.se?.valor}")`
            : descrever(passo, valores, `macro "${macro}"`).descricao;
      } catch {
        descricao = `passo ${passo.tipo} pulado`;
      }
      registrar(profundidade, macro, passo.tipo, descricao, 0, "pulado");
      if (passo.entao) registrarPulado(passo.entao, profundidade, macro, valores);
      if (passo.senao) registrarPulado(passo.senao, profundidade, macro, valores);
    }
  };

  const executar = (
    nome: string,
    recebidos: Record<string, string>,
    pilha: string[],
  ): void => {
    if (pilha.includes(nome)) {
      throw new ErroMacro(`ciclo de composição: ${[...pilha, nome].join(" → ")}`);
    }
    if (pilha.length >= PROFUNDIDADE_MAXIMA) {
      throw new ErroMacro(`composição funda demais (mais de ${PROFUNDIDADE_MAXIMA} níveis)`);
    }
    const macro = porNome.get(nome) as Macro;
    // Padrões declarados primeiro; o que a chamada passa vence.
    // Parâmetro declarado com padrão "" e não recebido fica sem valor.
    const valores: Record<string, string> = {};
    for (const [chave, padrao] of Object.entries(macro.parametros ?? {})) {
      if (padrao !== "") valores[chave] = padrao;
    }
    Object.assign(valores, recebidos);
    usoPorMacro[nome] = (usoPorMacro[nome] ?? 0) + 1;
    const profundidade = pilha.length;

    const rodarPassos = (passos: Passo[]): void => {
      for (const passo of passos) {
        const contexto = `macro "${nome}"`;
        if (passo.tipo === "condicao" && passo.se) {
          const { resultado, texto } = avaliarCondicao(passo.se, valores, contexto);
          registrar(profundidade, nome, "condicao", texto, TEMPO_BASE_MS.condicao, "simulado");
          const tomado = resultado ? passo.entao ?? [] : passo.senao ?? [];
          const pulado = resultado ? passo.senao ?? [] : passo.entao ?? [];
          rodarPassos(tomado);
          registrarPulado(pulado, profundidade, nome, valores);
        } else if (passo.tipo === "macro" && passo.macro) {
          const passados: Record<string, string> = {};
          for (const [chave, bruto] of Object.entries(passo.parametros ?? {})) {
            passados[chave] = substituir(bruto, valores, contexto);
          }
          const rotulo =
            Object.keys(passados).length > 0
              ? `chamar macro "${passo.macro}" (${Object.entries(passados)
                  .map(([k, v]) => `${k}="${v}"`)
                  .join(", ")})`
              : `chamar macro "${passo.macro}"`;
          registrar(profundidade, nome, "macro", rotulo, 0, "simulado");
          executar(passo.macro, passados, [...pilha, nome]);
        } else {
          const { descricao, duracaoMs } = descrever(passo, valores, contexto);
          registrar(profundidade, nome, passo.tipo, descricao, duracaoMs, "simulado");
          if (passo.tipo === "definir" && passo.variavel) {
            valores[passo.variavel] = substituir(passo.valor ?? "", valores, contexto);
          }
        }
      }
    };
    rodarPassos(macro.passos);
  };

  executar(nomeMacro, parametros, []);

  return {
    macro: nomeMacro,
    parametros,
    trace,
    duracaoTotalMs: relogio,
    passosSimulados: trace.filter((e) => e.status === "simulado").length,
    passosPulados: trace.filter((e) => e.status === "pulado").length,
    usoPorMacro,
    dryRun: true,
  };
}

export function formatarMs(ms: number): string {
  if (ms < 1000) return `${ms} ms`;
  return `${(ms / 1000).toFixed(2).replace(".", ",")} s`;
}
