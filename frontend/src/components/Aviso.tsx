interface AvisoProps {
  tipo?: 'erro' | 'sucesso' | 'info';
  children: React.ReactNode;
}

/** Mensagem de retorno. Erros são anunciados na hora por leitores de tela. */
export default function Aviso({ tipo = 'info', children }: AvisoProps) {
  return (
    <div className={`aviso aviso-${tipo}`} role={tipo === 'erro' ? 'alert' : 'status'}>
      {children}
    </div>
  );
}
