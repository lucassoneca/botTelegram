import { useState } from 'react';
import { NOME_CATEGORIA, testarTitulo } from '../services/botService';
import { mensagemDoErro } from '../services/api';
import type { ResultadoFiltro } from '../types';
import Aviso from './Aviso';

const EXEMPLOS = ['Tênis de Corrida Masculino', 'Botão de Acionamento Elétrico', 'Creatina 300g'];

/** Mostra se um título seria aceito, para conferir mudanças nas palavras do filtro. */
export default function TesteFiltro() {
  const [titulo, setTitulo] = useState('');
  const [resposta, setResposta] = useState<(ResultadoFiltro & { titulo: string }) | null>(null);
  const [erro, setErro] = useState('');

  async function testar(texto: string) {
    if (!texto.trim()) return;
    setErro('');
    try {
      setResposta({ titulo: texto, ...(await testarTitulo(texto)) });
    } catch (e) {
      setResposta(null);
      setErro(mensagemDoErro(e));
    }
  }

  return (
    <section aria-labelledby="titulo-filtro">
      <h2 id="titulo-filtro">Este produto passaria?</h2>
      <p className="apoio">O bot só publica hardware, roupas, calçados e suplementos.</p>
      <form className="teste" onSubmit={(e) => { e.preventDefault(); testar(titulo); }}>
        <div className="campo">
          <label htmlFor="titulo">Título do anúncio</label>
          <input id="titulo" value={titulo} maxLength={200} required onChange={(e) => setTitulo(e.target.value)} />
        </div>
        <button className="botao botao-principal">Testar título</button>
      </form>
      <div className="exemplos">
        {EXEMPLOS.map((texto) => (
          <button key={texto} type="button" className="botao-texto" onClick={() => { setTitulo(texto); testar(texto); }}>
            {texto}
          </button>
        ))}
      </div>
      {erro && <Aviso tipo="erro">{erro}</Aviso>}
      {resposta && (
        <Aviso tipo={resposta.aceito ? 'sucesso' : 'info'}>
          {resposta.aceito && resposta.categoria
            ? `“${resposta.titulo}” passa, em ${NOME_CATEGORIA[resposta.categoria]}.`
            : `“${resposta.titulo}” não passa: está fora das quatro categorias.`}
        </Aviso>
      )}
    </section>
  );
}
