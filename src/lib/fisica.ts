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
