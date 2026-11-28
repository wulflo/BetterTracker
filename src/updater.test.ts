import { describe, expect, it } from 'vitest';
import { isNewerVersion, updaterUnavailableReason, validateAsset } from './updater';

describe('detección de versiones', () => {
  it('detecta la actualización de 0.9.3 a 0.9.4', () => {
    expect(isNewerVersion('0.9.4', '0.9.3')).toBe(true);
    expect(isNewerVersion('0.9.3', '0.9.4')).toBe(false);
  });

  it('compara componentes numéricos, no cadenas', () => {
    expect(isNewerVersion('0.10.0', '0.9.9')).toBe(true);
    expect(isNewerVersion('1.0.0', '0.99.99')).toBe(true);
    expect(isNewerVersion('0.9.10', '0.9.9')).toBe(true);
  });

  it('ignora prefijos v y sufijos de revisión', () => {
    expect(isNewerVersion('v0.9.4', '0.9.3')).toBe(true);
    expect(isNewerVersion('0.9.4-1', '0.9.4')).toBe(false);
    expect(isNewerVersion('0.9.4+linux', '0.9.4')).toBe(false);
  });

  it('trata versiones incompletas como ceros', () => {
    expect(isNewerVersion('1', '0.9.9')).toBe(true);
    expect(isNewerVersion('0.9', '0.9.0')).toBe(false);
  });
});

describe('manifiesto publicado real (regresión de detección)', () => {
  // Valores copiados del latest.json publicado de 0.10.7. Si un cambio futuro
  // vuelve a hacer que el cliente no pueda leer el manifiesto o no encuentre
  // la versión nueva, estos casos fallan antes de publicar.
  const published = {
    version: '0.10.7',
    platforms: {
      'linux-deb-x86_64': {
        url: 'https://github.com/wulflo/BetterTracker/releases/download/v0.10.7/Better.Tracker_0.10.7_amd64.deb',
        sha256: '796b80b589e5f29546d0146b32711ede5dc35d1be9bac055f13c0d66ba2d335f',
        size: 4_380_920,
        signature:
          'dW50cnVzdGVkIGNvbW1lbnQ6IHNpZ25hdHVyZSBmcm9tIHRhdXJpIHNlY3JldCBrZXkKUlVSRzYxRUxGa2w0QXlEVWY3T2VDVzV0eXRLbTFOTHY0cW41Q1hDV3NzTVpZMUgxYldyYzhIUXNHS3hTbVpXYUdZZ1hJTDQ0MFBTMEEvUDcxMjE0YWc2VDE0cFpUV2xQaEFFPQp0cnVzdGVkIGNvbW1lbnQ6IHRpbWVzdGFtcDoxNzk1ODE5MzQzCWZpbGU6QmV0dGVyIFRyYWNrZXJfMC4xMC43X2FtZDY0LmRlYgl2ZXJzaW9uOjAuMTAuNwpTSlY3YmNsVXNjaFpKUW9YemNjN1NPZ3AwWDEyYWVJNkxqS09qT3k3b1NkZHNHMGEyaXc1RTczeUNTZ2gzNnhJZjMwdjUrT3A3ZElXam1vK3N4UzBDZz09Cg==',
      },
      'linux-rpm-x86_64': {
        url: 'https://github.com/wulflo/BetterTracker/releases/download/v0.10.7/Better.Tracker-0.10.7-1.x86_64.rpm',
        sha256: 'a252f7b3a2ca210ad71cccd9f2d1545777faca862d33e14db56d0d5cda896d28',
        size: 4_386_934,
        signature:
          'dW50cnVzdGVkIGNvbW1lbnQ6IHNpZ25hdHVyZSBmcm9tIHRhdXJpIHNlY3JldCBrZXkKUlVSRzYxRUxGa2w0QThudjlsREtoVWNOelIyMC9EV2crWlNraEpmNEl0NUdWWURvZDJuUkRpNlpHbTk0M1JEeVpUakI5cWRCYlc1Q1lPeEh1YVBLZkxHS3lrcFdTUFg0cVFJPQp0cnVzdGVkIGNvbW1lbnQ6IHRpbWVzdGFtcDoxNzk1ODE5MzQzCWZpbGU6QmV0dGVyIFRyYWNrZXItMC4xMC43LTEueDg2XzY0LnJwbQl2ZXJzaW9uOjAuMTAuNwpCcU9UMzc3UnpNZ3l3UnlFTnI2dGdxckYwa0NqMFk4QnBSUjQwVGlsWEdpMGtCaWVJZlJ6SVI0OVFUNlpUVndCcGN4Y1BDQi9IZzk3bCtiZUw3Z3dDUT09Cg==',
      },
      'android-aarch64': {
        url: 'https://github.com/wulflo/BetterTracker/releases/download/v0.10.7/app-universal-release.apk',
        // El generador publica el SHA-256 de la APK como `signature` no vacío.
        signature: '1d38a6d76210864910e09051d7673c073b19d6508a3510f8a9827c8610d1afb5',
        sha256: '1d38a6d76210864910e09051d7673c073b19d6508a3510f8a9827c8610d1afb5',
        size: 36_073_161,
      },
    },
  };

  it('detecta el manifiesto publicado como más nuevo que 0.10.6', () => {
    expect(isNewerVersion(published.version, '0.10.6')).toBe(true);
  });

  it('detectará la siguiente versión aunque el manifiesto actual sea 0.10.7', () => {
    expect(isNewerVersion('0.10.8', published.version)).toBe(true);
  });

  it('acepta las tres entradas de descarga manual del manifiesto publicado', () => {
    for (const [key, label] of [
      ['linux-deb-x86_64', 'un paquete .deb'],
      ['linux-rpm-x86_64', 'un paquete .rpm'],
      ['android-aarch64', 'una APK de Android'],
    ] as const) {
      const asset = validateAsset(published.platforms[key], label);
      expect(asset.url).toContain('https://github.com/wulflo/BetterTracker/releases/');
      expect(asset.sha256).toMatch(/^[a-f0-9]{64}$/);
      expect(asset.size).toBe(published.platforms[key].size);
    }
  });

  it('las firmas reales de .deb/.rpm llevan la versión que exige el cliente nuevo', () => {
    for (const key of ['linux-deb-x86_64', 'linux-rpm-x86_64'] as const) {
      const signature = published.platforms[key].signature;
      expect(signature).toBeDefined();
      const decoded = atob(signature!.trim());
      expect(decoded).toContain('trusted comment:');
      expect(decoded).toContain(`version:${published.version}`);
    }
  });
});

describe('actualizaciones gestionadas por la tienda', () => {
  it('explica que MSIX se actualiza desde Microsoft Store', () => {
    expect(updaterUnavailableReason('msix', 'es')).toContain('Microsoft Store');
    expect(updaterUnavailableReason('msix', 'en')).toContain('Microsoft Store');
  });
});

describe('validación del manifiesto de actualizaciones', () => {
  const apk = {
    url: 'https://github.com/wulflo/BetterTracker/releases/download/v0.10.4/app.apk',
    sha256: 'a'.repeat(64),
    size: 12_345,
  };

  it('acepta la firma vacía que publica la release para la APK', () => {
    // Hasta 0.10.4 el generador publicaba `signature: ""` en android-aarch64
    // porque el updater de escritorio exige ese campo; Android no usa minisign.
    // El cliente nuevo debe seguir aceptando esos manifests ya publicados.
    const asset = validateAsset({ ...apk, signature: '' }, 'una APK de Android');
    expect(asset.signature).toBeUndefined();
    expect(asset.sha256).toBe(apk.sha256);
  });

  it('acepta firma ausente o nula como «sin firma»', () => {
    expect(validateAsset(apk, 'una APK de Android').signature).toBeUndefined();
    expect(validateAsset({ ...apk, signature: null }, 'una APK de Android').signature).toBeUndefined();
    expect(validateAsset({ ...apk, signature: '   ' }, 'una APK de Android').signature).toBeUndefined();
  });

  it('conserva una firma base64 válida', () => {
    expect(validateAsset({ ...apk, signature: 'RUQHQUJDREVGRw==\n' }, 'un paquete').signature).toBe(
      'RUQHQUJDREVGRw==',
    );
  });

  it('rechaza firmas con caracteres que no son base64', () => {
    expect(() => validateAsset({ ...apk, signature: 'firma: no válida' }, 'una APK de Android')).toThrow(
      /firma no válida/,
    );
    expect(() => validateAsset({ ...apk, signature: 'abc-def_' }, 'una APK de Android')).toThrow(
      /firma no válida/,
    );
  });
});
