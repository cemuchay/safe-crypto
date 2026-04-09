import { 
  randomBytes, 
  createCipheriv, 
  createDecipheriv, 
  createSecretKey, 
  type CipherGCMTypes 
} from "node:crypto";

/** * Represents a successful or failed crypto operation.
 */
export type CryptoResult<T> = 
  | { success: true; data: T; error: null }
  | { success: false; data: null; error: string };

/** * Formatted as hex strings: `iv:tag:ciphertext`
 */
export type EncryptedString = `${string}:${string}:${string}`;

export interface CryptoConfig {
  /** A 64-character hex string (256-bit key) */
  encryptionKey: string;
}

/**
 * A production-ready AES-256-GCM encryption engine.
 */
export class AesGcm {
  private readonly algorithm: CipherGCMTypes = "aes-256-gcm";
  private readonly ivLength = 12;
  private readonly secretKey: ReturnType<typeof createSecretKey>;

  constructor(config: CryptoConfig) {
    if (!/^[0-9A-Fa-f]{64}$/.test(config.encryptionKey)) {
      throw new Error("Encryption key must be a 64-character hex string.");
    }
    this.secretKey = createSecretKey(Buffer.from(config.encryptionKey, "hex"));
  }

  /**
   * Encrypts a string and returns a status object.
   */
  safeEncrypt(plaintext: string): CryptoResult<EncryptedString> {
    try {
      const data = this.encrypt(plaintext);
      return { success: true, data, error: null };
    } catch (e) {
      return { success: false, data: null, error: e instanceof Error ? e.message : "Encryption failed" };
    }
  }

  /**
   * Decrypts a string and returns a status object.
   */
  safeDecrypt(payload: EncryptedString): CryptoResult<string> {
    try {
      const data = this.decrypt(payload);
      return { success: true, data, error: null };
    } catch (e) {
      return { success: false, data: null, error: e instanceof Error ? e.message : "Decryption failed" };
    }
  }

  private encrypt(plaintext: string): EncryptedString {
    const iv = randomBytes(this.ivLength);
    const cipher = createCipheriv(this.algorithm, this.secretKey, iv);
    const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
    const tag = cipher.getAuthTag();
    return `${iv.toString("hex")}:${tag.toString("hex")}:${ciphertext.toString("hex")}`;
  }

  private decrypt(payload: EncryptedString): string {
    const [ivHex, tagHex, ctHex] = payload.split(":");
    if (!ivHex || !tagHex || !ctHex) throw new Error("Invalid format");
    const decipher = createDecipheriv(this.algorithm, this.secretKey, Buffer.from(ivHex, "hex"));
    decipher.setAuthTag(Buffer.from(tagHex, "hex"));
    return Buffer.concat([decipher.update(Buffer.from(ctHex, "hex")), decipher.final()]).toString("utf8");
  }

  isEncrypted(value: any): value is EncryptedString {
    if (typeof value !== "string") return false;
    const parts = value.split(":");
    return parts.length === 3 && parts.every(p => /^[0-9A-Fa-f]+$/.test(p));
  }
}