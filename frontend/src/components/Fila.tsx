import { useEffect, useRef, useState } from 'react';
import { buscarOfertas, NOME_CATEGORIA } from '../services/botService';
import { mensagemDoErro } from '../services/api';
import type { Ofertas } from '../types';
import Aviso from './Aviso';
import Mensagem from './Mensagem';

/** Ofertas que passam no filtro agora e a mensagem de cada uma. */
export default function Fila() {
  const [dados, setDados] = useState<Ofertas | null>(null);
  const [erro, setErro] = useState('');
  const [escolhida, setEscolhida] = useState(0);
  const previa = useRef<HTMLElement>(null);

  useEffect(() => {
    buscarOfertas().then(setDados).catch((e) => setErro(mensagemDoErro(e)));
  }, []);

  if (erro) return <Aviso tipo="erro">{erro}</Aviso>;
  if (!dados) return <Aviso>Procurando ofertas no Mercado Livre. Pode levar alguns segundos.</Aviso>;

  const oferta = dados.ofertas[escolhida];
  if (!oferta) return <Aviso>Nenhuma oferta passou no filtro agora.</Aviso>;

  function escolher(indice: number) {
    setEscolhida(indice);
    // No celular a prévia fica abaixo da lista
    if (window.matchMedia('(max-width: 899px)').matches) previa.current?.scrollIntoView({ block: 'start' });
  }

  return (
    <div className="fila">
      <section aria-labelledby="titulo-fila">
        <h2 id="titulo-fila">Ofertas que passam no filtro</h2>
        <p className="apoio">
          {dados.exemplo
            ? 'O Mercado Livre não devolveu ofertas agora. Estes produtos são fictícios, só para mostrar como funciona.'
            : 'Lidas agora do Mercado Livre. Escolha uma para ver a mensagem.'}
        </p>
        <ul className="ofertas">
          {dados.ofertas.map((o, i) => (
            <li key={o.id}>
              <button type="button" aria-pressed={i === escolhida} onClick={() => escolher(i)}>
                <span className="desconto numero">-{o.discountPercent}%</span>
                <span className="oferta-nome">
                  {o.title}
                  <small>
                    {NOME_CATEGORIA[o.category]}
                    {o.publicada && <span className="ja-publicada">Já publicada</span>}
                  </small>
                </span>
                <span className="preco numero">R$ {o.currentPrice}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
      <section ref={previa} className="previa" aria-labelledby="titulo-previa">
        <h2 id="titulo-previa">Como chega no canal</h2>
        <Mensagem key={oferta.id} oferta={oferta} />
      </section>
    </div>
  );
}
