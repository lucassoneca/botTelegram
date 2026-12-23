// Único lugar do frontend que fala com o backend.
// Em produção o próprio backend entrega estas páginas, por isso o endereço é relativo.

export class ErroApi extends Error {
  status: number;

  constructor(mensagem: string, status: number) {
    super(mensagem);
    this.status = status;
  }
}

export async function apiRequest<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(`/api${endpoint}`, { ...options, headers });
  } catch {
    throw new ErroApi('Não foi possível falar com o servidor. Verifique sua conexão e tente de novo.', 0);
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const mensagem = data?.mensagem || data?.message || 'O servidor não conseguiu responder. Tente de novo em instantes.';
    throw new ErroApi(Array.isArray(mensagem) ? mensagem.join('. ') : mensagem, response.status);
  }
  return data as T;
}

export const mensagemDoErro = (erro: unknown) =>
  erro instanceof Error ? erro.message : 'Algo deu errado. Tente de novo.';
