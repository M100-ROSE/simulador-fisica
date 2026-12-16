import { describe, expect, it } from 'vitest'
import {
  alcanceProjetil,
  alturaMaximaProjetil,
  alturaMaximaQueda,
  alturaQueda,
  energiaCineticaPendulo,
  energiaMecanicaPendulo,
  energiaPotencialPendulo,
  GRAVIDADES,
  limitar,
  passoPendulo,
  periodoMedidoPendulo,
  periodoTeorico,
  posicaoMovimento,
  posicaoProjetil,
  tempoQueda,
  tempoVooProjetil,
  tipoMovimento,
  velocidadeLinearPendulo,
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

describe('pendulo simples', () => {
  const emRad = (graus: number) => (graus * Math.PI) / 180
  const p = { comprimento: 1, gravidade: 9.81, massa: 1 }

  it('periodo teorico de L = 1 m na Terra e ~2,006 s', () => {
    expect(periodoTeorico(1, 9.81)).toBeCloseTo(2.006, 3)
    // quadruplicar o comprimento dobra o periodo; gravidade menor alonga o periodo
    expect(periodoTeorico(4, 9.81)).toBeCloseTo(2 * periodoTeorico(1, 9.81), 6)
    expect(periodoTeorico(1, 1.62)).toBeGreaterThan(periodoTeorico(1, 9.81))
    expect(periodoTeorico(0, 9.81)).toBeNaN()
  })

  it('energias na soltura (Ec = 0) e no ponto mais baixo (Ep = 0), com a mesma energia total', () => {
    const params = { comprimento: 2, gravidade: 10, massa: 3 }
    const soltura = { angulo: emRad(60), velocidadeAngular: 0 }
    // Ep = m·g·L·(1 − cos 60°) = 3·10·2·0,5 = 30 J
    expect(energiaPotencialPendulo(soltura, params)).toBeCloseTo(30, 6)
    expect(energiaCineticaPendulo(soltura, params)).toBe(0)

    const vMax = Math.sqrt(20) // sqrt(2·E/m), v no ponto mais baixo
    const noBaixo = { angulo: 0, velocidadeAngular: vMax / params.comprimento }
    expect(energiaPotencialPendulo(noBaixo, params)).toBe(0)
    expect(energiaCineticaPendulo(noBaixo, params)).toBeCloseTo(30, 6)
    expect(velocidadeLinearPendulo(noBaixo, params)).toBeCloseTo(vMax, 6)
    expect(energiaMecanicaPendulo(noBaixo, params)).toBeCloseTo(
      energiaMecanicaPendulo(soltura, params),
      6,
    )
  })

  it('conserva a energia mecanica ao longo de varios periodos com passo fixo', () => {
    const dt = 1 / 480
    let estado = { angulo: emRad(35), velocidadeAngular: 0 }
    const energiaInicial = energiaMecanicaPendulo(estado, p)
    for (let i = 0; i < 480 * 8; i++) estado = passoPendulo(estado, p, dt)
    const energiaFinal = energiaMecanicaPendulo(estado, p)
    expect(Math.abs(energiaFinal - energiaInicial) / energiaInicial).toBeLessThan(0.001)
  })

  it('passoPendulo nao muta o estado recebido', () => {
    const estado = { angulo: emRad(40), velocidadeAngular: 0.5 }
    passoPendulo(estado, p, 1 / 480)
    expect(estado).toEqual({ angulo: emRad(40), velocidadeAngular: 0.5 })
  })

  it('periodo medido com angulo pequeno confere com o teorico', () => {
    const medido = periodoMedidoPendulo({ angulo: emRad(10), velocidadeAngular: 0 }, p)
    expect(medido).not.toBeNull()
    const teorico = periodoTeorico(p.comprimento, p.gravidade)
    expect(Math.abs(medido! - teorico) / teorico).toBeLessThan(0.02)
  })

  it('a 60 graus a integracao nao explode e o periodo real supera o teorico (aproximacao de angulo pequeno)', () => {
    const dt = 1 / 480
    let estado = { angulo: emRad(60), velocidadeAngular: 0 }
    let maiorAngulo = 0
    let tudoFinito = true
    for (let i = 0; i < 480 * 10; i++) {
      estado = passoPendulo(estado, p, dt)
      tudoFinito = tudoFinito && Number.isFinite(estado.angulo) && Number.isFinite(estado.velocidadeAngular)
      maiorAngulo = Math.max(maiorAngulo, Math.abs(estado.angulo))
    }
    expect(tudoFinito).toBe(true)
    expect(maiorAngulo).toBeLessThan(emRad(60) + 0.01)

    const medido = periodoMedidoPendulo({ angulo: emRad(60), velocidadeAngular: 0 }, p)
    expect(medido).not.toBeNull()
    const teorico = periodoTeorico(p.comprimento, p.gravidade)
    expect(medido!).toBeGreaterThan(teorico)
    expect(medido! / teorico).toBeLessThan(1.15)
  })

  it('sem soltura (angulo zero e parado) nao ha periodo medido', () => {
    expect(periodoMedidoPendulo({ angulo: 0, velocidadeAngular: 0 }, p, 1 / 480, 2)).toBeNull()
  })
})

describe('utilidades', () => {
  it('limitar prende o valor no intervalo', () => {
    expect(limitar(5, 0, 10)).toBe(5)
    expect(limitar(-3, 0, 10)).toBe(0)
    expect(limitar(99, 0, 10)).toBe(10)
  })
})
