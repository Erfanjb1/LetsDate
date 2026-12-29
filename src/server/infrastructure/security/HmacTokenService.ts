import crypto from 'node:crypto';
import type { ITokenService, TokenPayload } from '../../domain/interfaces/index';
import type { UserRole } from '../../../shared/types/domain';

export class HmacTokenService implements ITokenService {
  private readonly secret: string;
  // 365 days persistent session so users remain logged in across restarts
  private readonly ttlSeconds: number;

  constructor(secret?: string, ttlSeconds = 365 * 24 * 60 * 60) {
    this.secret =
      secret ||
      process.env.APP_JWT_SECRET ||
      'delnameh-studio-solid-persistent-hmac-secret-2026-v1';
    this.ttlSeconds = ttlSeconds;
  }

  public sign(payload: { userId: number; email: string; role: UserRole }): string {
    const now = Math.floor(Date.now() / 1000);
    const fullPayload: TokenPayload = {
      userId: payload.userId,
      email: payload.email,
      role: payload.role,
      iat: now,
      exp: now + this.ttlSeconds,
    };
    const headerB64 = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString(
      'base64url'
    );
    const bodyB64 = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
    const signature = crypto
      .createHmac('sha256', this.secret)
      .update(`${headerB64}.${bodyB64}`)
      .digest('base64url');
    return `${headerB64}.${bodyB64}.${signature}`;
  }

  public verify(token: string): TokenPayload | null {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) return null;
      const [headerB64, bodyB64, signature] = parts;
      const expected = crypto
        .createHmac('sha256', this.secret)
        .update(`${headerB64}.${bodyB64}`)
        .digest('base64url');

      const sigBuf = Buffer.from(signature);
      const expBuf = Buffer.from(expected);
      if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
        return null;
      }

      const decoded = JSON.parse(Buffer.from(bodyB64, 'base64url').toString('utf8')) as TokenPayload;
      const now = Math.floor(Date.now() / 1000);
      if (!decoded.exp || decoded.exp < now) return null;
      return decoded;
    } catch {
      return null;
    }
  }
}
