import { Transform } from 'class-transformer';

import {
  IsOptional,
  IsEmail,
  IsString,
  IsNotEmpty,
  MaxLength,
} from 'class-validator';

export class CheckDuplicatesDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  phone?: string;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string'
      ? value.trim().toLowerCase()
      : value,
  )
  @IsEmail()
  @MaxLength(254)
  email?: string;
}