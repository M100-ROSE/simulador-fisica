import { useEffect, useMemo, useRef, useState } from 'react'
import {
  FORMULAS,
  amostrarFormula,
  formatarResultado,
  valoresPadrao,
  type FormulaDef,
} from '../lib/formulas'
import { Controle } from './Controles'

const LARGURA = 760
const ALTURA = 420
const CATEGORIAS = ['Todas', ...Array.from(new Set(FORMULAS.map((f) => f.categoria)))]

function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

function desenhar(ctx: CanvasRenderingContext2D, formula: FormulaDef, valores: Record<string, number>, resultado: number, fase: number) {
  ctx.clearRect(0, 0, LARGURA, ALTURA)
  ctx.font = '12px "Space Grotesk", sans-serif'
  const amostras = amostrarFormula(formula, valores)
  const primeira = formula.entradas[0]
  const ys = amostras.map((a) => a.y)
  const yMin = Math.min(...ys, resultado)
  const yMax = Math.max(...ys, resultado)
  const faixa = Math.max(yMax - yMin, Math.abs(yMax) * 0.1, 1e-9)
  const normalizado = Number.isFinite(resultado) ? Math.min(1, Math.max(0, (resultado - yMin) / faixa)) : 0.5

  ctx.textAlign = 'left'
  ctx.fillStyle = '#f4f2ec'
  ctx.fillText(`${formula.nome}  ·  ${formula.notacao}`, 24, 28)

  if (formula.visual === 'onda') {
    const meioY = ALTURA / 2 + 20
    const amplitude = 30 + normalizado * 120
    const ciclos = 1.5 + normalizado * 4
    ctx.strokeStyle = 'rgba(244,242,236,.25)'
    ctx.beginPath(); ctx.moveTo(24, meioY); ctx.lineTo(LARGURA - 24, meioY); ctx.stroke()
    ctx.strokeStyle = '#ffc61a'; ctx.lineWidth = 2.5; ctx.beginPath()
    for (let px = 24; px <= LARGURA - 24; px += 3) {
      const x = ((px - 24) / (LARGURA - 48)) * ciclos * Math.PI * 2 - fase * Math.PI * 4
      const py = meioY - Math.sin(x) * amplitude
      if (px === 24) ctx.moveTo(px, py); else ctx.lineTo(px, py)
    }
    ctx.stroke(); ctx.lineWidth = 1
    ctx.fillStyle = '#9d9b95'
    ctx.fillText('onda animada — amplitude e ritmo acompanham o resultado', 24, ALTURA - 24)
    return
  }

  if (formula.visual === 'circulo') {
    const cx = LARGURA / 2; const cy = ALTURA / 2 + 16
    const raio = 45 + normalizado * 105
    const angulo = fase * Math.PI * 2 * (1 + normalizado * 2)
    ctx.strokeStyle = 'rgba(255,198,26,.6)'; ctx.lineWidth = 2
    ctx.beginPath(); ctx.arc(cx, cy, raio, 0, 6.29); ctx.stroke()
    ctx.strokeStyle = 'rgba(244,242,236,.35)'; ctx.lineWidth = 1
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(angulo) * raio, cy + Math.sin(angulo) * raio); ctx.stroke()
    ctx.beginPath(); ctx.arc(cx, cy, 4, 0, 6.29); ctx.fillStyle = '#f4f2ec'; ctx.fill()
    for (let i = 1; i <= 10; i++) {
      const a = angulo - i * 0.12
      ctx.fillStyle = `rgba(255,198,26,${0.5 - i * 0.045})`
      ctx.beginPath(); ctx.arc(cx + Math.cos(a) * raio, cy + Math.sin(a) * raio, Math.max(2, 8 - i * 0.5), 0, 6.29); ctx.fill()
    }
    const px = cx + Math.cos(angulo) * raio; const py = cy + Math.sin(angulo) * raio
    ctx.fillStyle = '#ffc61a'; ctx.beginPath(); ctx.arc(px, py, 11, 0, 6.29); ctx.fill()
    // seta tangencial (sentido do movimento)
    const tx = -Math.sin(angulo); const ty = Math.cos(angulo)
    ctx.strokeStyle = '#f4f2ec'; ctx.beginPath()
    ctx.moveTo(px, py); ctx.lineTo(px + tx * 34, py + ty * 34); ctx.stroke()
    ctx.fillStyle = '#9d9b95'; ctx.fillText('movimento circular — raio e ritmo acompanham o resultado', 24, ALTURA - 24)
    return
  }

  if (formula.visual === 'barra') {
    const meioY = ALTURA / 2 + 10
    const meiaLargura = 300
    const maxAbs = Math.max(...ys.map(Math.abs), Math.abs(resultado), 1e-9)
    const proporcao = Number.isFinite(resultado) ? Math.max(-1, Math.min(1, resultado / maxAbs)) : 0
    ctx.strokeStyle = 'rgba(244,242,236,.35)'
    ctx.beginPath(); ctx.moveTo(80, meioY); ctx.lineTo(LARGURA - 80, meioY); ctx.stroke()
    ctx.fillStyle = proporcao >= 0 ? '#ffc61a' : '#ff7a59'
    ctx.fillRect(proporcao >= 0 ? 380 : 380 + proporcao * meiaLargura, meioY - 17, Math.abs(proporcao) * meiaLargura, 34)
    ctx.fillStyle = '#f4f2ec'; ctx.beginPath(); ctx.arc(380, meioY, 5, 0, 6.29); ctx.fill()
    ctx.fillStyle = '#9d9b95'; ctx.textAlign = 'center'
    ctx.fillText(`−${formatarResultado(maxAbs)} ${formula.unidade}`, 80, meioY + 40)
    ctx.fillText('0', 380, meioY + 40)
    ctx.fillText(Number.isFinite(resultado) ? `${formatarResultado(resultado)} ${formula.unidade}` : '—', LARGURA - 80, meioY + 40)
    ctx.textAlign = 'left'; ctx.fillText('barra proporcional ao resultado (escala: máximo ao variar a 1ª entrada)', 24, ALTURA - 24)
    return
  }

  // curva: resultado × primeira entrada, com ponto atual e ponto varrendo a curva
  const esquerda = 70; const direita = LARGURA - 30; const topo = 58; const base = ALTURA - 64
  const pad = faixa * 0.08
  const yParaPixel = (y: number) => base - ((y - (yMin - pad)) / (faixa + pad * 2)) * (base - topo)
  const xParaPixel = (x: number) => esquerda + ((x - primeira.min) / (primeira.max - primeira.min || 1)) * (direita - esquerda)
  ctx.strokeStyle = 'rgba(244,242,236,.3)'
  ctx.beginPath(); ctx.moveTo(esquerda, topo); ctx.lineTo(esquerda, base); ctx.lineTo(direita, base); ctx.stroke()
  ctx.strokeStyle = '#ffc61a'; ctx.lineWidth = 2.5; ctx.beginPath()
  amostras.forEach((a, i) => {
    const px = xParaPixel(a.x); const py = yParaPixel(a.y)
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py)
  })
  ctx.stroke(); ctx.lineWidth = 1

  if (!Number.isFinite(resultado)) {
    ctx.fillStyle = '#ffc61a'; ctx.textAlign = 'center'
    ctx.font = '16px "Space Grotesk", sans-serif'
    ctx.fillText(formula.id === 'lei-de-snell' ? 'reflexão total interna — o raio não sai do meio' : 'resultado fora do intervalo', LARGURA / 2, ALTURA / 2)
    ctx.font = '12px "Space Grotesk", sans-serif'; ctx.textAlign = 'left'
    return
  }

  const xAtual = valores[primeira.id] ?? primeira.padrao
  const px = xParaPixel(xAtual); const py = yParaPixel(resultado)
  ctx.strokeStyle = 'rgba(244,242,236,.4)'; ctx.setLineDash([4, 4])
  ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, base); ctx.moveTo(esquerda, py); ctx.lineTo(px, py); ctx.stroke(); ctx.setLineDash([])
  const pulso = 9 + Math.sin(fase * Math.PI * 4) * 2
  ctx.fillStyle = '#ffc61a'; ctx.beginPath(); ctx.arc(px, py, pulso, 0, 6.29); ctx.fill()

  // ponto branco varrendo a curva (animação)
  const amostraVarredura = amostras[Math.floor(fase * (amostras.length - 1))] ?? amostras[0]
  if (amostraVarredura) {
    ctx.fillStyle = '#f4f2ec'; ctx.beginPath()
    ctx.arc(xParaPixel(amostraVarredura.x), yParaPixel(amostraVarredura.y), 5, 0, 6.29); ctx.fill()
  }
  ctx.fillStyle = '#9d9b95'
  ctx.fillText(`${primeira.rotulo} (${primeira.unidade})`, esquerda, ALTURA - 26)
  ctx.textAlign = 'right'
  ctx.fillText(`${formatarResultado(yMax)} ${formula.unidade}`, direita, topo + 12)
  ctx.fillText(`${formatarResultado(yMin)} ${formula.unidade}`, direita, base - 6)
  ctx.textAlign = 'left'
}

export function SimuladorExplorador() {
  const [busca, setBusca] = useState('')
  const [categoria, setCategoria] = useState('Todas')
  const [selecionadaId, setSelecionadaId] = useState(FORMULAS[0].id)
  const [valores, setValores] = useState<Record<string, number>>(() => valoresPadrao(FORMULAS[0]))
  const [fase, setFase] = useState(() =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.35 : 0,
  )
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const filtradas = useMemo(() => {
    const termo = normalizar(busca)
    return FORMULAS.filter((f) => {
      const bateCategoria = categoria === 'Todas' || f.categoria === categoria
      const bateBusca = !termo || normalizar(`${f.nome} ${f.notacao} ${f.categoria} ${f.descricao}`).includes(termo)
      return bateCategoria && bateBusca
    })
  }, [busca, categoria])

  const formula = FORMULAS.find((f) => f.id === selecionadaId) ?? filtradas[0] ?? FORMULAS[0]
  const valoresEfetivos = useMemo(() => ({ ...valoresPadrao(formula), ...valores }), [formula, valores])
  const resultado = formula.calcular(valoresEfetivos)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let raf = 0; let ultimo = performance.now()
    const passo = (agora: number) => {
      const dt = (agora - ultimo) / 1000; ultimo = agora
      setFase((anterior) => (anterior + dt / 6) % 1)
      raf = requestAnimationFrame(passo)
    }
    raf = requestAnimationFrame(passo)
    return () => cancelAnimationFrame(raf)
  }, [])

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d')
    if (ctx) desenhar(ctx, formula, valoresEfetivos, resultado, fase)
  }, [formula, valoresEfetivos, resultado, fase])

  const selecionar = (f: FormulaDef) => {
    setSelecionadaId(f.id)
    setValores(valoresPadrao(f))
  }

  return (
    <section className="simulador" aria-labelledby="titulo-explorador">
      <h2 id="titulo-explorador">Explorar <span className="badge">{FORMULAS.length} fórmulas</span></h2>
      <p className="simulador-desc">
        Um laboratório de fórmulas: escolha uma das <strong>{FORMULAS.length} fórmulas</strong> abaixo,
        mexa nas variáveis e veja o gráfico, a onda, o círculo ou a barra responderem ao vivo —
        se der para ver, dá para entender.
      </p>

      <div className="layout-simulador">
        <div className="painel">
          <div className="controle">
            <label htmlFor="exp-busca">Buscar fórmula</label>
            <input id="exp-busca" className="campo-texto" type="search" value={busca}
              onChange={(e) => setBusca(e.target.value)} placeholder="Ex.: energia, Ohm, onda…" autoComplete="off" />
          </div>
          <div className="controle">
            <label htmlFor="exp-categoria">Categoria</label>
            <select id="exp-categoria" value={categoria} onChange={(e) => setCategoria(e.target.value)}>
              {CATEGORIAS.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <div className="formula-lista" role="listbox" aria-label="Fórmulas disponíveis">
            {filtradas.length === 0 && <p className="formula-vazia">Nada encontrado para essa busca.</p>}
            {filtradas.map((f) => (
              <button key={f.id} type="button" role="option" aria-selected={f.id === formula.id}
                className={`formula-item${f.id === formula.id ? ' formula-item--ativo' : ''}`}
                onClick={() => selecionar(f)}>
                <span className="formula-item__nome">{f.nome}</span>
                <span className="formula-item__meta">{f.categoria} · {f.notacao}</span>
              </button>
            ))}
          </div>

          {formula.entradas.map((entrada) => (
            <Controle key={entrada.id} id={`exp-${formula.id}-${entrada.id}`} rotulo={entrada.rotulo}
              unidade={entrada.unidade} valor={valoresEfetivos[entrada.id] ?? entrada.padrao}
              min={entrada.min} max={entrada.max} passo={entrada.passo}
              aoMudar={(valor) => setValores((anterior) => ({ ...anterior, [entrada.id]: valor }))} />
          ))}

          <p className="formula">{formula.notacao}<br />{formula.descricao}</p>
          <p className="substituicao">
            {formula.entradas.map((e) => `${e.rotulo} = ${formatarResultado(valoresEfetivos[e.id] ?? e.padrao)} ${e.unidade}`.trim()).join(' · ')}
          </p>
        </div>

        <div>
          <canvas ref={canvasRef} className="simulacao" width={LARGURA} height={ALTURA} role="img"
            aria-label={`Visualização animada da fórmula ${formula.nome}: ${formula.notacao}`} />
          <dl className="resultados">
            <div className="resultado resultado--destaque">
              <dt>{formula.nome}</dt>
              <dd>{formatarResultado(resultado)} {formula.unidade}</dd>
            </div>
            <div className="resultado">
              <dt>Categoria</dt>
              <dd>{formula.categoria}</dd>
            </div>
            <div className="resultado">
              <dt>Fórmulas no laboratório</dt>
              <dd>{FORMULAS.length}</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  )
}
