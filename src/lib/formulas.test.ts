import { describe, expect, it } from 'vitest'
import { FORMULAS, formatarResultado, valoresPadrao } from './formulas'

describe('catálogo de fórmulas', () => {
  it('tem pelo menos 50 fórmulas, com ids únicos', () => {
    expect(FORMULAS.length).toBeGreaterThanOrEqual(50)
    expect(new Set(FORMULAS.map((f) => f.id)).size).toBe(FORMULAS.length)
  })

  it('toda fórmula com os valores padrão retorna número finito ou NaN tratado (Snell)', () => {
    for (const formula of FORMULAS) {
      const resultado = formula.calcular(valoresPadrao(formula))
      // NaN só é aceitável na lei de Snell (reflexão total); o resto é finito
      if (formula.id === 'lei-de-snell') expect(Number.isNaN(resultado) || Number.isFinite(resultado)).toBe(true)
      else expect(Number.isFinite(resultado), formula.id).toBe(true)
    }
  })

  it('todas as entradas têm intervalo válido (min < padrão <= max, min < max)', () => {
    for (const formula of FORMULAS) {
      expect(formula.entradas.length, formula.id).toBeGreaterThan(0)
      for (const entrada of formula.entradas) {
        expect(entrada.min, `${formula.id}/${entrada.id}`).toBeLessThan(entrada.max)
        expect(entrada.padrao, `${formula.id}/${entrada.id}`).toBeGreaterThanOrEqual(entrada.min)
        expect(entrada.padrao, `${formula.id}/${entrada.id}`).toBeLessThanOrEqual(entrada.max)
      }
    }
  })
})

describe('valores conhecidos', () => {
  const calcular = (id: string, valores: Record<string, number>) => {
    const formula = FORMULAS.find((f) => f.id === id)!
    return formula.calcular({ ...valoresPadrao(formula), ...valores })
  }

  it('Lei de Ohm: 48 Ω × 0,25 A = 12 V', () => {
    expect(calcular('lei-de-ohm', { resistencia: 48, corrente: 0.25 })).toBeCloseTo(12)
  })

  it('energia cinética: ½·10·12² = 720 J', () => {
    expect(calcular('energia-cinetica', { massa: 10, velocidade: 12 })).toBeCloseTo(720)
  })

  it('gravidade da Terra a partir de M e R ≈ 9,8 m/s²', () => {
    expect(calcular('gravidade-superficie', {})).toBeCloseTo(9.8, 0)
  })

  it('pêndulo de 1 m na Terra: T ≈ 2 s', () => {
    expect(calcular('periodo-pendulo', { comprimento: 1, gravidade: 9.81 })).toBeCloseTo(2.006, 2)
  })

  it('dilatação do aço (α=12×10⁻⁶): 2 m · 50 °C ≈ 0,0012 m', () => {
    expect(calcular('dilatacao-linear', {})).toBeCloseTo(0.0012, 6)
  })

  it('resistores em paralelo: 100 ∥ 220 ∥ 470 ≈ 60 Ω', () => {
    expect(calcular('resistores-paralelo', {})).toBeCloseTo(60, 0)
  })

  it('conversão C→F: 25 °C = 77 °F', () => {
    expect(calcular('conversao-celsius-fahrenheit', { celsius: 25 })).toBeCloseTo(77)
  })
})

describe('formatarResultado', () => {
  it('formata escalas extremas sem quebrar', () => {
    expect(formatarResultado(NaN)).toBe('—')
    expect(formatarResultado(Infinity)).toBe('∞')
    expect(formatarResultado(0)).toBe('0,0000')
    expect(formatarResultado(0.0012)).toContain('10^-3')
    expect(formatarResultado(1234.5)).toBe('1.235')
  })
})
