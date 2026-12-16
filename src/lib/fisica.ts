/** Fórmulas dos simuladores — funções puras, testadas em fisica.test.ts. */

export const GRAVIDADES = [
  { nome: 'Terra', valor: 9.81 },
  { nome: 'Lua', valor: 1.62 },
  { nome: 'Marte', valor: 3.71 },
  { nome: 'Júpiter', valor: 24.79 },
] as const;

export function limitar(valor: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, valor));
}

/** Formata número no padrão pt-BR (1.234,56), sem forçar casas desnecessárias no slider. */
export function formatar(valor: number, casas = 2): string {
  return valor.toLocaleString('pt-BR', {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  });
}

export function formatarCurto(valor: number): string {
  return valor.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
}

/* ---------------- Queda livre ----------------
   y medido a partir do solo: y(t) = y₀ + v₀·t − ½·g·t²  (v₀ > 0 = para cima) */

export interface QuedaLivreParams {
  alturaInicial: number;
  velocidadeInicial: number;
  gravidade: number;
}

export function alturaQueda(p: QuedaLivreParams, t: number): number {
  return p.alturaInicial + p.velocidadeInicial * t - 0.5 * p.gravidade * t * t;
}

export function velocidadeQueda(p: QuedaLivreParams, t: number): number {
  return p.velocidadeInicial - p.gravidade * t;
}

/** Raiz positiva de y(t) = 0: tempo até atingir o solo. */
export function tempoQueda(p: QuedaLivreParams): number {
  const { alturaInicial: h, velocidadeInicial: v0, gravidade: g } = p;
  return (v0 + Math.sqrt(v0 * v0 + 2 * g * h)) / g;
}

export function velocidadeNoSolo(p: QuedaLivreParams): number {
  return velocidadeQueda(p, tempoQueda(p));
}

/** Altura máxima atingida (se v₀ > 0, o corpo ainda sobe antes de cair). */
export function alturaMaximaQueda(p: QuedaLivreParams): number {
  if (p.velocidadeInicial <= 0) return p.alturaInicial;
  const tTopo = p.velocidadeInicial / p.gravidade;
  return alturaQueda(p, tTopo);
}

/* ---------------- Movimento retilíneo (MRU / MUV) ----------------
   x(t) = x₀ + v₀·t + ½·a·t²   ·   v(t) = v₀ + a·t */

export interface MovimentoParams {
  posicaoInicial: number;
  velocidadeInicial: number;
  aceleracao: number;
}

export function posicaoMovimento(p: MovimentoParams, t: number): number {
  return p.posicaoInicial + p.velocidadeInicial * t + 0.5 * p.aceleracao * t * t;
}

export function velocidadeMovimento(p: MovimentoParams, t: number): number {
  return p.velocidadeInicial + p.aceleracao * t;
}

export function tipoMovimento(p: MovimentoParams): 'MRU' | 'MUV' {
  return Math.abs(p.aceleracao) < 1e-9 ? 'MRU' : 'MUV';
}

/* ---------------- Lançamento de projétil ---------------- */

export interface ProjetilParams {
  velocidade: number;
  anguloGraus: number;
  gravidade: number;
}

const emRad = (graus: number): number => (graus * Math.PI) / 180;

export function tempoVooProjetil(p: ProjetilParams): number {
  return (2 * p.velocidade * Math.sin(emRad(p.anguloGraus))) / p.gravidade;
}

export function alcanceProjetil(p: ProjetilParams): number {
  return (p.velocidade * p.velocidade * Math.sin(2 * emRad(p.anguloGraus))) / p.gravidade;
}

export function alturaMaximaProjetil(p: ProjetilParams): number {
  const vy = p.velocidade * Math.sin(emRad(p.anguloGraus));
  return (vy * vy) / (2 * p.gravidade);
}

export function posicaoProjetil(p: ProjetilParams, t: number): { x: number; y: number } {
  const angulo = emRad(p.anguloGraus);
  return {
    x: p.velocidade * Math.cos(angulo) * t,
    y: p.velocidade * Math.sin(angulo) * t - 0.5 * p.gravidade * t * t,
  };
}

/* ---------------- Pêndulo simples ----------------
   θ = ângulo a partir da vertical (ponto mais baixo), em radianos;
   ω = velocidade angular dθ/dt, em rad/s.
   Equação do movimento: θ¨ = −(g/L)·sen θ  (sem atrito).
   Massa (bobina) entra só nas energias — o período não depende dela. */

export interface PenduloParams {
  comprimento: number;
  gravidade: number;
  massa: number;
}

export interface EstadoPendulo {
  angulo: number;
  velocidadeAngular: number;
}

/** Período teórico T = 2π·√(L/g) — aproximação de pequenos ângulos (sen θ ≈ θ). */
export function periodoTeorico(comprimento: number, gravidade: number): number {
  if (!(comprimento > 0) || !(gravidade > 0)) return Number.NaN;
  return 2 * Math.PI * Math.sqrt(comprimento / gravidade);
}

export function aceleracaoAngularPendulo(
  estado: Pick<EstadoPendulo, 'angulo'>,
  p: Pick<PenduloParams, 'comprimento' | 'gravidade'>,
): number {
  return -(p.gravidade / p.comprimento) * Math.sin(estado.angulo);
}

/**
 * Um passo de integração (Runge–Kutta 4) com dt fixo.
 * Retorna um estado novo — não muta o recebido.
 */
export function passoPendulo(
  estado: EstadoPendulo,
  p: Pick<PenduloParams, 'comprimento' | 'gravidade'>,
  dt: number,
): EstadoPendulo {
  const derivar = (s: EstadoPendulo): EstadoPendulo => ({
    angulo: s.velocidadeAngular,
    velocidadeAngular: aceleracaoAngularPendulo(s, p),
  });
  const somar = (s: EstadoPendulo, d: EstadoPendulo, escala: number): EstadoPendulo => ({
    angulo: s.angulo + d.angulo * escala,
    velocidadeAngular: s.velocidadeAngular + d.velocidadeAngular * escala,
  });

  const k1 = derivar(estado);
  const k2 = derivar(somar(estado, k1, dt / 2));
  const k3 = derivar(somar(estado, k2, dt / 2));
  const k4 = derivar(somar(estado, k3, dt));

  return {
    angulo: estado.angulo + (dt / 6) * (k1.angulo + 2 * k2.angulo + 2 * k3.angulo + k4.angulo),
    velocidadeAngular:
      estado.velocidadeAngular +
      (dt / 6) * (k1.velocidadeAngular + 2 * k2.velocidadeAngular + 2 * k3.velocidadeAngular + k4.velocidadeAngular),
  };
}

/** Velocidade tangencial da bobina: v = L·ω (sinal segue o sentido do movimento). */
export function velocidadeLinearPendulo(estado: EstadoPendulo, p: PenduloParams): number {
  return p.comprimento * estado.velocidadeAngular;
}

/** Energia cinética: Ec = ½·m·(L·ω)². */
export function energiaCineticaPendulo(estado: EstadoPendulo, p: PenduloParams): number {
  const v = velocidadeLinearPendulo(estado, p);
  return 0.5 * p.massa * v * v;
}

/** Energia potencial: Ep = m·g·L·(1 − cos θ), com zero no ponto mais baixo (θ = 0). */
export function energiaPotencialPendulo(estado: Pick<EstadoPendulo, 'angulo'>, p: PenduloParams): number {
  return p.massa * p.gravidade * p.comprimento * (1 - Math.cos(estado.angulo));
}

/** Energia mecânica total E = Ec + Ep (constante na simulação sem atrito). */
export function energiaMecanicaPendulo(estado: EstadoPendulo, p: PenduloParams): number {
  return energiaCineticaPendulo(estado, p) + energiaPotencialPendulo(estado, p);
}

/**
 * Período medido na simulação: intervalo entre duas passagens consecutivas
 * pelo ponto mais baixo (θ = 0) no MESMO sentido (θ cruzando de + para −),
 * com interpolação linear do instante da travessia entre dois passos.
 * Retorna null se não houver duas travessias dentro de `tempoMaximo`.
 */
export function periodoMedidoPendulo(
  estadoInicial: EstadoPendulo,
  p: Pick<PenduloParams, 'comprimento' | 'gravidade'>,
  dt = 1 / 480,
  tempoMaximo = 60,
): number | null {
  let estado = estadoInicial;
  let tempo = 0;
  let primeiraTravessia: number | null = null;
  const passosMaximos = Math.ceil(tempoMaximo / dt);

  for (let i = 0; i < passosMaximos; i++) {
    const anterior = estado;
    estado = passoPendulo(estado, p, dt);
    if (anterior.angulo > 0 && estado.angulo <= 0) {
      const fracao = anterior.angulo / (anterior.angulo - estado.angulo);
      const travessia = tempo + fracao * dt;
      if (primeiraTravessia === null) {
        primeiraTravessia = travessia;
      } else {
        return travessia - primeiraTravessia;
      }
    }
    tempo += dt;
  }
  return null;
}
