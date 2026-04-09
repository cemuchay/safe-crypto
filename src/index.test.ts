import { describe, it, expect } from 'vitest';
import { AesGcm } from './index.js';

describe('AesGcm Engine', () => {
  const key = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
  const engine = new AesGcm({ encryptionKey: key });

  it('should handle safe decryption of invalid data without crashing', () => {
    const result = engine.safeDecrypt('bad:format:data' as any);
    expect(result.success).toBe(false);
    expect(result.error).toBeTypeOf('string');
  });

  it('should successfully encrypt and decrypt', () => {
    const original = "Top Secret";
    const encrypted = engine.safeEncrypt(original);
    if (encrypted.success) {
      const decrypted = engine.safeDecrypt(encrypted.data);
      expect(decrypted.success).toBe(true);
      expect(decrypted.data).toBe(original);
    }
  });
});