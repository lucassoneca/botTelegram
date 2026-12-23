import { useEffect, useState } from 'react';
import Aviso from './components/Aviso';
import Fila from './components/Fila';
import Historico from './components/Historico';
import TesteFiltro from './components/TesteFiltro';
import { mensagemDoErro } from './services/api';
import { buscarStatus } from './services/botService';
import type { Status } from './types';

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

export default function App() {
  const [status, setStatus] = useState<Status | null>(null);
  const [erro, setErro] = useState('');

  useEffect(() => {
    const atualizar = () =>
      buscarStatus()
        .then((s) => { setStatus(s); setErro(''); })
        .catch((e) => setErro(mensagemDoErro(e)));
    atualizar();
    const relogio = setInterval(atualizar, 30_000);
    return () => clearInterval(relogio);
  }, []);

  return (
    <main>
      <header className="situacao">
        <p className="marca">Bot de Ofertas</p>
        {erro && <Aviso tipo="erro">{erro}</Aviso>}
        {status && (
          <>
            <h1>
              {status.botAtivo ? 'O bot está publicando' : 'O bot está desligado'}
            </h1>
            <p className="regra">
              {status.botAtivo ? 'Ele publica' : 'Quando ligado, publica'} até{' '}
              {plural(status.maximoPorCiclo, 'oferta', 'ofertas')} a cada{' '}
              {plural(status.intervaloSegundos, 'segundo', 'segundos')}, com {status.descontoMinimo}% de desconto ou mais.
              {status.ultimoCiclo &&
                ` Na última busca encontrou ${status.ultimoCiclo.found} e publicou ${status.ultimoCiclo.posted}.`}
            </p>
          </>
        )}
      </header>
      <Fila />
      <div className="rodape">
        <TesteFiltro />
        {status && <Historico historico={status.historico} />}
      </div>
    </main>
  );
}
