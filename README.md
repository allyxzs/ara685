<p align="center">
  <img src="assets/demo.gif" alt="ARA 685 em ação: a fita perfurada da pianola avançando passo a passo" width="720">
</p>

<h1 align="center">ARA 685 · Macros Universais</h1>

<p align="center">
  <img src="assets/logo.svg" alt="Logo do ARA 685" width="96">
</p>

<p align="center"><em>Sequências de ações reutilizáveis em qualquer app — a fita perfurada passa pela pianola, e nada executa de verdade.</em></p>

<p align="center">Família ARA 6xx · Automação &amp; Integrações · TypeScript (Node 22+, só biblioteca padrão, zero dependências) · local e privado, só em <code>127.0.0.1:6850</code></p>

## O que é

O 685 é a sua biblioteca de macros: sequências de passos que você
reutiliza em qualquer aplicativo, escritas uma vez e parametrizadas
para cada uso. Como a fita de uma pianola, a macro é a partitura —
passos perfurados em ordem — e o 685 **toca a fita em simulação**:
mostra o trace passo a passo, com tempos estimados, sem abrir app,
pressionar tecla ou rodar comando algum. Você confere a sequência
inteira antes de confiar nela em qualquer automação de verdade.

- **Passos parametrizados** — qualquer campo aceita `{{variavel}}`,
  substituída pelos parâmetros da chamada, com valores padrão
  declarados na macro. Variável sem valor é erro claro, não silêncio.
- **Composição** — uma macro chama outra (`tipo: "macro"`), passando
  parâmetros; ciclos diretos e indiretos (macro chamando a si mesma)
  são detectados na validação e barram a simulação com o caminho do
  ciclo (`a → b → a`).
- **Condições** — `se` variável `==`, `!=`, `contem`, `>` ou `<` valor:
  roda o ramo `entao` e marca o `senao` como pulado no trace (e
  vice-versa).
- **Simulação dry-run** — trace numerado com profundidade de
  composição, tempo estimado por passo (abrir 1,2 s, tecla 180 ms,
  texto 45 ms/caractere, clique 350 ms, espera o próprio `ms`,
  comando 800 ms…), total, passos simulados/pulados e estatísticas
  de uso por macro na simulação.
- **Biblioteca** — validação completa (duplicadas, referências
  quebradas, passos incompletos, ciclos, avisos de variável não
  declarada ou parâmetro não usado), busca por tag e busca livre sem
  acento/caixa, estatísticas (passos por tipo, macros por tag, macro
  mais chamada, profundidade de composição, variáveis mais usadas).

### Tipos de passo

| tipo | campo | o que descreve |
|---|---|---|
| `abrir` | `alvo` | abrir um app ou endereço |
| `tecla` | `valor` | pressionar um atalho (`ctrl+shift+p`) |
| `texto` | `valor` | digitar um texto |
| `clique` | `alvo` | clicar num alvo nomeado |
| `espera` | `ms` | aguardar milissegundos |
| `comando` | `valor` | um comando — **só descrito, nunca executado** |
| `definir` | `variavel`, `valor` | gravar uma variável para os passos seguintes |
| `macro` | `macro`, `parametros` | chamar outra macro da biblioteca |
| `condicao` | `se`, `entao`, `senao` | desviar conforme uma variável |

## A pianola

A interface é o objeto: gabinete de madeira escura, placa de latão,
a fita de papel creme correndo entre dois cilindros sob a barra de
leitura. Cada passo da simulação é um furo alongado, colorido pelo
tipo; passo pulado pela condição é furo vazado, tracejado. Clique
num furo para ler o passo, escolha um rolo no catálogo, ajuste
`projeto`/`modo` e toque a fita de novo.

<p align="center">
  <img src="assets/print.png" alt="A pianola do ARA 685 com a fita da macro comecar-o-dia" width="840">
</p>

<p align="center">
  <img src="assets/grafico.svg" alt="Gráfico da fita: furos por tipo de passo e tempo estimado por macro" width="840">
</p>

## Demonstração

`./bin/ara685 demo` roda offline, com biblioteca fictícia fixa
(data de referência 2026-12-15). Saída real:

```text
ARA 685 · Macros Universais — demo (dry-run, nada é executado)
Data de referência: 2026-12-15 · biblioteca fictícia local

Biblioteca: 4 macros, 20 passos, profundidade de composição 2, validação ok
Busca pela tag "trabalho": preparar-editor, silenciar-avisos, comecar-o-dia
Macro mais chamada por outras: preparar-editor

Simulação de "comecar-o-dia" com projeto="ara685", modo="foco":
   1. [simulado]   10 ms  definir saudacao = "Bom dia, Thiago"
   2. [simulado]    0 ms  chamar macro "preparar-editor" (projeto="ara685", arquivo="notas-de-hoje.md")
   3. [simulado]  1,20 s    abrir editor de código
   4. [simulado]  900 ms    esperar 900 ms
   5. [simulado]  180 ms    tecla ctrl+p
   6. [simulado]  1,03 s    digitar "ara685/notas-de-hoje.md"
   7. [simulado]  180 ms    tecla enter
   8. [simulado]    5 ms  se modo == "foco" (atual: "foco") → verdadeiro
   9. [simulado]    0 ms  chamar macro "silenciar-avisos" (minutos="90")
  10. [simulado]  350 ms    clicar em ícone de notificações
  11. [simulado]  350 ms    clicar em botão não perturbe por 90 min
  12. [simulado]  180 ms    tecla ctrl+shift+m
  13. [simulado]  1,57 s  digitar "Bom dia, Thiago — modo foco ligado."
  14. [pulado  ]      —  abrir app de conversa da equipe
  15. [pulado  ]      —  digitar "Bom dia, Thiago, pessoal!"
  16. [simulado]  800 ms  comando (só descrito, nunca executado): git -C ara685 status

Total estimado: 6,76 s · 14 passos simulados, 2 pulados pela condição
Uso nesta simulação: comecar-o-dia ×1, preparar-editor ×1, silenciar-avisos ×1

Com modo="conversa", o outro ramo roda: 11 passos, 2 pulados, total 6,63 s.

Isto foi só a fita passando pela pianola: nenhum app abriu,
nenhuma tecla foi pressionada e nenhum comando rodou.
```

## Como rodar

Requer Node 22+ (type stripping nativo). Sem `npm install`: zero
dependências.

```sh
./bin/ara685 demo
./bin/ara685 simular exemplo/biblioteca.json --macro comecar-o-dia --param projeto=ara685 --param modo=foco
./bin/ara685 simular exemplo/biblioteca.json --macro comecar-o-dia --param projeto=ara685 --param modo=conversa --json
./bin/ara685 validar exemplo/biblioteca.json
./bin/ara685 buscar exemplo/biblioteca.json --tag trabalho
./bin/ara685 buscar exemplo/biblioteca.json editor
./bin/ara685 grafico > assets/grafico.svg
./bin/ara685 serve            # pianola em http://127.0.0.1:6850/
./bin/ara685 --version
```

Ou pelos atalhos do `Makefile`: `make demo`, `make test`,
`make grafico`, `make serve`, `make assets`, `make check`.

### Formato da biblioteca

Um JSON com a lista `macros` (veja
[`exemplo/biblioteca.json`](exemplo/biblioteca.json)):

```json
{
  "macros": [
    {
      "nome": "preparar-editor",
      "descricao": "Abre o editor no projeto",
      "tags": ["editor", "trabalho"],
      "parametros": { "projeto": "projeto-sem-nome", "arquivo": "README.md" },
      "passos": [
        { "tipo": "abrir", "alvo": "editor de código" },
        { "tipo": "tecla", "valor": "ctrl+p" },
        { "tipo": "texto", "valor": "{{projeto}}/{{arquivo}}" }
      ]
    }
  ]
}
```

Parâmetro declarado com padrão `""` significa "sem padrão": precisa
vir da chamada (`--param` ou `parametros` de quem chama).

## API local

Servidor só em `127.0.0.1:6850`, sem rede externa:

| rota | o que faz |
|---|---|
| `GET /` | a pianola (página) |
| `GET /api/health` | `{"ok":true,"agente":"ara685","porta":6850}` |
| `GET /api/demo` | biblioteca, validação, simulações e estatísticas da demo |
| `POST /api/simular` | `{"biblioteca": {...}, "macro": "nome", "parametros": {"k": "v"}}` → trace dry-run (sem `biblioteca`, usa a da demo) |
| `POST /api/validar` | validação + estatísticas da biblioteca enviada |
| `POST /api/buscar` | `{"tag": "trabalho"}` ou `{"termo": "editor"}` → nomes das macros |

## Testes

```sh
make check   # testes + gráfico determinístico (diff) + demo + exemplo
```

32 testes com `node --test tests/*.test.ts` cobrindo substituição de
variáveis, composição, os cinco operadores de condição, detecção de
ciclo, validação, busca, estatísticas, demo/gráfico determinísticos,
o exemplo em `exemplo/` e o servidor (health, página, demo,
simular, validar, buscar, 404/405).

## Privacidade

Tudo local: a biblioteca é um arquivo seu, a simulação é cálculo
puro nesta máquina e o servidor escuta só em `127.0.0.1`. Sem CDN,
sem telemetria, sem conta. E o ponto central do desenho: **o 685
nunca executa passo algum** — o passo `comando` é apenas descrito no
trace. Ele é a partitura e o ensaio, não o pianista.

## Licença

MIT — Copyright (c) 2026 allyxzs. Veja [LICENSE](LICENSE).
