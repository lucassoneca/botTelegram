import type { Status } from '../types';

const DATA = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

export default function Historico({ historico }: { historico: Status['historico'] }) {
  return (
    <section aria-labelledby="titulo-historico">
      <h2 id="titulo-historico">Últimas publicadas</h2>
      <p className="apoio">O bot lembra delas por 7 dias para não repetir.</p>
      {historico.length === 0 ? (
        <p>Nada publicado ainda. Ligue o bot com npm start para começar.</p>
      ) : (
        <ol className="historico">
          {historico.map((item) => (
            <li key={item.id}>
              <time className="numero" dateTime={item.postedAt}>{DATA.format(new Date(item.postedAt))}</time>
              <span>{item.title}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
