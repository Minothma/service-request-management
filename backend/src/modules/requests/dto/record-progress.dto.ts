import { IsInt, IsNotEmpty, IsString, MaxLength, Min } from 'class-validator';

import { Transform } from 'class-transformer';

export class RecordProgressDto {
  @IsInt()
  @Min(1)
  version!: number;

  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  notes!: string;
}
