import { Body, Controller, Delete, Get, Patch, Post, Request, UseGuards, Param } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CartService } from './cart.service';
import { AddToCartDto } from './dto/add-to-cart.dto';
import { UpdateCartDto } from './dto/update-cart.dto';

@Controller('cart')
@UseGuards(JwtAuthGuard)
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Post('add')
  add(@Body() dto: AddToCartDto, @Request() req) {
    return this.cartService.addToCart(dto, req.user.userId);
  }

  @Patch('update')
  update(@Body() dto: UpdateCartDto, @Request() req) {
    return this.cartService.updateItem(dto, req.user.userId);
  }

  @Delete('remove/:id')
  remove(@Param('id') id: string, @Request() req) {
    return this.cartService.removeItem(+id, req.user.userId);
  }

  @Get()
  getCart(@Request() req) {
    return this.cartService.getCart(req.user.userId);
  }
}
