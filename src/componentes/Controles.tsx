import { formatarCurto, GRAVIDADES } from '../lib/fisica'

interface ControleProps {
  id: string
  rotulo: string
  unidade: string
  valor: number
  min: number
  max: number
  passo: number
  aoMudar: (valor: number) => void
}

/** Slider com o valor atual destacado ao lado do rótulo. */
export function Controle({ id, rotulo, unidade, valor, min, max, passo, aoMudar }: ControleProps) {
  return (
    <div className="controle">
      <label htmlFor={id}>
        {rotulo}
        <span className="controle-valor">
          {formatarCurto(valor)} {unidade}
        </span>
      </label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={passo}
        value={valor}
        onChange={(e) => aoMudar(Number(e.target.value))}
      />
    </div>
  )
}

interface SeletorGravidadeProps {
  id: string
  valor: number
  aoMudar: (valor: number) => void
}

/** Presets de gravidade (Terra, Lua, Marte, Júpiter). */
export function SeletorGravidade({ id, valor, aoMudar }: SeletorGravidadeProps) {
  return (
    <div className="controle">
      <label htmlFor={id}>
        Planeta (gravidade)
        <span className="controle-valor">{formatarCurto(valor)} m/s²</span>
      </label>
      <select
        id={id}
        value={valor}
        onChange={(e) => aoMudar(Number(e.target.value))}
      >
        {GRAVIDADES.map((g) => (
          <option key={g.nome} value={g.valor}>
            {g.nome} — {formatarCurto(g.valor)} m/s²
          </option>
        ))}
      </select>
    </div>
  )
}

interface BotoesSimulacaoProps {
  tocando: boolean
  terminou: boolean
  comecou: boolean
  aoAlternar: () => void
  aoReiniciar: () => void
}

/** Reproduzir/Pausar + Reiniciar, compartilhado pelos simuladores. */
export function BotoesSimulacao({
  tocando,
  terminou,
  comecou,
  aoAlternar,
  aoReiniciar,
}: BotoesSimulacaoProps) {
  const texto = tocando ? 'Pausar' : comecou && !terminou ? 'Continuar' : 'Reproduzir'
  return (
    <div className="botoes">
      <button type="button" className="botao botao--principal" onClick={aoAlternar}>
        {texto}
      </button>
      <button type="button" className="botao" onClick={aoReiniciar}>
        Reiniciar
      </button>
    </div>
  )
}
