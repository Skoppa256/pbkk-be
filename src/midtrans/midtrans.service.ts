import { Injectable } from '@nestjs/common';
import * as midtransClient from 'midtrans-client';
import { Order, OrderItem, User } from '@prisma/client';

@Injectable()
export class MidtransService {
  private snap: midtransClient.Snap;

  constructor() {
    this.snap = new midtransClient.Snap({
      isProduction: false, // change in production
      serverKey: process.env.MIDTRANS_SERVER_KEY!,
      clientKey: process.env.MIDTRANS_CLIENT_KEY!,
    });
  }

  /**
   * Build Snap transaction for an order
   */
  async createTransaction(order: any) {
    const uniqueSuffix = Date.now();
    const snapOrderId = `${order.orderNumber}-${uniqueSuffix}`;

    const items = order.items.map((item) => ({
      id: String(item.productId),
      name: item.product.name,
      quantity: item.quantity,
      price: Math.round(item.price),
    }));

    items.push({
      id: "shipping",
      name: "Shipping Cost",
      quantity: 1,
      price: Math.round(order.shippingCost),
    });

    const parameter = {
      transaction_details: {
        order_id: snapOrderId,
        gross_amount: Math.round(order.total),
      },
      customer_details: {
        first_name: order.customer.name,
        email: order.customer.email,
      },
      item_details: items,
    };

    return this.snap.createTransaction(parameter);
  }


  /**
   * Verify webhook status & signature
   */
  verifySignature(body: any): boolean {
    const crypto = require('crypto');
    const signature = crypto
      .createHash('sha512')
      .update(
        body.order_id +
          body.status_code +
          body.gross_amount +
          process.env.MIDTRANS_SERVER_KEY!
      )
      .digest('hex');

    return signature === body.signature_key;
  }
}
