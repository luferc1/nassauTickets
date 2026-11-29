import { useId } from 'react';

/** Campo de formulário acessível (label associado ao input). */
export default function Campo({ rotulo, valor, onChange, tipo = 'text', ...resto }) {
  const id = useId();
  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>
      <input id={id} type={tipo} value={valor} onChange={(e) => onChange(e.target.value)} {...resto} />
    </div>
  );
}
