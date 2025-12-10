import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';
import { OrdersService } from './orders.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';

@Controller('orders')
@UseGuards(JwtAuthGuard)
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  // Checkout
  @Post()
  create(@Body() dto: CreateOrderDto, @Request() req) {
    return this.ordersService.createOrder(req.user.userId, dto);
  }

  // My orders
  @Get('me')
  getMyOrders(@Request() req) {
    return this.ordersService.getMyOrders(req.user.userId);
  }

  // Admin get all
  @Get()
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  getAll() {
    return this.ordersService.getAllOrders();
  }

  // Get one order (customer or admin)
  @Get(':id')
  getOne(@Param('id') id: string, @Request() req) {
    return this.ordersService.getOrder(+id, req.user.userId, req.user.role);
  }

  // Update order status (ADMIN)
  @Patch(':id/status')
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateOrderStatusDto,
  ) {
    return this.ordersService.updateStatus(+id, dto);
  }

  @Post(':id/pay')
  payOrder(@Param('id') id: string, @Request() req) {
    return this.ordersService.payOrder(+id, req.user.userId);
  }

}
