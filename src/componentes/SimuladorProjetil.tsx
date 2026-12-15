import { useEffect, useRef, useState } from 'react'
import { usarTempo } from '../hooks/usarTempo'
import {
  alcanceProjetil,
  alturaMaximaProjetil,
  formatar,
  formatarCurto,
  posicaoProjetil,
  tempoVooProjetil,
  type ProjetilParams,
} from '../lib/fisica'
import { BotoesSimulacao, Controle, SeletorGravidade } from './Controles'

const LARGURA = 760
const ALTURA = 420
const ORIGEM_X = 48
const SOLO_Y = 372

export function SimuladorProjetil() {
  const [params, setParams] = useState<ProjetilParams>({
    velocidade: 25,
    anguloGraus: 45,
    gravidade: 9.81,
  })
  const duracao = tempoVooProjetil(params)
  const { t, tocando, terminou, alternar, reiniciar } = usarTempo(duracao)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const atualizar = (parcial: Partial<ProjetilParams>) => {
    setParams((anterior) => ({ ...anterior, ...parcial }))
    reiniciar()
  }

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const alcance = Math.max(alcanceProjetil(params), 0.001)
    const alturaMax = Math.max(alturaMaximaProjetil(params), 0.001)
    const escala = Math.min((LARGURA - 96) / alcance, (SOLO_Y - 48) / alturaMax)
    const paraPixel = (x: number, y: number) => ({
      px: ORIGEM_X + x * escala,
      py: SOLO_Y - y * escala,
    })

    ctx.clearRect(0, 0, LARGURA, ALTURA)
    ctx.font = '12px "Space Grotesk", sans-serif'

    // solo
    ctx.strokeStyle = '#ffc61a'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(24, SOLO_Y)
    ctx.lineTo(LARGURA - 24, SOLO_Y)
    ctx.stroke()
    ctx.lineWidth = 1
    ctx.strokeStyle = 'rgba(255,198,26,.45)'
    for (let x = 36; x < LARGURA - 32; x += 18) {
      ctx.beginPath()
      ctx.moveTo(x, SOLO_Y)
      ctx.lineTo(x - 8, SOLO_Y + 9)
      ctx.stroke()
    }

    // trajetória completa (tracejada)
    ctx.strokeStyle = 'rgba(255,198,26,.75)'
    ctx.setLineDash([6, 6])
    ctx.beginPath()
    for (let i = 0; i <= 80; i++) {
      const tt = (duracao * i) / 80
      const { x, y } = posicaoProjetil(params, tt)
      const { px, py } = paraPixel(x, Math.max(0, y))
      if (i === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.stroke()
    ctx.setLineDash([])

    // marcas: altura máxima e alcance
    const topo = paraPixel(alcance / 2, alturaMax)
    ctx.fillStyle = '#f4f2ec'
    ctx.beginPath()
    ctx.arc(topo.px, topo.py, 4, 0, 6.29)
    ctx.fill()
    ctx.textAlign = 'center'
    ctx.fillText(`h máx ${formatarCurto(alturaMax)} m`, topo.px, topo.py - 12)

    const fim = paraPixel(alcance, 0)
    ctx.fillStyle = '#ffc61a'
    ctx.beginPath()
    ctx.arc(fim.px, SOLO_Y, 4, 0, 6.29)
    ctx.fill()
    ctx.fillText(`alcance ${formatarCurto(alcance)} m`, fim.px, SOLO_Y + 24)

    // canhão: arco do ângulo e direção do tiro
    const angulo = (params.anguloGraus * Math.PI) / 180
    ctx.strokeStyle = '#f4f2ec'
    ctx.beginPath()
    ctx.arc(ORIGEM_X, SOLO_Y, 30, -angulo, 0)
    ctx.stroke()
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.moveTo(ORIGEM_X, SOLO_Y)
    ctx.lineTo(ORIGEM_X + Math.cos(angulo) * 36, SOLO_Y - Math.sin(angulo) * 36)
    ctx.stroke()
    ctx.lineWidth = 1
    ctx.fillStyle = '#9d9b95'
    ctx.textAlign = 'left'
    ctx.fillText(`${formatarCurto(params.anguloGraus)}°`, ORIGEM_X + 36, SOLO_Y - 8)

    // rastro percorrido até agora
    ctx.strokeStyle = '#f4f2ec'
    ctx.beginPath()
    for (let i = 0; i <= 40; i++) {
      const tt = (t * i) / 40
      const { x, y } = posicaoProjetil(params, tt)
      const { px, py } = paraPixel(x, Math.max(0, y))
      if (i === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.stroke()

    // projétil
    const agora = posicaoProjetil(params, t)
    const bola = paraPixel(agora.x, Math.max(0, agora.y))
    ctx.fillStyle = '#ffc61a'
    ctx.beginPath()
    ctx.arc(bola.px, bola.py, 10, 0, 6.29)
    ctx.fill()
  }, [params, t, duracao])

  const agora = posicaoProjetil(params, t)

  return (
    <section className="simulador" aria-labelledby="titulo-projetil">
      <h2 id="titulo-projetil">Lançamento de projétil</h2>
      <p className="simulador-desc">
        Um tiro com velocidade e ângulo escolhidos, sob a gravidade de um planeta. O alcance é
        máximo a 45° — tente manter a velocidade e variar só o ângulo para ver a parábola mudar.
      </p>

      <div className="layout-simulador">
        <div className="painel">
          <SeletorGravidade
            id="proj-gravidade"
            valor={params.gravidade}
            aoMudar={(valor) => atualizar({ gravidade: valor })}
          />
          <Controle
            id="proj-velocidade"
            rotulo="Velocidade inicial"
            unidade="m/s"
            valor={params.velocidade}
            min={5}
            max={60}
            passo={1}
            aoMudar={(valor) => atualizar({ velocidade: valor })}
          />
          <Controle
            id="proj-angulo"
            rotulo="Ângulo de lançamento"
            unidade="°"
            valor={params.anguloGraus}
            min={5}
            max={85}
            passo={1}
            aoMudar={(valor) => atualizar({ anguloGraus: valor })}
          />
          <BotoesSimulacao
            tocando={tocando}
            terminou={terminou}
            comecou={t > 0}
            aoAlternar={alternar}
            aoReiniciar={reiniciar}
          />
          <p className="formula">
            alcance = v₀² · sen(2θ) / g
            <br />
            h máx = (v₀ · sen θ)² / 2g · tempo de voo = 2 · v₀ · sen θ / g
          </p>
        </div>

        <div>
          <canvas
            ref={canvasRef}
            className="simulacao"
            width={LARGURA}
            height={ALTURA}
            role="img"
            aria-label="Animação da trajetória parabólica de um projétil lançado com o ângulo e a velocidade escolhidos"
          />
          <dl className="resultados">
            <div className="resultado">
              <dt>Alcance</dt>
              <dd>{formatar(alcanceProjetil(params))} m</dd>
            </div>
            <div className="resultado">
              <dt>Altura máxima</dt>
              <dd>{formatar(alturaMaximaProjetil(params))} m</dd>
            </div>
            <div className="resultado">
              <dt>Tempo de voo</dt>
              <dd>{formatar(duracao)} s</dd>
            </div>
            <div className="resultado">
              <dt>Posição agora (x, y)</dt>
              <dd>
                {formatar(Math.max(0, agora.x))} m, {formatar(Math.max(0, agora.y))} m
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  )
}
