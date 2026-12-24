import { Transform } from 'class-transformer';

import {
  IsEnum,
  IsInt,
  Min,
  IsUUID,
  ValidateIf,
  IsString,
  IsNotEmpty,
  MaxLength,
} from 'class-validator';

import {
  RequestStatus,
} from '../../../generated/prisma/enums';

export class UpdateRequestStatusDto {
  @IsEnum(RequestStatus)
  status!: RequestStatus;

  @IsInt()
  @Min(1)
  version!: number;

  @ValidateIf((_, value) => value !== undefined)
  @IsUUID()
  assignedTechnicianId?: string;

  @ValidateIf((_, value) => value !== undefined)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string'
      ? value.trim()
      : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  notes?: string;

  @ValidateIf((_, value) => value !== undefined)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string'
      ? value.trim()
      : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  resolutionNotes?: string;
}