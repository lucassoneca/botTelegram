import type { Oferta } from '../types';

/** A mensagem como ela aparece no canal do Telegram. */
export default function Mensagem({ oferta }: { oferta: Oferta }) {
  const { caption, buttonText, url } = oferta.mensagem;
  return (
    <div className="telegram">
      <div className="balao">
        {oferta.image && <img src={oferta.image} alt="" onError={(e) => { e.currentTarget.hidden = true; }} />}
        {/* O backend monta este HTML e escapa o que vem do Mercado Livre (src/bot/formatter.js) */}
        <div className="balao-texto" dangerouslySetInnerHTML={{ __html: caption }} />
      </div>
      <a className="balao-botao" href={url} target="_blank" rel="noreferrer">{buttonText}</a>
    </div>
  );
}
