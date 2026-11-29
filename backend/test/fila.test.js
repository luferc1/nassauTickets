import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { escolherProximoTipo } from '../src/domain/fila.js';

describe('escolherProximoTipo (ciclo SP -> SE|SG -> SP)', () => {
  it('após uma senha não-SP, chama SP se existir', () => {
    assert.equal(escolherProximoTipo(null, { SP: 1, SE: 1, SG: 1 }), 'SP');
    assert.equal(escolherProximoTipo('SG', { SP: 1, SE: 1, SG: 1 }), 'SP');
    assert.equal(escolherProximoTipo('SE', { SP: 2, SE: 1, SG: 1 }), 'SP');
  });

  it('após SP, chama SE antes de SG', () => {
    assert.equal(escolherProximoTipo('SP', { SP: 3, SE: 1, SG: 5 }), 'SE');
  });

  it('após SP sem SE, chama SG', () => {
    assert.equal(escolherProximoTipo('SP', { SP: 3, SE: 0, SG: 5 }), 'SG');
  });

  it('após SP sem SE e sem SG, volta para SP', () => {
    assert.equal(escolherProximoTipo('SP', { SP: 2, SE: 0, SG: 0 }), 'SP');
  });

  it('sem SP, segue a prioridade SE > SG', () => {
    assert.equal(escolherProximoTipo('SG', { SP: 0, SE: 2, SG: 2 }), 'SE');
    assert.equal(escolherProximoTipo('SG', { SP: 0, SE: 0, SG: 2 }), 'SG');
  });

  it('fila vazia retorna null', () => {
    assert.equal(escolherProximoTipo('SP', { SP: 0, SE: 0, SG: 0 }), null);
  });
});
