import { FORMULAS, formatarResultado, type FormulaDef } from './formulas'

export interface PerguntaQuiz {
  formula: FormulaDef
  valores: Record<string, number>
  resposta: number
  alternativas: number[]
  indiceCorreto: number
  explicacao: string
}

type Aleatorio = () => number

function arredondarParaPasso(valor: number, passo: number): number {
  if (!Number.isFinite(passo) || passo <= 0) return valor
  const casas = Math.max(0, -Math.floor(Math.log10(passo)))
  return Number((Math.round(valor / passo) * passo).toFixed(Math.min(casas + 2, 10)))
}

function valorAleatorio(min: number, max: number, passo: number, rnd: Aleatorio): number {
  // evita extremos: usa 15%–85% do intervalo
  const bruto = min + (max - min) * (0.15 + rnd() * 0.7)
  return Math.min(max, Math.max(min, arredondarParaPasso(bruto, passo)))
}

export function embaralhar<T>(itens: T[], rnd: Aleatorio = Math.random): T[] {
  const copia = [...itens]
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[copia[i], copia[j]] = [copia[j], copia[i]]
  }
  return copia
}

function alternativasPara(resposta: number, rnd: Aleatorio): number[] {
  const fatores = embaralhar([0.5, 2, 0.8, 1.25, 1.6, 0.9, 1.1, 10, 0.1, 3], rnd)
  const base = Math.abs(resposta)
  const vistos = new Set([formatarResultado(resposta)])
  const saida = [resposta]
  for (const fator of fatores) {
    if (saida.length >= 4) break
    // distrator com sinal trocado quando fizer sentido também entra no bolo via fator
    let candidato = resposta === 0 ? fator - 0.7 : resposta * fator
    if (base > 0 && Math.abs(candidato) < base * 0.05) candidato = resposta * 0.35
    const chave = formatarResultado(candidato)
    if (vistos.has(chave) || !Number.isFinite(candidato)) continue
    vistos.add(chave)
    saida.push(candidato)
  }
  // completa se algum fator foi rejeitado (ex.: resposta 0)
  let extra = 1
  while (saida.length < 4) {
    const candidato = resposta + extra * (base > 0 ? base * 0.4 : 1)
    if (!vistos.has(formatarResultado(candidato))) {
      vistos.add(formatarResultado(candidato))
      saida.push(candidato)
    }
    extra++
  }
  return embaralhar(saida, rnd)
}

export function ehPerguntaValida(formula: FormulaDef, valores: Record<string, number>): boolean {
  const r = formula.calcular(valores)
  return Number.isFinite(r)
}

export function gerarPergunta(
  rnd: Aleatorio = Math.random,
  categoria?: string,
): PerguntaQuiz {
  const pool = FORMULAS.filter(
    (f) => !categoria || categoria === 'Todas' || f.categoria === categoria,
  )
  const candidatas = pool.length ? pool : FORMULAS

  for (let tentativa = 0; tentativa < 40; tentativa++) {
    const formula = candidatas[Math.floor(rnd() * candidatas.length)]
    const valores: Record<string, number> = {}
    for (const entrada of formula.entradas) {
      valores[entrada.id] = valorAleatorio(entrada.min, entrada.max, entrada.passo, rnd)
    }
    const resposta = formula.calcular(valores)
    if (!Number.isFinite(resposta)) continue
    // evita perguntas com resposta 0 chata demais na maioria dos casos
    if (resposta === 0 && rnd() < 0.8) continue

    const alternativas = alternativasPara(resposta, rnd)
    const substituicao = formula.entradas
      .map((e) => `${e.rotulo} = ${formatarResultado(valores[e.id])} ${e.unidade}`)
      .join(' · ')
    return {
      formula,
      valores,
      resposta,
      alternativas,
      indiceCorreto: alternativas.indexOf(resposta),
      explicacao: `${formula.notacao} → ${substituicao} ⇒ ${formatarResultado(resposta)} ${formula.unidade}. ${formula.descricao}`,
    }
  }
  // reserva: primeira fórmula com valores padrão (sempre válida no catálogo testado)
  const formula = FORMULAS[0]
  const valores = Object.fromEntries(formula.entradas.map((e) => [e.id, e.padrao]))
  const resposta = formula.calcular(valores)
  const alternativas = alternativasPara(resposta, rnd)
  return {
    formula,
    valores,
    resposta,
    alternativas,
    indiceCorreto: alternativas.indexOf(resposta),
    explicacao: `${formula.notacao} ⇒ ${formatarResultado(resposta)} ${formula.unidade}. ${formula.descricao}`,
  }
}

export function conferirResposta(pergunta: PerguntaQuiz, indice: number): boolean {
  return indice === pergunta.indiceCorreto
}

export function pontuarResposta(acertou: boolean, sequenciaAtual: number): { pontos: number; sequencia: number } {
  if (!acertou) return { pontos: 0, sequencia: 0 }
  const sequencia = sequenciaAtual + 1
  // 100 base + bônus de sequência (10 por acerto seguido, teto de +100)
  return { pontos: 100 + Math.min(100, (sequencia - 1) * 10), sequencia }
}
