import { useEffect, useRef, useState } from 'react'
import { usarTempo } from '../hooks/usarTempo'
import {
  formatar,
  limitar,
  posicaoMovimento,
  tipoMovimento,
  velocidadeMovimento,
  type MovimentoParams,
} from '../lib/fisica'
import { BotoesSimulacao, Controle } from './Controles'

const LARGURA = 760
const ALTURA = 300
const COMPRIMENTO = 100 // metros da trilha
const MARGEM_X = 48
const TRILHO_Y = 196

/** Menor t > 0 em que x(t) atinge o alvo (0 ou 100), ou Infinity se nunca atinge. */
function tempoAte(p: MovimentoParams, alvo: number): number {
  const c = p.posicaoInicial - alvo
  if (Math.abs(p.aceleracao) < 1e-9) {
    return p.velocidadeInicial === 0 ? Infinity : -c / p.velocidadeInicial
  }
  const discriminante = p.velocidadeInicial ** 2 - 2 * p.aceleracao * c
  if (discriminante < 0) return Infinity
  const raiz = Math.sqrt(discriminante)
  const candidatos = [
    (-p.velocidadeInicial + raiz) / p.aceleracao,
    (-p.velocidadeInicial - raiz) / p.aceleracao,
  ].filter((r) => r > 1e-6)
  return candidatos.length ? Math.min(...candidatos) : Infinity
}

function duracaoMovimento(p: MovimentoParams): number {
  const t = Math.min(tempoAte(p, 0), tempoAte(p, COMPRIMENTO), 30)
  return Number.isFinite(t) && t > 0 ? t : 30
}

export function SimuladorMovimento() {
  const [params, setParams] = useState<MovimentoParams>({
    posicaoInicial: 10,
    velocidadeInicial: 8,
    aceleracao: 0,
  })
  const duracao = duracaoMovimento(params)
  const { t, tocando, terminou, alternar, reiniciar } = usarTempo(duracao)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const atualizar = (parcial: Partial<MovimentoParams>) => {
    setParams((anterior) => ({ ...anterior, ...parcial }))
    reiniciar()
  }

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const escala = (LARGURA - MARGEM_X * 2) / COMPRIMENTO
    const xParaPixel = (x: number) => MARGEM_X + x * escala

    ctx.clearRect(0, 0, LARGURA, ALTURA)

    // trilha
    ctx.strokeStyle = 'rgba(244,242,236,.5)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(MARGEM_X - 12, TRILHO_Y)
    ctx.lineTo(LARGURA - MARGEM_X + 12, TRILHO_Y)
    ctx.stroke()
    ctx.lineWidth = 1
    ctx.strokeStyle = 'rgba(255,198,26,.4)'
    for (let x = MARGEM_X; x <= LARGURA - MARGEM_X; x += 14) {
      ctx.beginPath()
      ctx.moveTo(x, TRILHO_Y)
      ctx.lineTo(x - 6, TRILHO_Y + 8)
      ctx.stroke()
    }

    // marcas a cada 10 m
    ctx.font = '11px "Space Grotesk", sans-serif'
    ctx.fillStyle = '#9d9b95'
    ctx.textAlign = 'center'
    for (let m = 0; m <= COMPRIMENTO; m += 10) {
      const x = xParaPixel(m)
      ctx.strokeStyle = 'rgba(244,242,236,.35)'
      ctx.beginPath()
      ctx.moveTo(x, TRILHO_Y - 6)
      ctx.lineTo(x, TRILHO_Y)
      ctx.stroke()
      if (m % 20 === 0) ctx.fillText(`${m} m`, x, TRILHO_Y + 26)
    }

    // marcador da posição inicial
    const xInicio = xParaPixel(params.posicaoInicial)
    ctx.strokeStyle = '#f4f2ec'
    ctx.beginPath()
    ctx.moveTo(xInicio, TRILHO_Y - 64)
    ctx.lineTo(xInicio, TRILHO_Y)
    ctx.stroke()
    ctx.fillStyle = '#f4f2ec'
    ctx.beginPath()
    ctx.moveTo(xInicio, TRILHO_Y - 64)
    ctx.lineTo(xInicio + 14, TRILHO_Y - 58)
    ctx.lineTo(xInicio, TRILHO_Y - 52)
    ctx.closePath()
    ctx.fill()

    // carrinho na posição atual (limitada à trilha para o desenho)
    const xAtual = limitar(posicaoMovimento(params, t), 0, COMPRIMENTO)
    const cx = xParaPixel(xAtual)
    ctx.fillStyle = '#f4f2ec'
    ctx.fillRect(cx - 34, TRILHO_Y - 44, 68, 26)
    ctx.fillStyle = '#ffc61a'
    ctx.fillRect(cx - 16, TRILHO_Y - 62, 32, 20)
    ctx.fillStyle = '#0c0c0c'
    for (const rodaX of [cx - 20, cx + 20]) {
      ctx.beginPath()
      ctx.arc(rodaX, TRILHO_Y - 6, 9, 0, 6.29)
      ctx.fill()
    }
  }, [params, t])

  const tipo = tipoMovimento(params)

  return (
    <section className="simulador" aria-labelledby="titulo-movimento">
      <h2 id="titulo-movimento">
        Movimento retilíneo <span className="badge">{tipo}</span>
      </h2>
      <p className="simulador-desc">
        Um carrinho sobre uma trilha de 100 m. Com aceleração zero é <strong>MRU</strong> (velocidade
        constante); ao mexer na aceleração, vira <strong>MUV</strong> (velocidade variando
        proporcionalmente ao tempo).
      </p>

      <div className="layout-simulador">
        <div className="painel">
          <Controle
            id="mov-posicao"
            rotulo="Posição inicial"
            unidade="m"
            valor={params.posicaoInicial}
            min={0}
            max={90}
            passo={1}
            aoMudar={(valor) => atualizar({ posicaoInicial: valor })}
          />
          <Controle
            id="mov-velocidade"
            rotulo="Velocidade inicial"
            unidade="m/s"
            valor={params.velocidadeInicial}
            min={-15}
            max={15}
            passo={0.5}
            aoMudar={(valor) => atualizar({ velocidadeInicial: valor })}
          />
          <Controle
            id="mov-aceleracao"
            rotulo="Aceleração"
            unidade="m/s²"
            valor={params.aceleracao}
            min={-5}
            max={5}
            passo={0.5}
            aoMudar={(valor) => atualizar({ aceleracao: valor })}
          />
          <BotoesSimulacao
            tocando={tocando}
            terminou={terminou}
            comecou={t > 0}
            aoAlternar={alternar}
            aoReiniciar={reiniciar}
          />
          <p className="formula">
            x(t) = x₀ + v₀·t + ½·a·t²
            <br />
            v(t) = v₀ + a·t
          </p>
        </div>

        <div>
          <canvas
            ref={canvasRef}
            className="simulacao"
            width={LARGURA}
            height={ALTURA}
            role="img"
            aria-label="Animação de um carrinho se movendo sobre uma trilha horizontal de 100 metros"
          />
          <dl className="resultados">
            <div className="resultado">
              <dt>Tipo de movimento</dt>
              <dd>{tipo}</dd>
            </div>
            <div className="resultado">
              <dt>Posição agora</dt>
              <dd>{formatar(posicaoMovimento(params, t))} m</dd>
            </div>
            <div className="resultado">
              <dt>Velocidade agora</dt>
              <dd>{formatar(velocidadeMovimento(params, t))} m/s</dd>
            </div>
            <div className="resultado">
              <dt>Aceleração</dt>
              <dd>{formatar(params.aceleracao)} m/s²</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  )
}
