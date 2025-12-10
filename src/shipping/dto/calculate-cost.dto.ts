import { IsNotEmpty, IsNumber, IsString } from 'class-validator';

export class CalculateCostDto {
  @IsNumber()
  @IsNotEmpty()
  destination: number; // district_id

  @IsNumber()
  @IsNotEmpty()
  weight: number; // grams

  @IsString()
  @IsNotEmpty()
  courier: string; // "jne", "pos", "tiki"
}
