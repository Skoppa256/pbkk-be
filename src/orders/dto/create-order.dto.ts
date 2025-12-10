import { IsString, IsNotEmpty, IsOptional, IsNumber } from 'class-validator';

export class CreateOrderDto {
  // STRUCTURED SHIPPING FIELDS
  @IsNumber()
  @IsOptional()
  provinceId: number;

  @IsOptional()
  @IsString()
  provinceName: string;

  @IsNumber()
  @IsOptional()
  cityId: number;

  @IsOptional()
  @IsString()
  cityName: string;

  @IsNumber()
  @IsOptional()
  subdistrictId: number; // RajaOngkir "district_id"

  @IsOptional()
  @IsString()
  subdistrictName: string;

  @IsOptional()
  @IsString()
  addressDetail: string;

  // COURIER DETAILS
  @IsString()
  @IsOptional()
  courier: string; // "jne", "pos", "tiki"

  @IsString()
  @IsOptional()
  courierService: string; // "REG", "OKE", "YES"

  @IsString()
  @IsOptional()
  estimatedDelivery: string;

  @IsNumber()
  @IsOptional()
  shippingCost: number;

  @IsNumber()
  @IsOptional()
  weight: number; // total weight snapshot (grams)

  // LEGACY FIELD (OPTIONAL)
  @IsOptional()
  @IsString()
  shippingAddress: string;
}
