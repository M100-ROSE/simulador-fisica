import { useState } from 'react'
import { SimuladorExplorador } from './componentes/SimuladorExplorador'
import { SimuladorMovimento } from './componentes/SimuladorMovimento'
import { SimuladorPendulo } from './componentes/SimuladorPendulo'
import { SimuladorProjetil } from './componentes/SimuladorProjetil'
import { SimuladorQuiz } from './componentes/SimuladorQuiz'
import { SimuladorQuedaLivre } from './componentes/SimuladorQuedaLivre'
import { FORMULAS } from './lib/formulas'

type SimuladorId = 'queda' | 'movimento' | 'projetil' | 'pendulo' | 'explorar' | 'quiz'

const SIMULADORES: { id: SimuladorId; rotulo: string }[] = [
  { id: 'queda', rotulo: 'Queda livre' },
  { id: 'movimento', rotulo: 'MRU / MUV' },
  { id: 'projetil', rotulo: 'Projétil' },
  { id: 'pendulo', rotulo: 'Pêndulo' },
  { id: 'explorar', rotulo: `Explorar ${FORMULAS.length} fórmulas` },
  { id: 'quiz', rotulo: 'Quiz 🏆' },
]

const TECNOLOGIAS = ['React', 'TypeScript', 'Vite', 'Vitest', 'Canvas']

export default function App() {
  const [ativo, setAtivo] = useState<SimuladorId>('queda')

  return (
    <div className="pagina">
      <header className="cabecalho">
        <p className="marca">M-1000 · Laboratório</p>
        <h1>Laboratório de Física</h1>
        <p className="subtitulo">
          Simuladores interativos para visualizar, testar e entender as fórmulas —
          do MRU/MUV à parábola do projétil e à oscilação do pêndulo, mais um explorador com {FORMULAS.length} fórmulas
          de dinâmica, energia, ondas, eletricidade e um quiz para treinar — sem sair do navegador.
        </p>
        <ul className="chips" aria-label="Tecnologias utilizadas">
          {TECNOLOGIAS.map((tech) => (
            <li key={tech}>{tech}</li>
          ))}
        </ul>
      </header>

      <nav className="abas" role="tablist" aria-label="Simuladores">
        {SIMULADORES.map((sim) => (
          <button
            key={sim.id}
            type="button"
            role="tab"
            id={`aba-${sim.id}`}
            aria-selected={ativo === sim.id}
            aria-controls={`painel-${sim.id}`}
            className="aba"
            onClick={() => setAtivo(sim.id)}
          >
            {sim.rotulo}
          </button>
        ))}
      </nav>

      <main>
        {ativo === 'queda' && (
          <div role="tabpanel" id="painel-queda" aria-labelledby="aba-queda">
            <SimuladorQuedaLivre />
          </div>
        )}
        {ativo === 'movimento' && (
          <div role="tabpanel" id="painel-movimento" aria-labelledby="aba-movimento">
            <SimuladorMovimento />
          </div>
        )}
        {ativo === 'projetil' && (
          <div role="tabpanel" id="painel-projetil" aria-labelledby="aba-projetil">
            <SimuladorProjetil />
          </div>
        )}
        {ativo === 'pendulo' && (
          <div role="tabpanel" id="painel-pendulo" aria-labelledby="aba-pendulo">
            <SimuladorPendulo />
          </div>
        )}
        {ativo === 'explorar' && (
          <div role="tabpanel" id="painel-explorar" aria-labelledby="aba-explorar">
            <SimuladorExplorador />
          </div>
        )}
        {ativo === 'quiz' && (
          <div role="tabpanel" id="painel-quiz" aria-labelledby="aba-quiz">
            <SimuladorQuiz />
          </div>
        )}
      </main>

      <footer className="rodape">
        <p>
          Feito por{' '}
          <a href="https://github.com/M100-ROSE" target="_blank" rel="noopener noreferrer">
            Kaike Guerlinguer (@M100-ROSE)
          </a>{' '}
          · Fórmulas testadas com Vitest em <code>src/lib/fisica.ts</code>
        </p>
      </footer>
    </div>
  )
}
