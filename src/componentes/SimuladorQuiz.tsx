import { useCallback, useMemo, useState } from 'react'
import { FORMULAS, formatarResultado } from '../lib/formulas'
import { conferirResposta, gerarPergunta, pontuarResposta, type PerguntaQuiz } from '../lib/quiz'

const CATEGORIAS = ['Todas', ...Array.from(new Set(FORMULAS.map((f) => f.categoria)))]
const CHAVE_RECORDE = 'simulador-fisica-quiz-recorde'

function lerRecorde(): number {
  try {
    return Number(localStorage.getItem(CHAVE_RECORDE)) || 0
  } catch {
    return 0
  }
}

export function SimuladorQuiz() {
  const [categoria, setCategoria] = useState('Todas')
  const [pergunta, setPergunta] = useState<PerguntaQuiz>(() => gerarPergunta())
  const [escolhida, setEscolhida] = useState<number | null>(null)
  const [pontos, setPontos] = useState(0)
  const [sequencia, setSequencia] = useState(0)
  const [respondidas, setRespondidas] = useState(0)
  const [acertos, setAcertos] = useState(0)
  const [recorde, setRecorde] = useState(lerRecorde)

  const respondida = escolhida !== null
  const acertou = respondida && conferirResposta(pergunta, escolhida)

  const novaPergunta = useCallback(
    (cat: string) => {
      setPergunta(gerarPergunta(Math.random, cat))
      setEscolhida(null)
    },
    [],
  )

  const responder = (indice: number) => {
    if (respondida) return
    const correta = conferirResposta(pergunta, indice)
    const { pontos: ganho, sequencia: novaSeq } = pontuarResposta(correta, sequencia)
    setEscolhida(indice)
    setRespondidas((n) => n + 1)
    if (correta) {
      setAcertos((n) => n + 1)
      setPontos((n) => n + ganho)
    }
    setSequencia(novaSeq)
    if (novaSeq > recorde) {
      setRecorde(novaSeq)
      try {
        localStorage.setItem(CHAVE_RECORDE, String(novaSeq))
      } catch {
        /* sem armazenamento: segue só na sessão */
      }
    }
  }

  const reiniciar = () => {
    setPontos(0)
    setSequencia(0)
    setRespondidas(0)
    setAcertos(0)
    novaPergunta(categoria)
  }

  const trocarCategoria = (cat: string) => {
    setCategoria(cat)
    novaPergunta(cat)
  }

  const precisao = respondidas ? Math.round((acertos / respondidas) * 100) : 0
  const ganhoDaSequencia = useMemo(() => Math.min(100, sequencia * 10), [sequencia])

  return (
    <section className="simulador" aria-labelledby="titulo-quiz">
      <h2 id="titulo-quiz">
        Quiz de fórmulas <span className="badge">{FORMULAS.length} no banco</span>
      </h2>
      <p className="simulador-desc">
        Treino rápido: o quiz sorteia uma fórmula do catálogo, dá os valores e pergunta o resultado.
        Acerte para ganhar <strong>100 pontos</strong> (+bônus de sequência). Errou? A explicação mostra
        a substituição completa — é assim que se aprende.
      </p>

      <div className="layout-simulador">
        <div className="painel">
          <div className="controle">
            <label htmlFor="quiz-categoria">Categoria</label>
            <select
              id="quiz-categoria"
              value={categoria}
              onChange={(e) => trocarCategoria(e.target.value)}
            >
              {CATEGORIAS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <dl className="resultados quiz-placar">
            <div className="resultado resultado--destaque">
              <dt>Pontos</dt>
              <dd>{pontos}</dd>
            </div>
            <div className="resultado">
              <dt>Sequência 🔥</dt>
              <dd>{sequencia}</dd>
            </div>
            <div className="resultado">
              <dt>Acertos</dt>
              <dd>
                {acertos}/{respondidas}
              </dd>
            </div>
            <div className="resultado">
              <dt>Precisão</dt>
              <dd>{respondidas ? `${precisao}%` : '—'}</dd>
            </div>
            <div className="resultado">
              <dt>Recorde de sequência</dt>
              <dd>{recorde}</dd>
            </div>
          </dl>

          <p className="substituicao">
            {sequencia > 0
              ? `Próximo acerto vale ${100 + ganhoDaSequencia} pontos (100 + bônus de ${ganhoDaSequencia}).`
              : 'Acerte para começar uma sequência 🔥'}
          </p>

          <div className="botoes">
            <button type="button" className="botao" onClick={() => novaPergunta(categoria)}>
              Pular pergunta
            </button>
            <button type="button" className="botao" onClick={reiniciar}>
              Zerar placar
            </button>
          </div>
        </div>

        <div>
          <article className="quiz-cartao" aria-labelledby="quiz-pergunta">
            <p className="quiz-categoria">
              {pergunta.formula.categoria} · {pergunta.formula.nome}
            </p>
            <h3 id="quiz-pergunta" className="quiz-titulo">
              {pergunta.formula.notacao} = ?
            </h3>
            <p className="quiz-desc">{pergunta.formula.descricao}</p>

            <ul className="quiz-valores">
              {pergunta.formula.entradas.map((e) => (
                <li key={e.id}>
                  <strong>{e.rotulo}:</strong> {formatarResultado(pergunta.valores[e.id])} {e.unidade}
                </li>
              ))}
            </ul>
            <p className="quiz-pergunta-texto">
              Qual é o resultado, em <strong>{pergunta.formula.unidade}</strong>?
            </p>

            <div className="quiz-opcoes" role="group" aria-label="Alternativas">
              {pergunta.alternativas.map((alt, i) => {
                const ehCorreta = i === pergunta.indiceCorreto
                const ehEscolhida = i === escolhida
                const classe = [
                  'quiz-opcao',
                  respondida && ehCorreta ? 'quiz-opcao--correta' : '',
                  respondida && ehEscolhida && !ehCorreta ? 'quiz-opcao--errada' : '',
                ]
                  .filter(Boolean)
                  .join(' ')
                return (
                  <button
                    key={i}
                    type="button"
                    className={classe}
                    disabled={respondida}
                    aria-pressed={ehEscolhida}
                    onClick={() => responder(i)}
                  >
                    <span className="quiz-opcao-letra">{String.fromCharCode(65 + i)}</span>
                    {formatarResultado(alt)} {pergunta.formula.unidade}
                    {respondida && ehCorreta ? ' ✓' : ''}
                    {respondida && ehEscolhida && !ehCorreta ? ' ✗' : ''}
                  </button>
                )
              })}
            </div>

            {respondida && (
              <div className={`quiz-feedback ${acertou ? 'quiz-feedback--ok' : 'quiz-feedback--erro'}`} role="status">
                <p>
                  <strong>{acertou ? 'Acertou! 🎉' : 'Não foi dessa vez.'}</strong>{' '}
                  {acertou
                    ? `+${pontuarResposta(true, sequencia - 1).pontos} pontos.`
                    : `A resposta certa é ${formatarResultado(pergunta.resposta)} ${pergunta.formula.unidade}.`}
                </p>
                <p className="quiz-explicacao">{pergunta.explicacao}</p>
                <button
                  type="button"
                  className="botao botao--principal"
                  onClick={() => novaPergunta(categoria)}
                >
                  Próxima pergunta →
                </button>
              </div>
            )}
          </article>
        </div>
      </div>
    </section>
  )
}
