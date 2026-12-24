import { BadRequestException } from '@nestjs/common';

import {
  parsePhoneNumberFromString,
} from 'libphonenumber-js';

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function normalizePhone(phone: string): string {
  const parsed = parsePhoneNumberFromString(
    phone.trim(),
    {
      defaultCountry: 'LK',
      extract: false,
    },
  );

  if (!parsed || !parsed.isValid() || parsed.ext) {
    throw new BadRequestException(
      'Invalid phone number',
    );
  }

  return parsed.number;
}