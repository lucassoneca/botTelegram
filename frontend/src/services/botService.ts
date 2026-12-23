import type { Categoria, Ofertas, ResultadoFiltro, Status } from '../types';
import { apiRequest } from './api';

export const buscarStatus = () => apiRequest<Status>('/status');
export const buscarOfertas = () => apiRequest<Ofertas>('/ofertas');
export const testarTitulo = (titulo: string) =>
  apiRequest<ResultadoFiltro>(`/filtro?titulo=${encodeURIComponent(titulo)}`);

export const NOME_CATEGORIA: Record<Categoria, string> = {
  hardware: 'Hardware',
  roupas: 'Roupas',
  calcados: 'Calçados',
  suplementos: 'Suplementos',
};
