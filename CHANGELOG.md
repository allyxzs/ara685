# Changelog

## 1.0.0 — 2026-12-15

- Lançamento do ARA 685 Macros Universais: sequências de ações
  reutilizáveis em qualquer app, locais e privadas, em TypeScript
  (Node 22+, só stdlib, zero dependências).
- Biblioteca de macros em JSON com passos parametrizados
  (`{{variavel}}` substituída, com padrões declarados), composição
  (macro chama macro, com detecção de ciclo direto e indireto) e
  condições (`se` variável `==`/`!=`/`contem`/`>`/`<` valor, ramos
  `entao`/`senao`).
- Simulação dry-run com trace passo a passo, tempos estimados por
  tipo de passo, passos pulados marcados e estatísticas de uso por
  macro. Nada é executado de verdade: nenhum app abre, nenhuma tecla
  é pressionada e o passo `comando` é só descrito.
- Validação da biblioteca (duplicadas, referências quebradas, passos
  incompletos, ciclos, avisos de variável não declarada), busca por
  tag e busca livre sem acento/caixa, estatísticas (passos por tipo,
  macros por tag, mais chamada, profundidade de composição).
- Interface-objeto: pianola de madeira escura com placa de latão,
  fita de papel creme entre dois cilindros, furos coloridos por tipo
  de passo (vazados quando pulados), barra de leitura, catálogo de
  rolos e folha da simulação. Servidor só em `127.0.0.1:6850`, com
  API JSON (`/api/health`, `/api/demo`, `POST /api/simular`,
  `POST /api/validar`, `POST /api/buscar`).
- CLI com `demo` determinística offline, `simular`, `validar`,
  `buscar`, `grafico`, `serve`, `--version` e `--help`.
