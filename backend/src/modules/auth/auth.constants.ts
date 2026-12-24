import { ConfigService } from '@nestjs/config';

export const JWT_ISSUER = 'servicedesk';

export const JWT_AUDIENCE = 'servicedesk-api';

export const JWT_EXPIRATION_SECONDS = 900;

export function getJwtSecret(
  configService: ConfigService,
): string {
  const secret =
    configService.getOrThrow<string>('JWT_SECRET');

  if (!/^[a-fA-F0-9]{64}$/.test(secret)) {
    throw new Error(
      'JWT_SECRET must be a 64-character hexadecimal key',
    );
  }

  return secret;
}