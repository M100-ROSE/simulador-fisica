import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import {
  energiaCineticaPendulo,
  energiaMecanicaPendulo,
  energiaPotencialPendulo,
  formatar,
  formatarCurto,
  GRAVIDADES,
  limitar,
  passoPendulo,
  periodoTeorico,
  type EstadoPendulo,
  type PenduloParams,
} from '../lib/fisica'
import { BotoesSimulacao, Controle } from './Controles'

const LARGURA = 760
const ALTURA = 420
const PIVOT_X = 380
const PIVOT_Y = 58
const ESCALA = 145 // pixels por metro (L = 2 m -> 290 px, cabe no canvas)
const RAIO_BOBINA = 18
const ANGULO_MAXIMO_GRAUS = 75
const MASSA_BOBINA = 1 // kg — fixa; o período não depende da massa
const PASSO_FIXO = 1 / 480 // s — subpassos de RK4 por tempo simulado
const VELOCIDADES = [0.5, 1, 2] as const

const emRad = (graus: number) => (graus * Math.PI) / 180
const paraGraus = (rad: number) => (rad * 180) / Math.PI
const ANGULO_MAXIMO_RAD = emRad(ANGULO_MAXIMO_GRAUS)

export function SimuladorPendulo() {
  const [comprimento, setComprimento] = useState(1)
  const [gravidade, setGravidade] = useState(9.81)
  const [anguloInicialGraus, setAnguloInicialGraus] = useState(35)
  const [tocando, setTocando] = useState(false)
  const [velocidadeAnimacao, setVelocidadeAnimacao] = useState<number>(1)
  const [arrastando, setArrastando] = useState(false)
  const [periodoMedido, setPeriodoMedido] = useState<number | null>(null)
  const [tempoAtual, setTempoAtual] = useState(0)
  const [estadoAtual, setEstadoAtual] = useState<EstadoPendulo>({
    angulo: emRad(35),
    velocidadeAngular: 0,
  })

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const estadoRef = useRef(estadoAtual)
  const tempoRef = useRef(0)
  const acumuladorRef = useRef(0)
  const ultimaTravessiaRef = useRef<number | null>(null)
  const arrastandoRef = useRef(false)
  const paramsRef = useRef({ comprimento, gravidade })
  const velocidadeRef = useRef(velocidadeAnimacao)

  useEffect(() => {
    paramsRef.current = { comprimento, gravidade }
  }, [comprimento, gravidade])

  useEffect(() => {
    velocidadeRef.current = velocidadeAnimacao
  }, [velocidadeAnimacao])

  /** Volta ao instante da soltura: θ = ângulo inicial, ω = 0, relógio zerado. */
  const reiniciarSimulacao = (anguloRad: number, tocar = false) => {
    estadoRef.current = { angulo: anguloRad, velocidadeAngular: 0 }
    tempoRef.current = 0
    acumuladorRef.current = 0
    ultimaTravessiaRef.current = null
    setEstadoAtual(estadoRef.current)
    setTempoAtual(0)
    setPeriodoMedido(null)
    setTocando(tocar)
  }

  const aoMudarComprimento = (valor: number) => {
    setComprimento(valor)
    paramsRef.current = { comprimento: valor, gravidade }
    reiniciarSimulacao(emRad(anguloInicialGraus))
  }

  const aoMudarGravidade = (valor: number) => {
    setGravidade(valor)
    paramsRef.current = { comprimento, gravidade: valor }
    reiniciarSimulacao(emRad(anguloInicialGraus))
  }

  const aoMudarAnguloInicial = (valor: number) => {
    setAnguloInicialGraus(valor)
    reiniciarSimulacao(emRad(valor))
  }

  /* Relógio da animação: avança o tempo simulado (× velocidade escolhida)
     em subpassos fixos de 1/480 s, independente da taxa de quadros.
     O período medido é o intervalo entre travessias do ponto mais baixo
     (θ = 0) no mesmo sentido, com interpolação linear do instante. */
  useEffect(() => {
    if (!tocando) return
    let raf = 0
    let ultimo = performance.now()
    const quadro = (agora: number) => {
      const dtReal = Math.min((agora - ultimo) / 1000, 0.05)
      ultimo = agora
      acumuladorRef.current += dtReal * velocidadeRef.current
      const p = paramsRef.current
      let iteracoes = 0
      while (acumuladorRef.current >= PASSO_FIXO && iteracoes < 4000) {
        const anterior = estadoRef.current
        const tAnterior = tempoRef.current
        const proximo = passoPendulo(anterior, p, PASSO_FIXO)
        estadoRef.current = proximo
        tempoRef.current += PASSO_FIXO
        acumuladorRef.current -= PASSO_FIXO
        iteracoes++
        if (anterior.angulo > 0 && proximo.angulo <= 0) {
          const fracao = anterior.angulo / (anterior.angulo - proximo.angulo)
          const travessia = tAnterior + fracao * PASSO_FIXO
          if (ultimaTravessiaRef.current !== null) {
            setPeriodoMedido(travessia - ultimaTravessiaRef.current)
          }
          ultimaTravessiaRef.current = travessia
        }
      }
      if (iteracoes >= 4000) acumuladorRef.current = 0
      setEstadoAtual({ ...estadoRef.current })
      setTempoAtual(tempoRef.current)
      raf = requestAnimationFrame(quadro)
    }
    raf = requestAnimationFrame(quadro)
    return () => cancelAnimationFrame(raf)
  }, [tocando])

  /* Desenho do canvas */
  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const theta = estadoAtual.angulo
    const comprimentoPx = comprimento * ESCALA
    const bob = {
      x: PIVOT_X + comprimentoPx * Math.sin(theta),
      y: PIVOT_Y + comprimentoPx * Math.cos(theta),
    }
    const pontoBaixo = { x: PIVOT_X, y: PIVOT_Y + comprimentoPx }

    ctx.clearRect(0, 0, LARGURA, ALTURA)
    ctx.font = '12px "Space Grotesk", sans-serif'

    // arco da trajetória (amplitude da soltura, ±θ₀)
    const amplitude = Math.abs(emRad(anguloInicialGraus))
    if (amplitude > 0.01) {
      ctx.strokeStyle = 'rgba(255,198,26,.45)'
      ctx.setLineDash([5, 5])
      ctx.beginPath()
      ctx.arc(PIVOT_X, PIVOT_Y, comprimentoPx, Math.PI / 2 - amplitude, Math.PI / 2 + amplitude)
      ctx.stroke()
      ctx.setLineDash([])
    }

    // vertical de equilíbrio (θ = 0)
    ctx.strokeStyle = 'rgba(244,242,236,.3)'
    ctx.setLineDash([4, 6])
    ctx.beginPath()
    ctx.moveTo(PIVOT_X, PIVOT_Y)
    ctx.lineTo(pontoBaixo.x, pontoBaixo.y + 26)
    ctx.stroke()
    ctx.setLineDash([])

    // marca do ponto mais baixo
    ctx.strokeStyle = '#ffc61a'
    ctx.beginPath()
    ctx.moveTo(pontoBaixo.x - 10, pontoBaixo.y)
    ctx.lineTo(pontoBaixo.x + 10, pontoBaixo.y)
    ctx.stroke()
    ctx.fillStyle = '#9d9b95'
    ctx.textAlign = 'center'
    ctx.fillText('ponto mais baixo', pontoBaixo.x, pontoBaixo.y + 42)

    // suporte / pivô
    ctx.strokeStyle = '#f4f2ec'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.moveTo(PIVOT_X - 88, PIVOT_Y)
    ctx.lineTo(PIVOT_X + 88, PIVOT_Y)
    ctx.stroke()
    ctx.lineWidth = 1
    ctx.strokeStyle = 'rgba(244,242,236,.4)'
    for (let x = PIVOT_X - 80; x <= PIVOT_X + 80; x += 20) {
      ctx.beginPath()
      ctx.moveTo(x, PIVOT_Y)
      ctx.lineTo(x - 7, PIVOT_Y - 11)
      ctx.stroke()
    }

    // fio
    ctx.strokeStyle = '#f4f2ec'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(PIVOT_X, PIVOT_Y)
    ctx.lineTo(bob.x, bob.y)
    ctx.stroke()
    ctx.lineWidth = 1

    // arco e rótulo do ângulo atual (a partir da vertical)
    if (Math.abs(theta) > 0.03) {
      const raioArcoAngulo = Math.min(46, Math.max(18, comprimentoPx - 28))
      ctx.strokeStyle = '#f4f2ec'
      ctx.beginPath()
      ctx.arc(PIVOT_X, PIVOT_Y, raioArcoAngulo, Math.PI / 2 - theta, Math.PI / 2, theta < 0)
      ctx.stroke()
      const rotuloX = PIVOT_X + (raioArcoAngulo + 20) * Math.sin(theta / 2)
      const rotuloY = PIVOT_Y + (raioArcoAngulo + 20) * Math.cos(theta / 2)
      ctx.fillStyle = '#f4f2ec'
      ctx.textAlign = 'center'
      ctx.fillText(`θ = ${formatarCurto(paraGraus(theta))}°`, rotuloX, rotuloY)
    }

    // altura da bobina acima do ponto mais baixo (ligada à energia potencial)
    const alturaPx = comprimentoPx * (1 - Math.cos(theta))
    if (alturaPx > 16) {
      ctx.strokeStyle = 'rgba(255,198,26,.6)'
      ctx.setLineDash([3, 4])
      ctx.beginPath()
      ctx.moveTo(bob.x, bob.y)
      ctx.lineTo(PIVOT_X, bob.y)
      ctx.stroke()
      ctx.setLineDash([])
      ctx.fillStyle = '#9d9b95'
      ctx.textAlign = bob.x < PIVOT_X ? 'right' : 'left'
      const desloca = bob.x < PIVOT_X ? -26 : 26
      ctx.fillText(`h = ${formatarCurto(comprimento * (1 - Math.cos(theta)))} m`, bob.x + desloca, bob.y - 10)
    }

    // bobina
    ctx.fillStyle = '#ffc61a'
    ctx.beginPath()
    ctx.arc(bob.x, bob.y, RAIO_BOBINA, 0, 6.29)
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,.55)'
    ctx.beginPath()
    ctx.arc(bob.x - 6, bob.y - 6, 5, 0, 6.29)
    ctx.fill()
    if (arrastando) {
      ctx.strokeStyle = '#f4f2ec'
      ctx.setLineDash([4, 4])
      ctx.beginPath()
      ctx.arc(bob.x, bob.y, RAIO_BOBINA + 7, 0, 6.29)
      ctx.stroke()
      ctx.setLineDash([])
    }

    // pivô por cima do fio
    ctx.fillStyle = '#ffc61a'
    ctx.beginPath()
    ctx.arc(PIVOT_X, PIVOT_Y, 6, 0, 6.29)
    ctx.fill()
  }, [estadoAtual, comprimento, anguloInicialGraus, arrastando])

  /* Interação: arrastar/clicar no canvas define o ângulo de soltura */
  const anguloDoPointer = (e: PointerEvent<HTMLCanvasElement>): number | null => {
    const canvas = canvasRef.current
    if (!canvas) return null
    const rect = canvas.getBoundingClientRect()
    const x = (e.clientX - rect.left) * (LARGURA / rect.width)
    const y = (e.clientY - rect.top) * (ALTURA / rect.height)
    const dx = x - PIVOT_X
    const dy = y - PIVOT_Y
    if (Math.hypot(dx, dy) < 24) return null
    return limitar(Math.atan2(dx, dy), -ANGULO_MAXIMO_RAD, ANGULO_MAXIMO_RAD)
  }

  const definirAnguloDaInteracao = (anguloRad: number) => {
    setAnguloInicialGraus(Math.round(paraGraus(anguloRad)))
    reiniciarSimulacao(anguloRad)
  }

  const aoPointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    const angulo = anguloDoPointer(e)
    if (angulo === null) return
    e.currentTarget.setPointerCapture(e.pointerId)
    arrastandoRef.current = true
    setArrastando(true)
    definirAnguloDaInteracao(angulo)
  }

  const aoPointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!arrastandoRef.current) return
    const angulo = anguloDoPointer(e)
    if (angulo !== null) definirAnguloDaInteracao(angulo)
  }

  const soltarPointer = () => {
    if (!arrastandoRef.current) return
    arrastandoRef.current = false
    setArrastando(false)
    // soltar a bobina a partir do ângulo arrastado (se estiver no ponto mais baixo, fica parada)
    setTocando(Math.abs(estadoRef.current.angulo) > 0.001)
  }

  const aoTeclaCanvas = (e: KeyboardEvent<HTMLCanvasElement>) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.preventDefault()
    const delta = (e.shiftKey ? 5 : 1) * (e.key === 'ArrowRight' ? 1 : -1)
    aoMudarAnguloInicial(limitar(anguloInicialGraus + delta, -ANGULO_MAXIMO_GRAUS, ANGULO_MAXIMO_GRAUS))
  }

  const params: PenduloParams = { comprimento, gravidade, massa: MASSA_BOBINA }
  const tTeorico = periodoTeorico(comprimento, gravidade)
  const diferenca =
    periodoMedido !== null && tTeorico > 0 ? ((periodoMedido - tTeorico) / tTeorico) * 100 : null

  return (
    <section className="simulador" aria-labelledby="titulo-pendulo">
      <h2 id="titulo-pendulo">Pêndulo simples</h2>
      <p className="simulador-desc">
        Uma bobina presa por um fio inextensível oscila sob a gravidade. Arraste a bobina para
        soltá-la de outro ângulo e compare o <strong>período medido</strong> com o teórico — ele
        não depende da massa nem, nos ângulos pequenos, da amplitude.
      </p>

      <div className="layout-simulador">
        <div className="painel">
          <Controle
            id="pend-comprimento"
            rotulo="Comprimento L"
            unidade="m"
            valor={comprimento}
            min={0.3}
            max={2}
            passo={0.05}
            aoMudar={aoMudarComprimento}
          />
          <Controle
            id="pend-gravidade"
            rotulo="Gravidade g"
            unidade="m/s²"
            valor={gravidade}
            min={1}
            max={25}
            passo={0.01}
            aoMudar={aoMudarGravidade}
          />
          <div className="botoes botoes--compacto" role="group" aria-label="Predefinições de gravidade">
            {GRAVIDADES.map((g) => (
              <button
                key={g.nome}
                type="button"
                className="botao"
                aria-pressed={Math.abs(gravidade - g.valor) < 1e-9}
                onClick={() => aoMudarGravidade(g.valor)}
              >
                {g.nome}
              </button>
            ))}
          </div>
          <Controle
            id="pend-angulo-inicial"
            rotulo="Ângulo inicial"
            unidade="°"
            valor={anguloInicialGraus}
            min={-ANGULO_MAXIMO_GRAUS}
            max={ANGULO_MAXIMO_GRAUS}
            passo={1}
            aoMudar={aoMudarAnguloInicial}
          />
          <div className="controle">
            <label id="pend-velocidade-rotulo">
              Velocidade da animação
              <span className="controle-valor">{formatarCurto(velocidadeAnimacao)}×</span>
            </label>
            <div className="botoes botoes--compacto" role="group" aria-labelledby="pend-velocidade-rotulo">
              {VELOCIDADES.map((v) => (
                <button
                  key={v}
                  type="button"
                  className={`botao${velocidadeAnimacao === v ? ' botao--principal' : ''}`}
                  aria-pressed={velocidadeAnimacao === v}
                  onClick={() => {
                    setVelocidadeAnimacao(v)
                    velocidadeRef.current = v
                  }}
                >
                  {formatarCurto(v)}×
                </button>
              ))}
            </div>
          </div>
          <BotoesSimulacao
            tocando={tocando}
            terminou={false}
            comecou={tempoAtual > 0}
            aoAlternar={() => setTocando((atual) => !atual)}
            aoReiniciar={() => reiniciarSimulacao(emRad(anguloInicialGraus))}
          />
          <p className="formula">
            T = 2π √(L / g) (θ pequeno)
            <br />
            Ec = ½·m·(L·ω)² · Ep = m·g·L·(1 − cos θ)
            <br />E = Ec + Ep = constante · m = {formatarCurto(MASSA_BOBINA)} kg
          </p>
        </div>

        <div>
          <canvas
            ref={canvasRef}
            className={`simulacao simulacao--interativa${arrastando ? ' simulacao--arrastando' : ''}`}
            width={LARGURA}
            height={ALTURA}
            tabIndex={0}
            role="img"
            aria-label="Animação de um pêndulo simples oscilando. Clique ou arraste no desenho para escolher o ângulo de soltura, use as setas do teclado com o desenho focado, ou ajuste pelo slider de ângulo inicial."
            aria-describedby="dica-pendulo"
            onPointerDown={aoPointerDown}
            onPointerMove={aoPointerMove}
            onPointerUp={soltarPointer}
            onPointerCancel={soltarPointer}
            onKeyDown={aoTeclaCanvas}
          />
          <p className="dica-canvas" id="dica-pendulo">
            Clique ou arraste a bobina para mudar o ângulo de soltura — ao soltar, ele balança.
            Com o desenho focado (Tab), ←/→ ajusta 1° (Shift = 5°).
          </p>
          <dl className="resultados">
            <div className="resultado">
              <dt>Período teórico (θ pequeno)</dt>
              <dd>{formatar(tTeorico)} s</dd>
            </div>
            <div className="resultado">
              <dt>Período medido</dt>
              <dd>{periodoMedido !== null ? `${formatar(periodoMedido)} s` : 'a medir…'}</dd>
            </div>
            <div className="resultado">
              <dt>Diferença (medido − teórico)</dt>
              <dd>{diferenca !== null ? `${formatarCurto(diferenca)} %` : '—'}</dd>
            </div>
            <div className="resultado">
              <dt>Ângulo agora</dt>
              <dd>{formatarCurto(paraGraus(estadoAtual.angulo))}°</dd>
            </div>
            <div className="resultado">
              <dt>Energia cinética</dt>
              <dd>{formatar(energiaCineticaPendulo(estadoAtual, params))} J</dd>
            </div>
            <div className="resultado">
              <dt>Energia potencial</dt>
              <dd>{formatar(energiaPotencialPendulo(estadoAtual, params))} J</dd>
            </div>
            <div className="resultado resultado--destaque">
              <dt>Energia mecânica</dt>
              <dd>{formatar(energiaMecanicaPendulo(estadoAtual, params))} J</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  )
}
