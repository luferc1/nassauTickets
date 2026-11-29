import { NOMES_ESTADO, NOMES_TIPO } from '../utils/format.js';

/** Exibe uma senha com seu tipo e (opcionalmente) estado. */
export default function SenhaCartao({ senha, destaque = false }) {
  return (
    <article className={`senha-cartao tipo-${senha.tipo} ${destaque ? 'senha-destaque' : ''}`} aria-label={`Senha ${senha.numero}`}>
      <p className="senha-numero">{senha.numero}</p>
      <p className="senha-tipo">{NOMES_TIPO[senha.tipo]}</p>
      {senha.estado && <p className="senha-estado">{NOMES_ESTADO[senha.estado] ?? senha.estado}</p>}
    </article>
  );
}
