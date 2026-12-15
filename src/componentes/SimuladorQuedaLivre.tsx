import { useEffect, useRef, useState } from 'react'
import { usarTempo } from '../hooks/usarTempo'
import {
  alturaMaximaQueda,
  alturaQueda,
  formatar,
  tempoQueda,
  velocidadeNoSolo,
  velocidadeQueda,
  type QuedaLivreParams,
} from '../lib/fisica'
import { BotoesSimulacao, Controle, SeletorGravidade } from './Controles'

const LARGURA = 760
const ALTURA = 440
const SOLO_Y = 392
const CENTRO_X = 380

export function SimuladorQuedaLivre() {
  const [params, setParams] = useState<QuedaLivreParams>({
    alturaInicial: 30,
    velocidadeInicial: 0,
    gravidade: 9.81,
  })
  const duracao = tempoQueda(params)
  const { t, tocando, terminou, alternar, reiniciar } = usarTempo(duracao)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const atualizar = (parcial: Partial<QuedaLivreParams>) => {
    setParams((anterior) => ({ ...anterior, ...parcial }))
    reiniciar()
  }

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const alturaMax = Math.max(alturaMaximaQueda(params), 1)
    const escala = 340 / alturaMax
    const yParaPixel = (h: number) => SOLO_Y - h * escala

    ctx.clearRect(0, 0, LARGURA, ALTURA)

    // régua de alturas à esquerda do trilho
    ctx.font = '12px "Space Grotesk", sans-serif'
    ctx.textAlign = 'right'
    const passoRegua = alturaMax > 60 ? 20 : 10
    for (let h = 0; h <= alturaMax; h += passoRegua) {
      const y = yParaPixel(h)
      ctx.strokeStyle = 'rgba(244,242,236,.15)'
      ctx.beginPath()
      ctx.moveTo(CENTRO_X - 150, y)
      ctx.lineTo(CENTRO_X - 24, y)
      ctx.stroke()
      ctx.fillStyle = '#9d9b95'
      ctx.fillText(`${h} m`, CENTRO_X - 32, y + 4)
    }

    // trilho vertical
    ctx.strokeStyle = 'rgba(244,242,236,.35)'
    ctx.beginPath()
    ctx.moveTo(CENTRO_X, yParaPixel(alturaMax) - 8)
    ctx.lineTo(CENTRO_X, SOLO_Y)
    ctx.stroke()

    // solo
    ctx.strokeStyle = '#ffc61a'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(40, SOLO_Y)
    ctx.lineTo(LARGURA - 40, SOLO_Y)
    ctx.stroke()
    ctx.lineWidth = 1
    ctx.strokeStyle = 'rgba(255,198,26,.45)'
    for (let x = 52; x < LARGURA - 48; x += 18) {
      ctx.beginPath()
      ctx.moveTo(x, SOLO_Y)
      ctx.lineTo(x - 8, SOLO_Y + 9)
      ctx.stroke()
    }
    ctx.fillStyle = '#ffc61a'
    ctx.textAlign = 'left'
    ctx.fillText('solo', LARGURA - 78, SOLO_Y + 24)

    // rastro dos instantes anteriores
    for (let i = 1; i <= 14; i++) {
      const tt = t - i * 0.07
      if (tt < 0) break
      const h = alturaQueda(params, tt)
      if (h < 0) continue
      ctx.fillStyle = `rgba(255,198,26,${Math.max(0.05, 0.32 - i * 0.02)})`
      ctx.beginPath()
      ctx.arc(CENTRO_X, yParaPixel(h), Math.max(2, 11 - i * 0.6), 0, 6.29)
      ctx.fill()
    }

    // corpo
    const hAtual = Math.max(0, alturaQueda(params, t))
    const cy = yParaPixel(hAtual)
    ctx.fillStyle = '#ffc61a'
    ctx.beginPath()
    ctx.arc(CENTRO_X, cy, 13, 0, 6.29)
    ctx.fill()

    // seta da velocidade (comprimento proporcional a |v|)
    const v = velocidadeQueda(params, t)
    const comprimento = Math.min(64, Math.abs(v) * 2.2)
    if (comprimento > 5) {
      const sentido = v >= 0 ? -1 : 1 // v > 0 sobe -> seta para cima no canvas
      const xSeta = CENTRO_X + 28
      ctx.strokeStyle = '#f4f2ec'
      ctx.beginPath()
      ctx.moveTo(xSeta, cy)
      ctx.lineTo(xSeta, cy + sentido * comprimento)
      ctx.moveTo(xSeta - 5, cy + sentido * comprimento - sentido * 8)
      ctx.lineTo(xSeta, cy + sentido * comprimento)
      ctx.lineTo(xSeta + 5, cy + sentido * comprimento - sentido * 8)
      ctx.stroke()
    }
  }, [params, t])

  return (
    <section className="simulador" aria-labelledby="titulo-queda">
      <h2 id="titulo-queda">Queda livre</h2>
      <p className="simulador-desc">
        Um corpo solto de uma altura, com ou sem velocidade inicial. Troque o planeta e veja a
        gravidade mudar o tempo de queda — na Lua, cair demora quase 2,5× mais que na Terra.
      </p>

      <div className="layout-simulador">
        <div className="painel">
          <SeletorGravidade
            id="queda-gravidade"
            valor={params.gravidade}
            aoMudar={(valor) => atualizar({ gravidade: valor })}
          />
          <Controle
            id="queda-altura"
            rotulo="Altura inicial"
            unidade="m"
            valor={params.alturaInicial}
            min={5}
            max={100}
            passo={1}
            aoMudar={(valor) => atualizar({ alturaInicial: valor })}
          />
          <Controle
            id="queda-velocidade"
            rotulo="Velocidade inicial (para cima +)"
            unidade="m/s"
            valor={params.velocidadeInicial}
            min={-20}
            max={20}
            passo={1}
            aoMudar={(valor) => atualizar({ velocidadeInicial: valor })}
          />
          <BotoesSimulacao
            tocando={tocando}
            terminou={terminou}
            comecou={t > 0}
            aoAlternar={alternar}
            aoReiniciar={reiniciar}
          />
          <p className="formula">
            y(t) = y₀ + v₀·t − ½·g·t²
            <br />
            t queda = (v₀ + √(v₀² + 2·g·y₀)) / g
          </p>
        </div>

        <div>
          <canvas
            ref={canvasRef}
            className="simulacao"
            width={LARGURA}
            height={ALTURA}
            role="img"
            aria-label="Animação de um corpo em queda livre, com régua de alturas e rastro do movimento"
          />
          <dl className="resultados">
            <div className="resultado">
              <dt>Tempo de queda</dt>
              <dd>{formatar(duracao)} s</dd>
            </div>
            <div className="resultado">
              <dt>Velocidade ao atingir o solo</dt>
              <dd>{formatar(velocidadeNoSolo(params))} m/s</dd>
            </div>
            <div className="resultado">
              <dt>Altura agora</dt>
              <dd>{formatar(Math.max(0, alturaQueda(params, t)))} m</dd>
            </div>
            <div className="resultado">
              <dt>Velocidade agora</dt>
              <dd>{formatar(velocidadeQueda(params, t))} m/s</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  )
}
