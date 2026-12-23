export type Categoria = 'hardware' | 'roupas' | 'calcados' | 'suplementos';

export interface Oferta {
  id: string;
  title: string;
  category: Categoria;
  currentPrice: string;
  originalPrice: string | null;
  discountPercent: number;
  image: string;
  publicada: boolean;
  mensagem: { caption: string; buttonText: string; url: string };
}

export interface Ofertas {
  /** true quando o Mercado Livre não respondeu e as ofertas são fictícias */
  exemplo: boolean;
  ofertas: Oferta[];
}

export interface Status {
  botAtivo: boolean;
  intervaloSegundos: number;
  descontoMinimo: number;
  maximoPorCiclo: number;
  ultimoCiclo: { finishedAt: string; found: number; posted: number } | null;
  historico: { id: string; title: string; postedAt: string }[];
}

export interface ResultadoFiltro {
  aceito: boolean;
  categoria: Categoria | null;
}
