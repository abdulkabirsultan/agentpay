import { IsString, IsOptional, IsArray } from 'class-validator';

export class CreateIntentDto {
  @IsString()
  message!: string;
}

export class QueryPaymentsDto {
  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsString()
  limit?: string;

  @IsOptional()
  @IsString()
  offset?: string;
}
