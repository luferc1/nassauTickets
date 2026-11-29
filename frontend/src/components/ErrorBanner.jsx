import { formatarHora } from '../utils/format.js';

/** Aviso de falha de comunicação ou de erro de operação. */
export default function ErrorBanner({ erro, atualizadoEm, children }) {
  if (!erro && !children) return null;
  const semConexao = erro?.semConexao;
  return (
    <div className="banner banner-erro" role="alert">
      {children ?? (
        <>
          <strong>{semConexao ? 'Sem comunicação com o sistema.' : 'Atenção:'}</strong>{' '}
          {semConexao
            ? `Tentando reconectar automaticamente${atualizadoEm ? `. Últimas informações recebidas às ${formatarHora(atualizadoEm)}.` : '.'}`
            : erro.message}
        </>
      )}
    </div>
  );
}
