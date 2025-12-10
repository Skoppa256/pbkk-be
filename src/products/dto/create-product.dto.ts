import { 
  IsNotEmpty, 
  IsNumber, 
  IsOptional, 
  IsString, 
  Min, 
  IsEnum 
} from 'class-validator';
import { CoffeeProcess } from '@prisma/client';

export class CreateProductDto {
  @IsNotEmpty()
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  origin?: string;

  @IsOptional()
  @IsString()
  flavorNotes?: string;

  @IsOptional()
  @IsEnum(CoffeeProcess)
  process?: CoffeeProcess;

  @IsOptional()
  @IsString()
  processor?: string;

  @IsNotEmpty()
  @IsNumber()
  @Min(0)
  price: number;

  @IsNotEmpty()
  @IsNumber()
  @Min(0)
  stock: number;

  // NEW FIELD FOR UPLOADED IMAGE FILENAME
  @IsOptional()
  @IsString()
  image?: string;
}
