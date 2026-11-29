import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { VaultEvent } from './types';
import { appendEvent, clearMockData, isValidVaultEvent, listEvents } from './vault';

let store: Record<string, string>;

const validEvent: VaultEvent = {
  id: 'e1',
  device_id: 'd1',
  timestamp: '2026-11-28T10:00:00.000Z',
  kind: 'weight.logged',
  payload: { date: '2026-11-28', kg: 76 },
};

beforeEach(() => {
  store = {};
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => store[key] ?? null,
    setItem: (key: string, value: string) => { store[key] = value; },
    removeItem: (key: string) => { delete store[key]; },
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('mockEvents del modo navegador', () => {
  it('acepta eventos con la forma mínima esperada', () => {
    expect(isValidVaultEvent(validEvent)).toBe(true);
  });

  it('rechaza eventos con campos ausentes o de tipo incorrecto', () => {
    const invalid: unknown[] = [
      null,
      42,
      'evento',
      {},
      { ...validEvent, id: 1 },
      { ...validEvent, kind: null },
      { ...validEvent, timestamp: 'no es una fecha' },
      { ...validEvent, payload: null },
    ];
    for (const value of invalid) expect(isValidVaultEvent(value)).toBe(false);
  });

  it('devuelve los eventos válidos almacenados', async () => {
    store['bt.mock.events'] = JSON.stringify([validEvent]);
    await expect(listEvents()).resolves.toEqual([validEvent]);
  });

  it('descarta y limpia los datos corruptos', async () => {
    for (const raw of ['{', 'null', '"texto"', '[1]', JSON.stringify([{}])]) {
      store['bt.mock.events'] = raw;
      await expect(listEvents()).resolves.toEqual([]);
      expect(store['bt.mock.events']).toBeUndefined();
    }
  });

  it('reutiliza la caché al append y detecta cambios externos', async () => {
    store['bt.mock.events'] = JSON.stringify([validEvent]);
    await expect(listEvents()).resolves.toEqual([validEvent]);

    const second: VaultEvent = { ...validEvent, id: 'e2', kind: 'mood.logged' };
    await appendEvent(second);
    await expect(listEvents()).resolves.toEqual([validEvent, second]);

    // Otra pestaña cambió la bóveda: el texto ya no coincide y se revalida.
    const external: VaultEvent = { ...validEvent, id: 'e3' };
    store['bt.mock.events'] = JSON.stringify([external]);
    await expect(listEvents()).resolves.toEqual([external]);

    clearMockData();
    await expect(listEvents()).resolves.toEqual([]);
  });
});
