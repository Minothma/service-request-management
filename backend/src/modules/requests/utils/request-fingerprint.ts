import { createHash } from 'node:crypto';

import type {
  CreateRequestDto,
} from '../dto/create-request.dto';

export function createRequestFingerprint(
  dto: CreateRequestDto,
): string {
  const canonicalPayload = {
    customerId: dto.customerId.toLowerCase(),
    serviceLocationId:
      dto.serviceLocationId.toLowerCase(),
    category: dto.category.trim(),
    title: dto.title.trim(),
    description: dto.description.trim(),
    priority: dto.priority,
  };

  return createHash('sha256')
    .update(JSON.stringify(canonicalPayload))
    .digest('hex');
}