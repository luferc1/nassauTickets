import { NOMES_TIPO } from './format.js';

export function audioSuportado() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

/**
 * Monta o texto falado na chamada: prioridade, senha e guichê.
 * Ex.: "Última chamada. Senha prioritária, S P zero zero um. Guichê 2."
 */
export function montarTextoChamada({ numero, tipo, guiche, ultimaChamada }) {
  const sequencia = numero.slice(-3).split('').join(' ');
  const tipoFalado = tipo.split('').join(' ');
  return [
    ultimaChamada ? 'Última chamada.' : null,
    `Senha ${NOMES_TIPO[tipo]?.toLowerCase() ?? ''}, ${tipoFalado} ${sequencia}.`,
    `Guichê ${guiche}.`,
  ]
    .filter(Boolean)
    .join(' ');
}

export function falar(texto) {
  if (!audioSuportado()) return;
  const fala = new SpeechSynthesisUtterance(texto);
  fala.lang = 'pt-BR';
  fala.rate = 0.9;
  window.speechSynthesis.speak(fala);
}
