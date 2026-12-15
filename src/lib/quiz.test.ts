import { describe, expect, it } from 'vitest'
import { FORMULAS } from './formulas'
import { conferirResposta, embaralhar, gerarPergunta, pontuarResposta } from './quiz'

// PRNG determinístico para testes reprodutíveis
function rngComSemente(semente: number) {
  let s = semente
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

describe('gerarPergunta', () => {
  it('gera 4 alternativas distintas, uma correta, em 60 perguntas', () => {
    const rnd = rngComSemente(42)
    for (let i = 0; i < 60; i++) {
      const p = gerarPergunta(rnd)
      expect(p.alternativas, p.formula.id).toHaveLength(4)
      expect(new Set(p.alternativas.map((a) => Number(a.toPrecision(6))))).toHaveLength(4)
      expect(p.alternativas[p.indiceCorreto]).toBe(p.resposta)
      expect(Number.isFinite(p.resposta)).toBe(true)
      expect(FORMULAS).toContain(p.formula)
    }
  })

  it('respeita a categoria quando pedida', () => {
    const rnd = rngComSemente(7)
    for (let i = 0; i < 15; i++) {
      expect(gerarPergunta(rnd, 'Eletricidade').formula.categoria).toBe('Eletricidade')
    }
  })

  it('explicação traz a substituição e a unidade', () => {
    const p = gerarPergunta(rngComSemente(99))
    expect(p.explicacao).toContain(p.formula.notacao)
    expect(p.explicacao).toContain(p.formula.unidade)
  })
})

describe('conferirResposta e pontuarResposta', () => {
  it('confere pelo índice correto', () => {
    const p = gerarPergunta(rngComSemente(3))
    expect(conferirResposta(p, p.indiceCorreto)).toBe(true)
    expect(conferirResposta(p, (p.indiceCorreto + 1) % 4)).toBe(false)
  })

  it('pontua 100 na primeira, cresce com a sequência e zera no erro', () => {
    expect(pontuarResposta(true, 0)).toEqual({ pontos: 100, sequencia: 1 })
    expect(pontuarResposta(true, 1).pontos).toBe(110)
    expect(pontuarResposta(true, 20).pontos).toBe(200)
    expect(pontuarResposta(false, 5)).toEqual({ pontos: 0, sequencia: 0 })
  })

  it('embaralhar não perde nem duplica itens', () => {
    const itens = embaralhar([1, 2, 3, 4, 5], rngComSemente(1))
    expect([...itens].sort()).toEqual([1, 2, 3, 4, 5])
  })
})
