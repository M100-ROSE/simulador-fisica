import { useEffect, useRef, useState } from 'react'

export interface TempoSimulacao {
  /** Tempo atual da animação, em segundos. */
  t: number
  tocando: boolean
  terminou: boolean
  /** Reproduz/Pausa; se a animação terminou, reinicia do zero e reproduz. */
  alternar: () => void
  /** Volta para t = 0 e pausa (usado ao mudar os parâmetros). */
  reiniciar: () => void
}

/**
 * Relógio da animação via requestAnimationFrame, com duração fixa.
 * Ao mudar de parâmetros, quem chama deve chamar reiniciar() para
 * a animação reconstruir a trajetória do novo cenário.
 */
export function useTempo(duracao: number): TempoSimulacao {
  const [t, setT] = useState(0)
  const [tocando, setTocando] = useState(false)
  const duracaoRef = useRef(duracao)
  useEffect(() => {
    duracaoRef.current = duracao
  }, [duracao])

  useEffect(() => {
    if (!tocando) return
    let raf = 0
    let ultimo = performance.now()
    const passo = (agora: number) => {
      const dt = (agora - ultimo) / 1000
      ultimo = agora
      setT((anterior) => {
        const proximo = anterior + dt
        if (proximo >= duracaoRef.current) {
          setTocando(false)
          return duracaoRef.current
        }
        return proximo
      })
      raf = requestAnimationFrame(passo)
    }
    raf = requestAnimationFrame(passo)
    return () => cancelAnimationFrame(raf)
  }, [tocando])

  const terminou = t >= duracao && duracao > 0

  return {
    t,
    tocando,
    terminou,
    alternar: () => {
      if (terminou) {
        setT(0)
        setTocando(true)
      } else {
        setTocando((atual) => !atual)
      }
    },
    reiniciar: () => {
      setT(0)
      setTocando(false)
    },
  }
}
