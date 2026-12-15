# Laboratório de Física — M-1000

Simuladores interativos de cinemática feitos com **React + TypeScript + Vite**, parte do portfólio de [Kaike Guerlinguer (@M100-ROSE)](https://github.com/M100-ROSE). Depois de remover a seção estática de “Cosmos” do site M-1000, o estudo de física ganhou um laboratório próprio — onde dá para mexer nos parâmetros e ver as fórmulas acontecerem.

## Simuladores

1. **Queda livre** — altura inicial, velocidade inicial e gravidade por planeta (Terra, Lua, Marte, Júpiter), com rastro, seta de velocidade e régua de alturas.
2. **Movimento retilíneo (MRU/MUV)** — carrinho em uma trilha de 100 m; com `a = 0` é MRU, com aceleração vira MUV (o tipo é indicado em tempo real).
3. **Lançamento de projétil** — velocidade, ângulo e gravidade, com trajetória parabólica tracejada, altura máxima e alcance marcados.
4. **Explorar fórmulas** — catálogo com **68 fórmulas visualizáveis** (cinemática, dinâmica, energia, rotação/MCU, gravitação, ondas, termologia, hidrostática, eletricidade, óptica e fluidos): busque por nome ou categoria, mexa nas variáveis e veja o gráfico, a onda, o círculo ou a barra responderem ao vivo, com a fórmula e a substituição dos valores.
5. **Quiz de fórmulas** — perguntas sorteadas do mesmo catálogo com valores aleatórios e 4 alternativas: pontos, sequência 🔥 com bônus, precisão, recorde salvo e explicação com a substituição completa a cada resposta.

Cada simulador mostra as fórmulas utilizadas e um painel de resultados ao vivo (posição, velocidade, tempo de voo, alcance...).

## Tecnologias

- **React + TypeScript** (front-end)
- **Vite** (dev server e build; `base: './'` para funcionar no GitHub Pages e no Render)
- **Canvas 2D** (animações via `requestAnimationFrame`)
- **Vitest** (testes das fórmulas)
- **GitHub Actions** (testes + build + deploy no GitHub Pages a cada push na `main`)

As fórmulas ficam isoladas em `src/lib/fisica.ts` (simuladores animados) e `src/lib/formulas.ts` (catálogo do explorador) como funções puras — é o que permite testá-las sem montar a interface.

## Como rodar

```bash
npm install
npm run dev     # desenvolvimento
npm test        # testes das fórmulas (Vitest)
npm run build   # build de produção em dist/
```

## Estrutura

```
src/
  lib/fisica.ts            # fórmulas puras (queda livre, MRU/MUV, projétil)
  lib/fisica.test.ts       # testes Vitest
  lib/formulas.ts          # catálogo das 68 fórmulas do explorador
  lib/formulas.test.ts     # testes do catálogo (contagem, padrões, valores)
  lib/quiz.ts              # geração de perguntas, alternativas e pontuação do quiz
  lib/quiz.test.ts         # testes do quiz (alternativas, categorias, pontuação)
  hooks/usarTempo.ts       # relógio da animação (requestAnimationFrame)
  componentes/
    Controles.tsx          # slider, seletor de gravidade e botões
    SimuladorQuedaLivre.tsx
    SimuladorMovimento.tsx
    SimuladorProjetil.tsx
    SimuladorExplorador.tsx # busca + visualização animada das 68 fórmulas
    SimuladorQuiz.tsx       # quiz com placar, sequência e explicação
  App.tsx                  # casca com abas entre simuladores
  index.css                # tema (preto + amarelo, mesmo do portfólio M-1000)
```
