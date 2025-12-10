import { Controller, Post, Param, Body, Req, BadRequestException } from '@nestjs/common';
import { OrdersService } from '../orders/orders.service';
import { MidtransService } from '../midtrans/midtrans.service';

@Controller()
export class PaymentsController {
  constructor(
    private ordersService: OrdersService,
    private midtrans: MidtransService,
  ) {}

  /**
   * User requests to pay for an order → Snap Token returned
   */
  @Post('orders/:id/pay')
  async pay(@Param('id') id: string, @Req() req) {
    const orderId = Number(id);
    const order = await this.ordersService.getOrderRaw(orderId);

    if (!order) throw new BadRequestException('Order not found');

    // Build Snap transaction
    const snap = await this.midtrans.createTransaction(order);

    return { token: snap.token };
  }

  /**
   * Webhook callback from Midtrans
   */
  @Post('payments/notification')
  async notification(@Body() body: any) {
    const valid = this.midtrans.verifySignature(body);
    if (!valid) throw new BadRequestException('Invalid signature');

    const orderNumber = body.order_id;
    const status = body.transaction_status;

    await this.ordersService.updatePaymentStatusByOrderNumber(
      orderNumber,
      status,
    );

    return { success: true };
  }
}
