import { Controller, Get, Query, Post, Body } from '@nestjs/common';
import { ShippingService } from './shipping.service';
import { CalculateCostDto } from './dto/calculate-cost.dto';

@Controller('shipping')
export class ShippingController {
  constructor(private readonly shippingService: ShippingService) {}

  // GET /shipping/provinces
  @Get('provinces')
  getProvinces() {
    return this.shippingService.getProvinces();
  }

  // GET /shipping/cities?province=ID
  @Get('cities')
  getCities(@Query('province') provinceId: string) {
    return this.shippingService.getCities(Number(provinceId));
  }

  // GET /shipping/subdistricts?city=ID
  @Get('subdistricts')
  getSubdistricts(@Query('city') cityId: string) {
    return this.shippingService.getSubdistricts(Number(cityId));
  }

  // POST /shipping/cost
  @Post('cost')
  calculateCost(@Body() dto: CalculateCostDto) {
    return this.shippingService.calculateCost(dto);
  }
}
