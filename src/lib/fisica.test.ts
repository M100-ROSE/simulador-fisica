import { describe, expect, it } from 'vitest'
import {
  alcanceProjetil,
  alturaMaximaProjetil,
  alturaMaximaQueda,
  alturaQueda,
  GRAVIDADES,
  limitar,
  posicaoMovimento,
  posicaoProjetil,
  tempoQueda,
  tempoVooProjetil,
  tipoMovimento,
  velocidadeMovimento,
  velocidadeNoSolo,
  velocidadeQueda,
} from './fisica'

describe('queda livre', () => {
  it('tempo de queda de 20 m em queda livre (g = 9,81)', () => {
    const p = { alturaInicial: 20, velocidadeInicial: 0, gravidade: 9.81 }
    expect(tempoQueda(p)).toBeCloseTo(Math.sqrt((2 * 20) / 9.81), 6)
    expect(alturaQueda(p, tempoQueda(p))).toBeCloseTo(0, 6)
  })

  it('velocidade no solo com numeros redondos (g = 10)', () => {
    // h = 45 m, g = 10 -> t = 3 s -> v = -30 m/s
    const p = { alturaInicial: 45, velocidadeInicial: 0, gravidade: 10 }
    expect(tempoQueda(p)).toBeCloseTo(3, 6)
    expect(velocidadeNoSolo(p)).toBeCloseTo(-30, 6)
  })

  it('arremesso para cima atrasa a queda e tem altura maxima maior', () => {
    const p = { alturaInicial: 10, velocidadeInicial: 5, gravidade: 10 }
    expect(tempoQueda(p)).toBeCloseTo(2, 6) // (5 + sqrt(25 + 200)) / 10 = 2
    expect(alturaMaximaQueda(p)).toBeCloseTo(11.25, 6)
    expect(velocidadeQueda(p, 0.5)).toBeCloseTo(0, 6) // topo em t = v0/g
  })

  it('gravidade da Lua demora muito mais que a da Terra', () => {
    const terra = GRAVIDADES.find((g) => g.nome === 'Terra')!.valor
    const lua = GRAVIDADES.find((g) => g.nome === 'Lua')!.valor
    const base = { alturaInicial: 30, velocidadeInicial: 0 }
    expect(tempoQueda({ ...base, gravidade: lua })).toBeGreaterThan(
      tempoQueda({ ...base, gravidade: terra }),
    )
  })
})

describe('movimento retilineo (MRU/MUV)', () => {
  it('MRU: posicao linear quando a = 0', () => {
    const p = { posicaoInicial: 2, velocidadeInicial: 3, aceleracao: 0 }
    expect(posicaoMovimento(p, 4)).toBeCloseTo(14, 6)
    expect(velocidadeMovimento(p, 4)).toBeCloseTo(3, 6)
    expect(tipoMovimento(p)).toBe('MRU')
  })

  it('MUV: posicao quadratica e velocidade linear quando a != 0', () => {
    const p = { posicaoInicial: 2, velocidadeInicial: 3, aceleracao: 2 }
    expect(posicaoMovimento(p, 4)).toBeCloseTo(30, 6) // 2 + 12 + 16
    expect(velocidadeMovimento(p, 4)).toBeCloseTo(11, 6)
    expect(tipoMovimento(p)).toBe('MUV')
  })
})

describe('lancamento de projetil', () => {
  it('a 45 graus com g = 10: alcance, altura maxima e tempo de voo', () => {
    const p = { velocidade: 20, anguloGraus: 45, gravidade: 10 }
    expect(alcanceProjetil(p)).toBeCloseTo(40, 4)
    expect(alturaMaximaProjetil(p)).toBeCloseTo(10, 4)
    expect(tempoVooProjetil(p)).toBeCloseTo(2.828, 3)
  })

  it('no topo da trajetoria, x e a metade do alcance e y e a altura maxima', () => {
    const p = { velocidade: 20, anguloGraus: 45, gravidade: 10 }
    const tTopo = tempoVooProjetil(p) / 2
    const { x, y } = posicaoProjetil(p, tTopo)
    expect(x).toBeCloseTo(alcanceProjetil(p) / 2, 4)
    expect(y).toBeCloseTo(alturaMaximaProjetil(p), 4)
  })

  it('tiro horizontal nao sai do lugar em y no instante inicial', () => {
    const p = { velocidade: 10, anguloGraus: 0, gravidade: 9.81 }
    expect(posicaoProjetil(p, 0)).toEqual({ x: 0, y: 0 })
  })
})

describe('utilidades', () => {
  it('limitar prende o valor no intervalo', () => {
    expect(limitar(5, 0, 10)).toBe(5)
    expect(limitar(-3, 0, 10)).toBe(0)
    expect(limitar(99, 0, 10)).toBe(10)
  })
})
