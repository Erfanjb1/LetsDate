import crypto from 'node:crypto';
import type { IPasswordHasher } from '../../domain/interfaces/index';

export class ScryptPasswordHasher implements IPasswordHasher {
  private readonly keyLength = 64;

  public async hash(plain: string): Promise<string> {
    const salt = crypto.randomBytes(16).toString('hex');
    const derived = await new Promise<Buffer>((resolve, reject) => {
      crypto.scrypt(plain, salt, this.keyLength, (err, key) => {
        if (err) reject(err);
        else resolve(key);
      });
    });
    return `${salt}:${derived.toString('hex')}`;
  }

  public async verify(plain: string, storedHash: string): Promise<boolean> {
    const [salt, keyHex] = storedHash.split(':');
    if (!salt || !keyHex) return false;

    const storedBuf = Buffer.from(keyHex, 'hex');
    const derived = await new Promise<Buffer>((resolve, reject) => {
      crypto.scrypt(plain, salt, this.keyLength, (err, key) => {
        if (err) reject(err);
        else resolve(key);
      });
    });

    if (storedBuf.length !== derived.length) return false;
    return crypto.timingSafeEqual(storedBuf, derived);
  }
}
