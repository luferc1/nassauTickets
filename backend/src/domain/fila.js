/**
 * Regra de priorização (função pura, fácil de testar).
 *
 * Ciclo definido na especificação:  [SP] -> [SE|SG] -> [SP] -> [SE|SG] ...
 *
 *  - Se a última senha chamada NÃO foi SP, a próxima é SP (se existir).
 *  - Se a última senha chamada foi SP, a próxima é SE (se existir) e, na falta dela, SG.
 *  - Quando a fila "preferida" está vazia, o sistema segue a mesma ordem de prioridade
 *    (SP > SE > SG) sobre as filas que tiverem senhas.
 *
 * @param {string|null} ultimoTipo  tipo da última senha chamada (ou null)
 * @param {{SP:number,SE:number,SG:number}} disponiveis  quantidade aguardando por tipo
 * @returns {'SP'|'SE'|'SG'|null}
 */
export function escolherProximoTipo(ultimoTipo, disponiveis) {
  const ordem = ultimoTipo === 'SP' ? ['SE', 'SG', 'SP'] : ['SP', 'SE', 'SG'];
  return ordem.find((tipo) => (disponiveis[tipo] ?? 0) > 0) ?? null;
}
