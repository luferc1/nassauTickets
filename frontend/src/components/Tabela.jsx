/**
 * Tabela genérica e reutilizável.
 * colunas: [{ chave, titulo, render?(linha) }]
 */
export default function Tabela({ legenda, colunas, linhas, vazio = 'Nenhum registro.' }) {
  return (
    <div className="tabela-wrapper">
      <table className="tabela">
        <caption>{legenda}</caption>
        <thead>
          <tr>
            {colunas.map((c) => (
              <th key={c.chave} scope="col">
                {c.titulo}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {linhas.length === 0 ? (
            <tr>
              <td colSpan={colunas.length}>{vazio}</td>
            </tr>
          ) : (
            linhas.map((linha, i) => (
              <tr key={linha.chaveLinha ?? linha.numero ?? linha.senha ?? i}>
                {colunas.map((c) => (
                  <td key={c.chave}>{c.render ? c.render(linha) : (linha[c.chave] ?? '')}</td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
