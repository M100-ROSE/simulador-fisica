# Laboratório de Física — M-1000

Simuladores interativos de cinemática feitos com **React + TypeScript + Vite**, parte do portfólio de [Kaike Guerlinguer (@M100-ROSE)](https://github.com/M100-ROSE). Depois de remover a seção estática de “Cosmos” do site M-1000, o estudo de física ganhou um laboratório próprio — onde dá para mexer nos parâmetros e ver as fórmulas acontecerem.

## Novidades

### Pêndulo simples (novo simulador)

Experimento animado em canvas da oscilação de um pêndulo, fiel à aba **Pêndulo** do app:

- **Controles** — sliders acessíveis (com `<label>` e valor exibido) para **comprimento L** (0,3–2,0 m), **gravidade g** (1–25 m/s², com botões de predefinição Terra/Lua/Marte/Júpiter) e **ângulo inicial** (−75° a +75°). O ângulo também pode ser ajustado **arrastando ou clicando na bobina** no desenho (ao soltar, o pêndulo balança a partir dali), pelo **slider** ou pelas **setas ←/→** com o canvas focado (Shift = 5°).
- **Animação** — botões **Reproduzir/Pausar/Continuar** e **Reiniciar**, mais velocidade da animação em **0,5× / 1× / 2×**. A integração avança em subpassos fixos de 1/480 s (Runge–Kutta 4), independente da taxa de quadros da tela.
- **Painel de resultados** — período teórico, **período medido** na animação (intervalo entre passagens pelo ponto mais baixo no mesmo sentido, com interpolação do instante da travessia; fica “a medir…” até a segunda travessia), diferença percentual entre eles, ângulo atual e as energias instantâneas **cinética**, **potencial** e **mecânica total** (bobina de massa fixa de 1 kg — a massa não entra no período).

Fórmulas exibidas no simulador:

| Fórmula | Expressão | Observação |
| --- | --- | --- |
| Período teórico | `T = 2π √(L / g)` | aproximação de **pequenos ângulos**; com ângulos grandes o período real medido é um pouco maior |
| Energia cinética | `Ec = ½·m·(L·ω)²` | ω é a velocidade angular (≈ 0 na soltura, máxima no ponto mais baixo) |
| Energia potencial | `Ep = m·g·L·(1 − cos θ)` | zero no ponto mais baixo; máxima na soltura |
| Energia mecânica | `E = Ec + Ep` | constante na simulação (sem atrito) — Ec e Ep só trocam entre si |

A física mora em `src/lib/fisica.ts` como funções puras exportáveis — `periodoTeorico(L, g)`, `passoPendulo(estado, params, dt)`, `aceleracaoAngularPendulo`, `energiaCineticaPendulo`, `energiaPotencialPendulo`, `energiaMecanicaPendulo`, `velocidadeLinearPendulo` e `periodoMedidoPendulo` — cobertas por testes em `src/lib/fisica.test.ts` (período de L = 1 m ≈ 2,006 s, conservação de energia com passo fixo e integração estável a 60°).

## Simuladores

1. **Queda livre** — altura inicial, velocidade inicial e gravidade por planeta (Terra, Lua, Marte, Júpiter), com rastro, seta de velocidade e régua de alturas.
2. **Movimento retilíneo (MRU/MUV)** — carrinho em uma trilha de 100 m; com `a = 0` é MRU, com aceleração vira MUV (o tipo é indicado em tempo real).
3. **Lançamento de projétil** — velocidade, ângulo e gravidade, com trajetória parabólica tracejada, altura máxima e alcance marcados.
4. **Explorar fórmulas** — catálogo com **68 fórmulas visualizáveis** (cinemática, dinâmica, energia, rotação/MCU, gravitação, ondas, termologia, hidrostática, eletricidade, óptica e fluidos): busque por nome ou categoria, mexa nas variáveis e veja o gráfico, a onda, o círculo ou a barra responderem ao vivo, com a fórmula e a substituição dos valores.
5. **Quiz de fórmulas** — perguntas sorteadas do mesmo catálogo com valores aleatórios e 4 alternativas: pontos, sequência 🔥 com bônus, precisão, recorde salvo e explicação com a substituição completa a cada resposta.
6. **Pêndulo simples** — comprimento, gravidade e ângulo de soltura ajustáveis (sliders, arrastar a bobina ou setas do teclado), com período teórico × medido, energias cinética/potencial e velocidade 0,5×/1×/2×.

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
  lib/fisica.ts            # fórmulas puras (queda livre, MRU/MUV, projétil, pêndulo)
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
    SimuladorPendulo.tsx    # pêndulo simples (canvas interativo, período medido, energias)
    SimuladorExplorador.tsx # busca + visualização animada das 68 fórmulas
    SimuladorQuiz.tsx       # quiz com placar, sequência e explicação
  App.tsx                  # casca com abas entre simuladores
  index.css                # tema (preto + amarelo, mesmo do portfólio M-1000)
```
