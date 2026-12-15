/** Catálogo de fórmulas visualizáveis — funções puras testadas em formulas.test.ts. */

export type CategoriaFormula =
  | 'Cinemática'
  | 'Dinâmica'
  | 'Energia'
  | 'Rotação e MCU'
  | 'Gravitação'
  | 'Ondas e oscilação'
  | 'Termologia'
  | 'Hidrostática'
  | 'Eletricidade'
  | 'Óptica e fluidos'

export type VisualFormula = 'curva' | 'barra' | 'onda' | 'circulo'

export interface EntradaFormula {
  id: string
  rotulo: string
  unidade: string
  min: number
  max: number
  passo: number
  padrao: number
}

export interface FormulaDef {
  id: string
  nome: string
  categoria: CategoriaFormula
  notacao: string
  descricao: string
  unidade: string
  entradas: EntradaFormula[]
  visual: VisualFormula
  calcular: (valores: Record<string, number>) => number
}

function val(valores: Record<string, number>, id: string): number {
  return valores[id] ?? 0
}

const GRAU = Math.PI / 180

/** Formata resultado em qualquer escala (0,00123 -> 0,00123; 8,9e14 -> 8,99e14). */
export function formatarResultado(valor: number): string {
  if (Number.isNaN(valor)) return '—'
  if (!Number.isFinite(valor)) return '∞'
  const abs = Math.abs(valor)
  if (abs !== 0 && (abs < 0.01 || abs >= 1e15)) {
    return valor.toExponential(2).replace('.', ',').replace('e+', '·10^').replace('e', '·10^')
  }
  const casas = abs >= 1000 ? 0 : abs >= 1 ? 2 : abs >= 0.01 ? 3 : 4
  return valor.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas })
}

export function valoresPadrao(formula: FormulaDef): Record<string, number> {
  return Object.fromEntries(formula.entradas.map((e) => [e.id, e.padrao]))
}

/** Amostra a fórmula variando a primeira entrada (eixo x dos gráficos). */
export function amostrarFormula(formula: FormulaDef, valores: Record<string, number>, pontos = 80): { x: number; y: number }[] {
  const primeira = formula.entradas[0]
  if (!primeira) return []
  const saida: { x: number; y: number }[] = []
  for (let i = 0; i <= pontos; i++) {
    const x = primeira.min + ((primeira.max - primeira.min) * i) / pontos
    const y = formula.calcular({ ...valores, [primeira.id]: x })
    if (Number.isFinite(y)) saida.push({ x, y })
  }
  return saida
}

export const FORMULAS: FormulaDef[] = [
  /* ---------------- Cinemática ---------------- */
  {
    id: 'velocidade-media',
    nome: 'Velocidade média',
    categoria: 'Cinemática',
    notacao: 'vₘ = Δs / Δt',
    descricao: 'Quanto de espaço foi percorrido por segundo, na média.',
    unidade: 'm/s',
    visual: 'curva',
    entradas: [
      { id: 'deslocamento', rotulo: 'Deslocamento Δs', unidade: 'm', min: 0, max: 1000, passo: 10, padrao: 200 },
      { id: 'tempo', rotulo: 'Tempo Δt', unidade: 's', min: 1, max: 120, passo: 1, padrao: 10 },
    ],
    calcular: (v) => val(v, 'deslocamento') / val(v, 'tempo'),
  },
  {
    id: 'aceleracao-media',
    nome: 'Aceleração média',
    categoria: 'Cinemática',
    notacao: 'aₘ = Δv / Δt',
    descricao: 'Quanto a velocidade muda a cada segundo.',
    unidade: 'm/s²',
    visual: 'curva',
    entradas: [
      { id: 'variacaoV', rotulo: 'Variação de velocidade Δv', unidade: 'm/s', min: 0, max: 40, passo: 1, padrao: 12 },
      { id: 'tempo', rotulo: 'Tempo Δt', unidade: 's', min: 1, max: 30, passo: 1, padrao: 4 },
    ],
    calcular: (v) => val(v, 'variacaoV') / val(v, 'tempo'),
  },
  {
    id: 'torricelli',
    nome: 'Torricelli (MUV)',
    categoria: 'Cinemática',
    notacao: 'v² = v₀² + 2·a·Δs',
    descricao: 'Velocidade final no MUV sem precisar do tempo — cai bem em frenagens.',
    unidade: 'm/s',
    visual: 'curva',
    entradas: [
      { id: 'v0', rotulo: 'Velocidade inicial v₀', unidade: 'm/s', min: 0, max: 40, passo: 1, padrao: 10 },
      { id: 'aceleracao', rotulo: 'Aceleração a', unidade: 'm/s²', min: 0, max: 10, passo: 0.5, padrao: 3 },
      { id: 'deslocamento', rotulo: 'Deslocamento Δs', unidade: 'm', min: 1, max: 200, passo: 5, padrao: 50 },
    ],
    calcular: (v) => Math.sqrt(Math.max(0, val(v, 'v0') ** 2 + 2 * val(v, 'aceleracao') * val(v, 'deslocamento'))),
  },
  {
    id: 'distancia-frenagem',
    nome: 'Distância de frenagem',
    categoria: 'Cinemática',
    notacao: 'Δs = v² / (2·a)',
    descricao: 'Espaço até parar com desaceleração constante — cresce com o quadrado da velocidade.',
    unidade: 'm',
    visual: 'curva',
    entradas: [
      { id: 'velocidade', rotulo: 'Velocidade', unidade: 'm/s', min: 5, max: 60, passo: 1, padrao: 25 },
      { id: 'desaceleracao', rotulo: 'Desaceleração', unidade: 'm/s²', min: 1, max: 10, passo: 0.5, padrao: 5 },
    ],
    calcular: (v) => val(v, 'velocidade') ** 2 / (2 * val(v, 'desaceleracao')),
  },
  {
    id: 'altura-queda',
    nome: 'Altura em queda livre',
    categoria: 'Cinemática',
    notacao: 'h = ½·g·t²',
    descricao: 'Distância que um corpo solto do repouso percorre em t segundos.',
    unidade: 'm',
    visual: 'curva',
    entradas: [
      { id: 'tempo', rotulo: 'Tempo de queda t', unidade: 's', min: 0.1, max: 10, passo: 0.1, padrao: 2 },
      { id: 'gravidade', rotulo: 'Gravidade g', unidade: 'm/s²', min: 1, max: 25, passo: 0.01, padrao: 9.81 },
    ],
    calcular: (v) => 0.5 * val(v, 'gravidade') * val(v, 'tempo') ** 2,
  },
  {
    id: 'tempo-queda',
    nome: 'Tempo de queda',
    categoria: 'Cinemática',
    notacao: 't = √(2·h / g)',
    descricao: 'Quanto tempo leva para cair de uma altura h, partindo do repouso.',
    unidade: 's',
    visual: 'curva',
    entradas: [
      { id: 'altura', rotulo: 'Altura h', unidade: 'm', min: 1, max: 200, passo: 1, padrao: 45 },
      { id: 'gravidade', rotulo: 'Gravidade g', unidade: 'm/s²', min: 1, max: 25, passo: 0.01, padrao: 9.81 },
    ],
    calcular: (v) => Math.sqrt((2 * val(v, 'altura')) / val(v, 'gravidade')),
  },
  {
    id: 'deslocamento-muv',
    nome: 'Deslocamento no MUV',
    categoria: 'Cinemática',
    notacao: 'Δs = v₀·t + ½·a·t²',
    descricao: 'Espaço percorrido com aceleração constante.',
    unidade: 'm',
    visual: 'curva',
    entradas: [
      { id: 'v0', rotulo: 'Velocidade inicial v₀', unidade: 'm/s', min: 0, max: 30, passo: 1, padrao: 5 },
      { id: 'tempo', rotulo: 'Tempo t', unidade: 's', min: 0, max: 20, passo: 0.5, padrao: 6 },
      { id: 'aceleracao', rotulo: 'Aceleração a', unidade: 'm/s²', min: 0, max: 10, passo: 0.5, padrao: 2 },
    ],
    calcular: (v) => val(v, 'v0') * val(v, 'tempo') + 0.5 * val(v, 'aceleracao') * val(v, 'tempo') ** 2,
  },
  /* ---------------- Dinâmica ---------------- */
  {
    id: 'forca-resultante',
    nome: 'Força resultante (2ª lei de Newton)',
    categoria: 'Dinâmica',
    notacao: 'F = m·a',
    descricao: 'Força necessária para acelerar uma massa.',
    unidade: 'N',
    visual: 'curva',
    entradas: [
      { id: 'massa', rotulo: 'Massa m', unidade: 'kg', min: 1, max: 100, passo: 1, padrao: 10 },
      { id: 'aceleracao', rotulo: 'Aceleração a', unidade: 'm/s²', min: 0, max: 20, passo: 0.5, padrao: 3 },
    ],
    calcular: (v) => val(v, 'massa') * val(v, 'aceleracao'),
  },
  {
    id: 'peso',
    nome: 'Força peso',
    categoria: 'Dinâmica',
    notacao: 'P = m·g',
    descricao: 'Atração gravitacional sobre a massa — na Lua, pesa bem menos.',
    unidade: 'N',
    visual: 'curva',
    entradas: [
      { id: 'massa', rotulo: 'Massa m', unidade: 'kg', min: 1, max: 100, passo: 1, padrao: 10 },
      { id: 'gravidade', rotulo: 'Gravidade g', unidade: 'm/s²', min: 1, max: 25, passo: 0.01, padrao: 9.81 },
    ],
    calcular: (v) => val(v, 'massa') * val(v, 'gravidade'),
  },
  {
    id: 'componente-x',
    nome: 'Componente x de uma força',
    categoria: 'Dinâmica',
    notacao: 'Fx = F·cos θ',
    descricao: 'Projeção horizontal de uma força inclinada.',
    unidade: 'N',
    visual: 'barra',
    entradas: [
      { id: 'forca', rotulo: 'Força F', unidade: 'N', min: 1, max: 200, passo: 5, padrao: 80 },
      { id: 'angulo', rotulo: 'Ângulo θ', unidade: '°', min: 0, max: 90, passo: 1, padrao: 35 },
    ],
    calcular: (v) => val(v, 'forca') * Math.cos(val(v, 'angulo') * GRAU),
  },
  {
    id: 'componente-y',
    nome: 'Componente y de uma força',
    categoria: 'Dinâmica',
    notacao: 'Fy = F·sen θ',
    descricao: 'Projeção vertical de uma força inclinada.',
    unidade: 'N',
    visual: 'barra',
    entradas: [
      { id: 'forca', rotulo: 'Força F', unidade: 'N', min: 1, max: 200, passo: 5, padrao: 80 },
      { id: 'angulo', rotulo: 'Ângulo θ', unidade: '°', min: 0, max: 90, passo: 1, padrao: 35 },
    ],
    calcular: (v) => val(v, 'forca') * Math.sin(val(v, 'angulo') * GRAU),
  },
  {
    id: 'lei-de-hooke',
    nome: 'Lei de Hooke',
    categoria: 'Dinâmica',
    notacao: 'F = k·x',
    descricao: 'Força que uma mola exerce ao ser deformada de x.',
    unidade: 'N',
    visual: 'curva',
    entradas: [
      { id: 'k', rotulo: 'Constante k', unidade: 'N/m', min: 10, max: 1000, passo: 10, padrao: 200 },
      { id: 'deformacao', rotulo: 'Deformação x', unidade: 'm', min: 0, max: 0.5, passo: 0.01, padrao: 0.12 },
    ],
    calcular: (v) => val(v, 'k') * val(v, 'deformacao'),
  },
  {
    id: 'forca-atrito',
    nome: 'Força de atrito cinético',
    categoria: 'Dinâmica',
    notacao: 'F = μ·N',
    descricao: 'Atrito entre superfícies em movimento: depende do coeficiente μ e da normal N.',
    unidade: 'N',
    visual: 'curva',
    entradas: [
      { id: 'mu', rotulo: 'Coeficiente μ', unidade: '', min: 0, max: 1, passo: 0.01, padrao: 0.4 },
      { id: 'normal', rotulo: 'Força normal N', unidade: 'N', min: 10, max: 500, passo: 10, padrao: 200 },
    ],
    calcular: (v) => val(v, 'mu') * val(v, 'normal'),
  },
  {
    id: 'resultante-vetorial',
    nome: 'Resultante de duas componentes',
    categoria: 'Dinâmica',
    notacao: 'R = √(Fx² + Fy²)',
    descricao: 'Módulo da força resultante pelo teorema de Pitágoras.',
    unidade: 'N',
    visual: 'barra',
    entradas: [
      { id: 'fx', rotulo: 'Componente Fx', unidade: 'N', min: 0, max: 200, passo: 5, padrao: 60 },
      { id: 'fy', rotulo: 'Componente Fy', unidade: 'N', min: 0, max: 200, passo: 5, padrao: 80 },
    ],
    calcular: (v) => Math.hypot(val(v, 'fx'), val(v, 'fy')),
  },
  {
    id: 'torque',
    nome: 'Torque (momento de força)',
    categoria: 'Dinâmica',
    notacao: 'τ = F·r·sen θ',
    descricao: 'Efeito de giro de uma força aplicada a uma distância r do eixo.',
    unidade: 'N·m',
    visual: 'barra',
    entradas: [
      { id: 'forca', rotulo: 'Força F', unidade: 'N', min: 1, max: 200, passo: 5, padrao: 50 },
      { id: 'braco', rotulo: 'Braço r', unidade: 'm', min: 0.1, max: 5, passo: 0.1, padrao: 1.2 },
      { id: 'angulo', rotulo: 'Ângulo θ', unidade: '°', min: 10, max: 180, passo: 5, padrao: 90 },
    ],
    calcular: (v) => val(v, 'forca') * val(v, 'braco') * Math.sin(val(v, 'angulo') * GRAU),
  },
  {
    id: 'impulso',
    nome: 'Impulso de uma força',
    categoria: 'Dinâmica',
    notacao: 'I = F·Δt',
    descricao: 'Força aplicada durante um tempo — muda a quantidade de movimento.',
    unidade: 'N·s',
    visual: 'barra',
    entradas: [
      { id: 'forca', rotulo: 'Força F', unidade: 'N', min: 1, max: 500, passo: 10, padrao: 120 },
      { id: 'tempo', rotulo: 'Duração Δt', unidade: 's', min: 0.1, max: 10, passo: 0.1, padrao: 0.8 },
    ],
    calcular: (v) => val(v, 'forca') * val(v, 'tempo'),
  },
  {
    id: 'quantidade-movimento',
    nome: 'Quantidade de movimento',
    categoria: 'Dinâmica',
    notacao: 'p = m·v',
    descricao: '“Inércia em movimento” de um corpo — conservada nas colisões.',
    unidade: 'kg·m/s',
    visual: 'barra',
    entradas: [
      { id: 'massa', rotulo: 'Massa m', unidade: 'kg', min: 1, max: 100, passo: 1, padrao: 12 },
      { id: 'velocidade', rotulo: 'Velocidade v', unidade: 'm/s', min: 0, max: 50, passo: 1, padrao: 8 },
    ],
    calcular: (v) => val(v, 'massa') * val(v, 'velocidade'),
  },
  /* ---------------- Energia ---------------- */
  {
    id: 'energia-cinetica',
    nome: 'Energia cinética',
    categoria: 'Energia',
    notacao: 'Ec = ½·m·v²',
    descricao: 'Energia do movimento — dobrar a velocidade quadruplica a Ec.',
    unidade: 'J',
    visual: 'curva',
    entradas: [
      { id: 'massa', rotulo: 'Massa m', unidade: 'kg', min: 1, max: 100, passo: 1, padrao: 10 },
      { id: 'velocidade', rotulo: 'Velocidade v', unidade: 'm/s', min: 0, max: 50, passo: 1, padrao: 12 },
    ],
    calcular: (v) => 0.5 * val(v, 'massa') * val(v, 'velocidade') ** 2,
  },
  {
    id: 'energia-potencial-gravitacional',
    nome: 'Energia potencial gravitacional',
    categoria: 'Energia',
    notacao: 'Ep = m·g·h',
    descricao: 'Energia guardada pela altura em relação ao solo.',
    unidade: 'J',
    visual: 'curva',
    entradas: [
      { id: 'massa', rotulo: 'Massa m', unidade: 'kg', min: 1, max: 100, passo: 1, padrao: 10 },
      { id: 'gravidade', rotulo: 'Gravidade g', unidade: 'm/s²', min: 1, max: 25, passo: 0.01, padrao: 9.81 },
      { id: 'altura', rotulo: 'Altura h', unidade: 'm', min: 0, max: 100, passo: 1, padrao: 15 },
    ],
    calcular: (v) => val(v, 'massa') * val(v, 'gravidade') * val(v, 'altura'),
  },
  {
    id: 'energia-potencial-elastica',
    nome: 'Energia potencial elástica',
    categoria: 'Energia',
    notacao: 'Ep = ½·k·x²',
    descricao: 'Energia guardada numa mola deformada.',
    unidade: 'J',
    visual: 'curva',
    entradas: [
      { id: 'k', rotulo: 'Constante k', unidade: 'N/m', min: 10, max: 1000, passo: 10, padrao: 200 },
      { id: 'deformacao', rotulo: 'Deformação x', unidade: 'm', min: 0, max: 0.5, passo: 0.01, padrao: 0.2 },
    ],
    calcular: (v) => 0.5 * val(v, 'k') * val(v, 'deformacao') ** 2,
  },
  {
    id: 'trabalho',
    nome: 'Trabalho de uma força',
    categoria: 'Dinâmica',
    notacao: 'W = F·d·cos θ',
    descricao: 'Só a componente da força na direção do deslocamento realiza trabalho.',
    unidade: 'J',
    visual: 'barra',
    entradas: [
      { id: 'forca', rotulo: 'Força F', unidade: 'N', min: 1, max: 500, passo: 10, padrao: 100 },
      { id: 'deslocamento', rotulo: 'Deslocamento d', unidade: 'm', min: 0, max: 100, passo: 1, padrao: 25 },
      { id: 'angulo', rotulo: 'Ângulo θ com o deslocamento', unidade: '°', min: 0, max: 90, passo: 5, padrao: 30 },
    ],
    calcular: (v) => val(v, 'forca') * val(v, 'deslocamento') * Math.cos(val(v, 'angulo') * GRAU),
  },
  {
    id: 'potencia-trabalho',
    nome: 'Potência média',
    categoria: 'Energia',
    notacao: 'P = W / Δt',
    descricao: 'Ritmo em que o trabalho é realizado.',
    unidade: 'W',
    visual: 'curva',
    entradas: [
      { id: 'trabalho', rotulo: 'Trabalho W', unidade: 'J', min: 10, max: 10000, passo: 100, padrao: 2000 },
      { id: 'tempo', rotulo: 'Tempo Δt', unidade: 's', min: 0.5, max: 60, passo: 0.5, padrao: 5 },
    ],
    calcular: (v) => val(v, 'trabalho') / val(v, 'tempo'),
  },
  {
    id: 'potencia-forca',
    nome: 'Potência de uma força',
    categoria: 'Energia',
    notacao: 'P = F·v',
    descricao: 'Potência instantânea com força na direção do movimento.',
    unidade: 'W',
    visual: 'curva',
    entradas: [
      { id: 'forca', rotulo: 'Força F', unidade: 'N', min: 1, max: 500, passo: 10, padrao: 80 },
      { id: 'velocidade', rotulo: 'Velocidade v', unidade: 'm/s', min: 0, max: 50, passo: 1, padrao: 10 },
    ],
    calcular: (v) => val(v, 'forca') * val(v, 'velocidade'),
  },
  {
    id: 'energia-mecanica',
    nome: 'Energia mecânica total',
    categoria: 'Energia',
    notacao: 'Em = Ec + Ep',
    descricao: 'Soma das energias cinética e potencial (conservada sem atrito).',
    unidade: 'J',
    visual: 'barra',
    entradas: [
      { id: 'cinetica', rotulo: 'Energia cinética Ec', unidade: 'J', min: 0, max: 1000, passo: 10, padrao: 300 },
      { id: 'potencial', rotulo: 'Energia potencial Ep', unidade: 'J', min: 0, max: 1000, passo: 10, padrao: 450 },
    ],
    calcular: (v) => val(v, 'cinetica') + val(v, 'potencial'),
  },
  {
    id: 'rendimento',
    nome: 'Rendimento de uma máquina',
    categoria: 'Energia',
    notacao: 'η = Wútil / Wtotal',
    descricao: 'Fração da energia que vira trabalho útil (o resto vira calor etc.).',
    unidade: '%',
    visual: 'barra',
    entradas: [
      { id: 'util', rotulo: 'Trabalho útil', unidade: 'J', min: 0, max: 1000, passo: 10, padrao: 300 },
      { id: 'total', rotulo: 'Energia total', unidade: 'J', min: 10, max: 2000, passo: 10, padrao: 1000 },
    ],
    calcular: (v) => (100 * val(v, 'util')) / val(v, 'total'),
  },
  {
    id: 'energia-relativistica',
    nome: 'Energia relativística (E = mc²)',
    categoria: 'Energia',
    notacao: 'E = m·c²',
    descricao: 'A energia equivalente de uma massa — 1 kg vira ~9×10¹⁶ J.',
    unidade: 'J',
    visual: 'curva',
    entradas: [
      { id: 'massa', rotulo: 'Massa m', unidade: 'kg', min: 0.001, max: 1, passo: 0.001, padrao: 0.01 },
    ],
    calcular: (v) => val(v, 'massa') * 299792458 ** 2,
  },
  /* ---------------- Rotação e MCU ---------------- */
  {
    id: 'velocidade-angular',
    nome: 'Velocidade angular média',
    categoria: 'Rotação e MCU',
    notacao: 'ω = Δθ / Δt',
    descricao: 'Ritmo de giro em radianos por segundo.',
    unidade: 'rad/s',
    visual: 'circulo',
    entradas: [
      { id: 'angulo', rotulo: 'Ângulo Δθ', unidade: 'rad', min: 0, max: 40, passo: 0.5, padrao: 12.6 },
      { id: 'tempo', rotulo: 'Tempo Δt', unidade: 's', min: 0.5, max: 30, passo: 0.5, padrao: 4 },
    ],
    calcular: (v) => val(v, 'angulo') / val(v, 'tempo'),
  },
  {
    id: 'velocidade-linear-circular',
    nome: 'Velocidade linear no MCU',
    categoria: 'Rotação e MCU',
    notacao: 'v = ω·R',
    descricao: 'Velocidade tangencial de um ponto girando a raio R.',
    unidade: 'm/s',
    visual: 'circulo',
    entradas: [
      { id: 'omega', rotulo: 'Velocidade angular ω', unidade: 'rad/s', min: 0, max: 30, passo: 0.5, padrao: 6 },
      { id: 'raio', rotulo: 'Raio R', unidade: 'm', min: 0.1, max: 10, passo: 0.1, padrao: 2 },
    ],
    calcular: (v) => val(v, 'omega') * val(v, 'raio'),
  },
  {
    id: 'periodo-circular',
    nome: 'Período de um giro',
    categoria: 'Rotação e MCU',
    notacao: 'T = 2π / ω',
    descricao: 'Tempo de uma volta completa.',
    unidade: 's',
    visual: 'circulo',
    entradas: [
      { id: 'omega', rotulo: 'Velocidade angular ω', unidade: 'rad/s', min: 0.5, max: 30, passo: 0.5, padrao: 3 },
    ],
    calcular: (v) => (2 * Math.PI) / val(v, 'omega'),
  },
  {
    id: 'forca-centripeta',
    nome: 'Força centrípeta',
    categoria: 'Rotação e MCU',
    notacao: 'Fc = m·v² / R',
    descricao: 'Força que “puxa” o corpo para o centro da trajetória circular.',
    unidade: 'N',
    visual: 'circulo',
    entradas: [
      { id: 'massa', rotulo: 'Massa m', unidade: 'kg', min: 0.5, max: 100, passo: 0.5, padrao: 5 },
      { id: 'velocidade', rotulo: 'Velocidade v', unidade: 'm/s', min: 1, max: 60, passo: 1, padrao: 15 },
      { id: 'raio', rotulo: 'Raio R', unidade: 'm', min: 0.5, max: 100, passo: 0.5, padrao: 12 },
    ],
    calcular: (v) => (val(v, 'massa') * val(v, 'velocidade') ** 2) / val(v, 'raio'),
  },
  {
    id: 'aceleracao-centripeta',
    nome: 'Aceleração centrípeta',
    categoria: 'Rotação e MCU',
    notacao: 'a = v² / R',
    descricao: 'Aceleração que mantém o movimento circular, sempre rumo ao centro.',
    unidade: 'm/s²',
    visual: 'circulo',
    entradas: [
      { id: 'velocidade', rotulo: 'Velocidade v', unidade: 'm/s', min: 1, max: 60, passo: 1, padrao: 20 },
      { id: 'raio', rotulo: 'Raio R', unidade: 'm', min: 0.5, max: 100, passo: 0.5, padrao: 8 },
    ],
    calcular: (v) => val(v, 'velocidade') ** 2 / val(v, 'raio'),
  },
  {
    id: 'energia-cinetica-rotacao',
    nome: 'Energia cinética de rotação',
    categoria: 'Rotação e MCU',
    notacao: 'Ec = ½·I·ω²',
    descricao: 'Energia de um corpo girando.',
    unidade: 'J',
    visual: 'circulo',
    entradas: [
      { id: 'inercia', rotulo: 'Momento de inércia I', unidade: 'kg·m²', min: 0.1, max: 20, passo: 0.1, padrao: 2 },
      { id: 'omega', rotulo: 'Velocidade angular ω', unidade: 'rad/s', min: 0, max: 40, passo: 1, padrao: 8 },
    ],
    calcular: (v) => 0.5 * val(v, 'inercia') * val(v, 'omega') ** 2,
  },
  {
    id: 'momento-inercia-disco',
    nome: 'Momento de inércia de um disco',
    categoria: 'Rotação e MCU',
    notacao: 'I = ½·M·R²',
    descricao: '“Massa de giro” de um disco maciço em torno do centro.',
    unidade: 'kg·m²',
    visual: 'circulo',
    entradas: [
      { id: 'massa', rotulo: 'Massa M', unidade: 'kg', min: 0.5, max: 50, passo: 0.5, padrao: 4 },
      { id: 'raio', rotulo: 'Raio R', unidade: 'm', min: 0.1, max: 3, passo: 0.1, padrao: 0.8 },
    ],
    calcular: (v) => 0.5 * val(v, 'massa') * val(v, 'raio') ** 2,
  },
  {
    id: 'momento-angular',
    nome: 'Momento angular',
    categoria: 'Rotação e MCU',
    notacao: 'L = I·ω',
    descricao: 'Quantidade de movimento de giro — conservada sem torque externo.',
    unidade: 'kg·m²/s',
    visual: 'circulo',
    entradas: [
      { id: 'inercia', rotulo: 'Momento de inércia I', unidade: 'kg·m²', min: 0.1, max: 20, passo: 0.1, padrao: 2 },
      { id: 'omega', rotulo: 'Velocidade angular ω', unidade: 'rad/s', min: 0, max: 40, passo: 1, padrao: 8 },
    ],
    calcular: (v) => val(v, 'inercia') * val(v, 'omega'),
  },
  /* ---------------- Gravitação ---------------- */
  {
    id: 'forca-gravitacional',
    nome: 'Força gravitacional universal',
    categoria: 'Gravitação',
    notacao: 'F = G·M·m / r²',
    descricao: 'Atração entre dois corpos — cai com o quadrado da distância.',
    unidade: 'N',
    visual: 'curva',
    entradas: [
      { id: 'massa1', rotulo: 'Massa M', unidade: '10²⁴ kg', min: 0.1, max: 10, passo: 0.1, padrao: 5.97 },
      { id: 'massa2', rotulo: 'Massa m', unidade: '10²⁴ kg', min: 0.01, max: 2, passo: 0.01, padrao: 0.07 },
      { id: 'distancia', rotulo: 'Distância r', unidade: '10³ km', min: 10, max: 500, passo: 5, padrao: 384 },
    ],
    calcular: (v) => (6.674e-11 * (val(v, 'massa1') * 1e24) * (val(v, 'massa2') * 1e24)) / (val(v, 'distancia') * 1e3) ** 2,
  },
  {
    id: 'gravidade-superficie',
    nome: 'Gravidade na superfície',
    categoria: 'Gravitação',
    notacao: 'g = G·M / R²',
    descricao: 'Aceleração da gravidade num planeta de massa M e raio R (Terra ≈ 9,8).',
    unidade: 'm/s²',
    visual: 'curva',
    entradas: [
      { id: 'massa', rotulo: 'Massa M', unidade: '10²⁴ kg', min: 0.1, max: 10, passo: 0.1, padrao: 5.97 },
      { id: 'raio', rotulo: 'Raio R', unidade: 'km', min: 500, max: 20000, passo: 100, padrao: 6371 },
    ],
    calcular: (v) => (6.674 * val(v, 'massa') * 1e7) / val(v, 'raio') ** 2,
  },
  {
    id: 'velocidade-orbital',
    nome: 'Velocidade orbital circular',
    categoria: 'Gravitação',
    notacao: 'v = √(G·M / r)',
    descricao: 'Velocidade para orbitar sem cair — a Estação Espacial vai a ~7,7 km/s.',
    unidade: 'm/s',
    visual: 'curva',
    entradas: [
      { id: 'massa', rotulo: 'Massa M', unidade: '10²⁴ kg', min: 0.1, max: 10, passo: 0.1, padrao: 5.97 },
      { id: 'distancia', rotulo: 'Distância do centro r', unidade: 'km', min: 6500, max: 50000, passo: 250, padrao: 7000 },
    ],
    calcular: (v) => Math.sqrt((6.674e-11 * val(v, 'massa') * 1e24) / (val(v, 'distancia') * 1e3)),
  },
  {
    id: 'periodo-orbital',
    nome: 'Período orbital (Kepler)',
    categoria: 'Gravitação',
    notacao: 'T = 2π·√(r³ / G·M)',
    descricao: 'Tempo de uma volta completa em órbita circular.',
    unidade: 's',
    visual: 'curva',
    entradas: [
      { id: 'massa', rotulo: 'Massa M', unidade: '10²⁴ kg', min: 0.1, max: 10, passo: 0.1, padrao: 5.97 },
      { id: 'distancia', rotulo: 'Distância do centro r', unidade: 'km', min: 6500, max: 50000, passo: 250, padrao: 7000 },
    ],
    calcular: (v) => 2 * Math.PI * Math.sqrt((val(v, 'distancia') * 1e3) ** 3 / (6.674e-11 * val(v, 'massa') * 1e24)),
  },
  {
    id: 'velocidade-escape',
    nome: 'Velocidade de escape',
    categoria: 'Gravitação',
    notacao: 'v = √(2·G·M / R)',
    descricao: 'Velocidade mínima para nunca mais voltar ao planeta (Terra ≈ 11,2 km/s).',
    unidade: 'm/s',
    visual: 'curva',
    entradas: [
      { id: 'massa', rotulo: 'Massa M', unidade: '10²⁴ kg', min: 0.1, max: 10, passo: 0.1, padrao: 5.97 },
      { id: 'raio', rotulo: 'Raio R', unidade: 'km', min: 500, max: 20000, passo: 100, padrao: 6371 },
    ],
    calcular: (v) => Math.sqrt((2 * 6.674e-11 * val(v, 'massa') * 1e24) / (val(v, 'raio') * 1e3)),
  },
  /* ---------------- Ondas e oscilação ---------------- */
  {
    id: 'comprimento-de-onda',
    nome: 'Comprimento de onda',
    categoria: 'Ondas e oscilação',
    notacao: 'λ = v / f',
    descricao: 'Distância entre duas cristas vizinhas da onda.',
    unidade: 'm',
    visual: 'onda',
    entradas: [
      { id: 'velocidade', rotulo: 'Velocidade da onda v', unidade: 'm/s', min: 10, max: 1000, passo: 10, padrao: 340 },
      { id: 'frequencia', rotulo: 'Frequência f', unidade: 'Hz', min: 20, max: 2000, passo: 20, padrao: 440 },
    ],
    calcular: (v) => val(v, 'velocidade') / val(v, 'frequencia'),
  },
  {
    id: 'velocidade-da-onda',
    nome: 'Velocidade da onda',
    categoria: 'Ondas e oscilação',
    notacao: 'v = λ·f',
    descricao: 'Produto do comprimento de onda pela frequência.',
    unidade: 'm/s',
    visual: 'onda',
    entradas: [
      { id: 'lambda', rotulo: 'Comprimento de onda λ', unidade: 'm', min: 0.05, max: 10, passo: 0.05, padrao: 0.77 },
      { id: 'frequencia', rotulo: 'Frequência f', unidade: 'Hz', min: 10, max: 2000, passo: 10, padrao: 440 },
    ],
    calcular: (v) => val(v, 'lambda') * val(v, 'frequencia'),
  },
  {
    id: 'periodo-onda',
    nome: 'Período de uma onda',
    categoria: 'Ondas e oscilação',
    notacao: 'T = 1 / f',
    descricao: 'Tempo de uma oscilação completa.',
    unidade: 's',
    visual: 'onda',
    entradas: [
      { id: 'frequencia', rotulo: 'Frequência f', unidade: 'Hz', min: 0.5, max: 100, passo: 0.5, padrao: 2 },
    ],
    calcular: (v) => 1 / val(v, 'frequencia'),
  },
  {
    id: 'frequencia-angular-onda',
    nome: 'Frequência angular',
    categoria: 'Ondas e oscilação',
    notacao: 'ω = 2π·f',
    descricao: 'Frequência em radianos por segundo, usada no MHS.',
    unidade: 'rad/s',
    visual: 'onda',
    entradas: [
      { id: 'frequencia', rotulo: 'Frequência f', unidade: 'Hz', min: 0.5, max: 100, passo: 0.5, padrao: 3 },
    ],
    calcular: (v) => 2 * Math.PI * val(v, 'frequencia'),
  },
  {
    id: 'periodo-pendulo',
    nome: 'Período do pêndulo simples',
    categoria: 'Ondas e oscilação',
    notacao: 'T = 2π·√(L / g)',
    descricao: 'O período depende só do comprimento L — um pêndulo de 1 m bate ~2 s na Terra.',
    unidade: 's',
    visual: 'onda',
    entradas: [
      { id: 'comprimento', rotulo: 'Comprimento L', unidade: 'm', min: 0.1, max: 5, passo: 0.1, padrao: 1 },
      { id: 'gravidade', rotulo: 'Gravidade g', unidade: 'm/s²', min: 1, max: 25, passo: 0.01, padrao: 9.81 },
    ],
    calcular: (v) => 2 * Math.PI * Math.sqrt(val(v, 'comprimento') / val(v, 'gravidade')),
  },
  {
    id: 'velocidade-maxima-mhs',
    nome: 'Velocidade máxima no MHS',
    categoria: 'Ondas e oscilação',
    notacao: 'vₘáx = ω·A',
    descricao: 'Velocidade no centro da trajetória de um oscilador harmônico.',
    unidade: 'm/s',
    visual: 'onda',
    entradas: [
      { id: 'omega', rotulo: 'Frequência angular ω', unidade: 'rad/s', min: 0.5, max: 30, passo: 0.5, padrao: 6.28 },
      { id: 'amplitude', rotulo: 'Amplitude A', unidade: 'm', min: 0.05, max: 2, passo: 0.05, padrao: 0.3 },
    ],
    calcular: (v) => val(v, 'omega') * val(v, 'amplitude'),
  },
  {
    id: 'aceleracao-maxima-mhs',
    nome: 'Aceleração máxima no MHS',
    categoria: 'Ondas e oscilação',
    notacao: 'aₘáx = ω²·A',
    descricao: 'Aceleração nas extremidades da trajetória do oscilador.',
    unidade: 'm/s²',
    visual: 'onda',
    entradas: [
      { id: 'omega', rotulo: 'Frequência angular ω', unidade: 'rad/s', min: 0.5, max: 30, passo: 0.5, padrao: 6.28 },
      { id: 'amplitude', rotulo: 'Amplitude A', unidade: 'm', min: 0.05, max: 2, passo: 0.05, padrao: 0.3 },
    ],
    calcular: (v) => val(v, 'omega') ** 2 * val(v, 'amplitude'),
  },
  /* ---------------- Termologia ---------------- */
  {
    id: 'conversao-celsius-fahrenheit',
    nome: 'Celsius para Fahrenheit',
    categoria: 'Termologia',
    notacao: 'F = 1,8·C + 32',
    descricao: 'Conversão de escalas termométricas.',
    unidade: '°F',
    visual: 'curva',
    entradas: [{ id: 'celsius', rotulo: 'Temperatura', unidade: '°C', min: -50, max: 150, passo: 1, padrao: 25 }],
    calcular: (v) => 1.8 * val(v, 'celsius') + 32,
  },
  {
    id: 'conversao-celsius-kelvin',
    nome: 'Celsius para Kelvin',
    categoria: 'Termologia',
    notacao: 'K = C + 273,15',
    descricao: 'Kelvin não tem “graus”: 0 K é o zero absoluto.',
    unidade: 'K',
    visual: 'curva',
    entradas: [{ id: 'celsius', rotulo: 'Temperatura', unidade: '°C', min: -50, max: 150, passo: 1, padrao: 25 }],
    calcular: (v) => val(v, 'celsius') + 273.15,
  },
  {
    id: 'dilatacao-linear',
    nome: 'Dilatação térmica linear',
    categoria: 'Termologia',
    notacao: 'ΔL = L·α·ΔT',
    descricao: 'Quanto um material cresce ao aquecer (α em 10⁻⁶/°C).',
    unidade: 'm',
    visual: 'curva',
    entradas: [
      { id: 'comprimento', rotulo: 'Comprimento L', unidade: 'm', min: 0.1, max: 10, passo: 0.1, padrao: 2 },
      { id: 'alpha', rotulo: 'Coeficiente α', unidade: '10⁻⁶/°C', min: 0, max: 30, passo: 0.5, padrao: 12 },
      { id: 'variacaoT', rotulo: 'Variação ΔT', unidade: '°C', min: 1, max: 200, passo: 5, padrao: 50 },
    ],
    calcular: (v) => val(v, 'comprimento') * (val(v, 'alpha') * 1e-6) * val(v, 'variacaoT'),
  },
  {
    id: 'calor-sensivel',
    nome: 'Calor sensível',
    categoria: 'Termologia',
    notacao: 'Q = m·c·ΔT',
    descricao: 'Calor para mudar a temperatura de uma massa (c da água ≈ 4186 J/kg·°C).',
    unidade: 'J',
    visual: 'curva',
    entradas: [
      { id: 'massa', rotulo: 'Massa m', unidade: 'kg', min: 0.1, max: 10, passo: 0.1, padrao: 1 },
      { id: 'calorEspecifico', rotulo: 'Calor específico c', unidade: 'J/kg·°C', min: 100, max: 5000, passo: 10, padrao: 4186 },
      { id: 'variacaoT', rotulo: 'Variação ΔT', unidade: '°C', min: 1, max: 100, passo: 1, padrao: 20 },
    ],
    calcular: (v) => val(v, 'massa') * val(v, 'calorEspecifico') * val(v, 'variacaoT'),
  },
  {
    id: 'calor-latente',
    nome: 'Calor latente',
    categoria: 'Termologia',
    notacao: 'Q = m·L',
    descricao: 'Calor para mudar de fase (fundir/evaporar) sem mudar a temperatura.',
    unidade: 'J',
    visual: 'curva',
    entradas: [
      { id: 'massa', rotulo: 'Massa m', unidade: 'kg', min: 0.1, max: 10, passo: 0.1, padrao: 1 },
      { id: 'latente', rotulo: 'Latente L', unidade: 'kJ/kg', min: 10, max: 3000, passo: 10, padrao: 334 },
    ],
    calcular: (v) => val(v, 'massa') * val(v, 'latente') * 1000,
  },
  /* ---------------- Hidrostática ---------------- */
  {
    id: 'densidade',
    nome: 'Densidade',
    categoria: 'Hidrostática',
    notacao: 'ρ = m / V',
    descricao: 'Massa por unidade de volume (água ≈ 1000 kg/m³).',
    unidade: 'kg/m³',
    visual: 'curva',
    entradas: [
      { id: 'massa', rotulo: 'Massa m', unidade: 'kg', min: 0.1, max: 100, passo: 0.1, padrao: 10 },
      { id: 'volume', rotulo: 'Volume V', unidade: 'm³', min: 0.001, max: 1, passo: 0.001, padrao: 0.01 },
    ],
    calcular: (v) => val(v, 'massa') / val(v, 'volume'),
  },
  {
    id: 'pressao-forca',
    nome: 'Pressão (força/área)',
    categoria: 'Hidrostática',
    notacao: 'p = F / A',
    descricao: 'Pressão de uma força sobre uma superfície.',
    unidade: 'Pa',
    visual: 'curva',
    entradas: [
      { id: 'forca', rotulo: 'Força F', unidade: 'N', min: 10, max: 1000, passo: 10, padrao: 500 },
      { id: 'area', rotulo: 'Área A', unidade: 'm²', min: 0.001, max: 2, passo: 0.001, padrao: 0.05 },
    ],
    calcular: (v) => val(v, 'forca') / val(v, 'area'),
  },
  {
    id: 'pressao-hidrostatica',
    nome: 'Pressão hidrostática',
    categoria: 'Hidrostática',
    notacao: 'p = ρ·g·h',
    descricao: 'Pressão num líquido cresce com a profundidade h.',
    unidade: 'Pa',
    visual: 'barra',
    entradas: [
      { id: 'densidade', rotulo: 'Densidade ρ', unidade: 'kg/m³', min: 100, max: 2000, passo: 50, padrao: 1000 },
      { id: 'gravidade', rotulo: 'Gravidade g', unidade: 'm/s²', min: 1, max: 25, passo: 0.01, padrao: 9.81 },
      { id: 'profundidade', rotulo: 'Profundidade h', unidade: 'm', min: 0.1, max: 50, passo: 0.5, padrao: 5 },
    ],
    calcular: (v) => val(v, 'densidade') * val(v, 'gravidade') * val(v, 'profundidade'),
  },
  {
    id: 'empuxo',
    nome: 'Empuxo de Arquimedes',
    categoria: 'Hidrostática',
    notacao: 'E = ρ·V·g',
    descricao: 'Força para cima que o líquido faz no volume submerso (V em m³).',
    unidade: 'N',
    visual: 'barra',
    entradas: [
      { id: 'densidade', rotulo: 'Densidade do líquido ρ', unidade: 'kg/m³', min: 100, max: 2000, passo: 50, padrao: 1000 },
      { id: 'volume', rotulo: 'Volume submerso V', unidade: 'm³', min: 0.001, max: 1, passo: 0.001, padrao: 0.1 },
      { id: 'gravidade', rotulo: 'Gravidade g', unidade: 'm/s²', min: 1, max: 25, passo: 0.01, padrao: 9.81 },
    ],
    calcular: (v) => val(v, 'densidade') * val(v, 'volume') * val(v, 'gravidade'),
  },
  /* ---------------- Eletricidade ---------------- */
  {
    id: 'lei-de-ohm',
    nome: 'Lei de Ohm',
    categoria: 'Eletricidade',
    notacao: 'V = R·I',
    descricao: 'Tensão num resistor é resistência × corrente.',
    unidade: 'V',
    visual: 'curva',
    entradas: [
      { id: 'resistencia', rotulo: 'Resistência R', unidade: 'Ω', min: 1, max: 1000, passo: 1, padrao: 48 },
      { id: 'corrente', rotulo: 'Corrente I', unidade: 'A', min: 0.01, max: 10, passo: 0.01, padrao: 0.25 },
    ],
    calcular: (v) => val(v, 'resistencia') * val(v, 'corrente'),
  },
  {
    id: 'potencia-eletrica',
    nome: 'Potência elétrica',
    categoria: 'Eletricidade',
    notacao: 'P = V·I',
    descricao: 'Potência consumida/fornecida num circuito.',
    unidade: 'W',
    visual: 'curva',
    entradas: [
      { id: 'tensao', rotulo: 'Tensão V', unidade: 'V', min: 1, max: 250, passo: 1, padrao: 127 },
      { id: 'corrente', rotulo: 'Corrente I', unidade: 'A', min: 0.05, max: 20, passo: 0.05, padrao: 2 },
    ],
    calcular: (v) => val(v, 'tensao') * val(v, 'corrente'),
  },
  {
    id: 'efeito-joule',
    nome: 'Energia dissipada por efeito Joule',
    categoria: 'Eletricidade',
    notacao: 'E = R·I²·t',
    descricao: 'Energia virada calor num resistor em t segundos.',
    unidade: 'J',
    visual: 'curva',
    entradas: [
      { id: 'resistencia', rotulo: 'Resistência R', unidade: 'Ω', min: 1, max: 500, passo: 1, padrao: 48 },
      { id: 'corrente', rotulo: 'Corrente I', unidade: 'A', min: 0.05, max: 10, passo: 0.05, padrao: 1 },
      { id: 'tempo', rotulo: 'Tempo t', unidade: 's', min: 1, max: 3600, passo: 10, padrao: 60 },
    ],
    calcular: (v) => val(v, 'resistencia') * val(v, 'corrente') ** 2 * val(v, 'tempo'),
  },
  {
    id: 'resistores-serie',
    nome: 'Resistores em série',
    categoria: 'Eletricidade',
    notacao: 'Req = R₁ + R₂ + R₃',
    descricao: 'Num caminho único, as resistências se somam.',
    unidade: 'Ω',
    visual: 'barra',
    entradas: [
      { id: 'r1', rotulo: 'R₁', unidade: 'Ω', min: 1, max: 500, passo: 1, padrao: 48 },
      { id: 'r2', rotulo: 'R₂', unidade: 'Ω', min: 1, max: 500, passo: 1, padrao: 100 },
      { id: 'r3', rotulo: 'R₃', unidade: 'Ω', min: 1, max: 500, passo: 1, padrao: 220 },
    ],
    calcular: (v) => val(v, 'r1') + val(v, 'r2') + val(v, 'r3'),
  },
  {
    id: 'resistores-paralelo',
    nome: 'Resistores em paralelo',
    categoria: 'Eletricidade',
    notacao: '1/Req = 1/R₁ + 1/R₂ + 1/R₃',
    descricao: 'Em paralelo, o equivalente é sempre menor que o menor resistor.',
    unidade: 'Ω',
    visual: 'barra',
    entradas: [
      { id: 'r1', rotulo: 'R₁', unidade: 'Ω', min: 5, max: 1000, passo: 5, padrao: 100 },
      { id: 'r2', rotulo: 'R₂', unidade: 'Ω', min: 5, max: 1000, passo: 5, padrao: 220 },
      { id: 'r3', rotulo: 'R₃', unidade: 'Ω', min: 5, max: 1000, passo: 5, padrao: 470 },
    ],
    calcular: (v) => 1 / (1 / val(v, 'r1') + 1 / val(v, 'r2') + 1 / val(v, 'r3')),
  },
  {
    id: 'resistividade',
    nome: 'Resistência pelo material',
    categoria: 'Eletricidade',
    notacao: 'R = ρ·L / A',
    descricao: 'ρ em 10⁻⁸ Ω·m e A em 10⁻⁶ m² (cobre ≈ 1,7).',
    unidade: 'Ω',
    visual: 'curva',
    entradas: [
      { id: 'rho', rotulo: 'Resistividade ρ', unidade: '10⁻⁸ Ω·m', min: 1, max: 200, passo: 0.1, padrao: 1.7 },
      { id: 'comprimento', rotulo: 'Comprimento L', unidade: 'm', min: 0.1, max: 100, passo: 0.5, padrao: 10 },
      { id: 'area', rotulo: 'Área A', unidade: '10⁻⁶ m²', min: 0.1, max: 10, passo: 0.1, padrao: 1 },
    ],
    calcular: (v) => (val(v, 'rho') * 1e-8 * val(v, 'comprimento')) / (val(v, 'area') * 1e-6),
  },
  {
    id: 'forca-coulomb',
    nome: 'Força de Coulomb',
    categoria: 'Eletricidade',
    notacao: 'F = k·q₁·q₂ / r²',
    descricao: 'Força entre duas cargas (em μC), a r centímetros uma da outra.',
    unidade: 'N',
    visual: 'curva',
    entradas: [
      { id: 'q1', rotulo: 'Carga q₁', unidade: 'μC', min: 1, max: 100, passo: 1, padrao: 10 },
      { id: 'q2', rotulo: 'Carga q₂', unidade: 'μC', min: 1, max: 100, passo: 1, padrao: 10 },
      { id: 'distancia', rotulo: 'Distância r', unidade: 'cm', min: 1, max: 100, passo: 1, padrao: 10 },
    ],
    calcular: (v) => (8.99e9 * (val(v, 'q1') * 1e-6) * (val(v, 'q2') * 1e-6)) / (val(v, 'distancia') / 100) ** 2,
  },
  /* ---------------- Óptica e fluidos ---------------- */
  {
    id: 'indice-refracao',
    nome: 'Índice de refração',
    categoria: 'Óptica e fluidos',
    notacao: 'n = c / v',
    descricao: 'Quanto a luz “atrasa” no meio (v em 10⁷ m/s; água ≈ 2,25×10⁸).',
    unidade: '',
    visual: 'curva',
    entradas: [{ id: 'velocidade', rotulo: 'Velocidade no meio v', unidade: '10⁷ m/s', min: 5, max: 29.9, passo: 0.1, padrao: 22.5 }],
    calcular: (v) => 299792458 / (val(v, 'velocidade') * 1e7),
  },
  {
    id: 'lei-de-snell',
    nome: 'Ângulo de refração (Snell)',
    categoria: 'Óptica e fluidos',
    notacao: 'n₁·sen θ₁ = n₂·sen θ₂',
    descricao: 'Ao entrar num meio mais denso, o raio se aproxima da normal.',
    unidade: '°',
    visual: 'curva',
    entradas: [
      { id: 'n1', rotulo: 'Índice n₁', unidade: '', min: 1, max: 2, passo: 0.01, padrao: 1 },
      { id: 'angulo1', rotulo: 'Ângulo incidente θ₁', unidade: '°', min: 1, max: 80, passo: 1, padrao: 45 },
      { id: 'n2', rotulo: 'Índice n₂', unidade: '', min: 1, max: 2.5, passo: 0.01, padrao: 1.5 },
    ],
    calcular: (v) => {
      const seno = (val(v, 'n1') / val(v, 'n2')) * Math.sin(val(v, 'angulo1') * GRAU)
      return seno > 1 ? NaN : Math.asin(seno) / GRAU
    },
  },
  {
    id: 'imagem-espelho',
    nome: 'Imagem num espelho (Gauss)',
    categoria: 'Óptica e fluidos',
    notacao: '1/f = 1/p + 1/p′',
    descricao: 'Distância da imagem p′ a partir de f e p em cm (dá ∞ quando p = f).',
    unidade: 'cm',
    visual: 'curva',
    entradas: [
      { id: 'focal', rotulo: 'Distância focal f', unidade: 'cm', min: 5, max: 100, passo: 1, padrao: 20 },
      { id: 'objeto', rotulo: 'Distância do objeto p', unidade: 'cm', min: 10, max: 200, passo: 1, padrao: 50 },
    ],
    calcular: (v) => 1 / (1 / val(v, 'focal') - 1 / val(v, 'objeto')),
  },
  {
    id: 'aumento-espelho',
    nome: 'Aumento linear do espelho',
    categoria: 'Óptica e fluidos',
    notacao: 'A = −p′ / p',
    descricao: 'Tamanho da imagem ÷ tamanho do objeto (negativo = imagem invertida).',
    unidade: '×',
    visual: 'barra',
    entradas: [
      { id: 'focal', rotulo: 'Distância focal f', unidade: 'cm', min: 5, max: 100, passo: 1, padrao: 20 },
      { id: 'objeto', rotulo: 'Distância do objeto p', unidade: 'cm', min: 10, max: 200, passo: 1, padrao: 50 },
    ],
    calcular: (v) => {
      const imagem = 1 / (1 / val(v, 'focal') - 1 / val(v, 'objeto'))
      return -imagem / val(v, 'objeto')
    },
  },
  {
    id: 'vazao',
    nome: 'Vazão volumétrica',
    categoria: 'Óptica e fluidos',
    notacao: 'Q = A·v',
    descricao: 'Volume de fluido que atravessa uma seção por segundo.',
    unidade: 'm³/s',
    visual: 'curva',
    entradas: [
      { id: 'area', rotulo: 'Área da seção A', unidade: 'm²', min: 0.001, max: 1, passo: 0.001, padrao: 0.05 },
      { id: 'velocidade', rotulo: 'Velocidade v', unidade: 'm/s', min: 0.1, max: 20, passo: 0.1, padrao: 3 },
    ],
    calcular: (v) => val(v, 'area') * val(v, 'velocidade'),
  },
  {
    id: 'velocidade-torricelli-fluido',
    nome: 'Velocidade de saída (Torricelli)',
    categoria: 'Óptica e fluidos',
    notacao: 'v = √(2·g·h)',
    descricao: 'Velocidade com que o líquido sai de um furo a profundidade h.',
    unidade: 'm/s',
    visual: 'curva',
    entradas: [
      { id: 'gravidade', rotulo: 'Gravidade g', unidade: 'm/s²', min: 1, max: 25, passo: 0.01, padrao: 9.81 },
      { id: 'profundidade', rotulo: 'Profundidade h', unidade: 'm', min: 0.1, max: 20, passo: 0.1, padrao: 2 },
    ],
    calcular: (v) => Math.sqrt(2 * val(v, 'gravidade') * val(v, 'profundidade')),
  },
]
