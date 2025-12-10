import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { MailService } from '../mail/mail.service';
import { MidtransService } from '../midtrans/midtrans.service';

@Injectable()
export class OrdersService {
  constructor(
    private prisma: PrismaService,
    private mail: MailService,
    private midtrans: MidtransService,
  ) {}

  // ============================================================
  // CREATE ORDER
  // ============================================================
  async createOrder(userId: number, dto: CreateOrderDto) {
    const cart = await this.prisma.cart.findUnique({
      where: { userId },
      include: {
        items: { include: { product: true } },
      },
    });

    if (!cart || cart.items.length === 0)
      throw new BadRequestException('Cart is empty');

    if (dto.shippingCost === undefined || dto.shippingCost === null)
      throw new BadRequestException('Shipping cost is required');

    const subtotal = cart.items.reduce(
      (sum, item) => sum + item.product.price * item.quantity,
      0,
    );

    const total = subtotal + dto.shippingCost;

    // Safely deduct stock with transaction
    const order = await this.prisma.$transaction(async (tx) => {
      // Validate & deduct stock
      for (const item of cart.items) {
        const product = await tx.product.findUnique({
          where: { id: item.productId },
        });

        if (!product) throw new NotFoundException(`Product not found`);
        if (product.stock < item.quantity) {
          throw new BadRequestException(
            `Insufficient stock for ${product.name}. Available: ${product.stock}`,
          );
        }

        await tx.product.update({
          where: { id: product.id },
          data: { stock: product.stock - item.quantity },
        });
      }

      // Create order
      const newOrder = await tx.order.create({
        data: {
          customerId: userId,
          subtotal,
          shippingCost: dto.shippingCost,
          total,

          // Shipping snapshot
          provinceId: dto.provinceId,
          provinceName: dto.provinceName,
          cityId: dto.cityId,
          cityName: dto.cityName,
          subdistrictId: dto.subdistrictId,
          subdistrictName: dto.subdistrictName,
          addressDetail: dto.addressDetail,
          courier: dto.courier,
          courierService: dto.courierService,
          estimatedDelivery: dto.estimatedDelivery,
          weight: dto.weight,
          shippingAddress: dto.shippingAddress ?? '',

          orderNumber: `ORD-${Date.now()}-${Math.floor(
            Math.random() * 10000,
          )}`,

          items: {
            create: cart.items.map((item) => ({
              quantity: item.quantity,
              price: item.product.price,
              productId: item.productId,
            })),
          },
        },
        include: {
          items: true,
          customer: true,
        },
      });

      // Clear cart
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });

      return newOrder;
    });

    // Send email confirmation
    await this.mail.sendOrderConfirmation(order.customer.email, order);

    return order;
  }

  // ============================================================
  // LIST ORDERS
  // ============================================================
  async getMyOrders(userId: number) {
    return this.prisma.order.findMany({
      where: { customerId: userId },
      include: {
        items: { include: { product: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getAllOrders() {
    return this.prisma.order.findMany({
      include: {
        items: { include: { product: true } },
        customer: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // ============================================================
  // GET ONE ORDER (permission-checked)
  // ============================================================
  async getOrder(orderId: number, userId: number, role: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: { include: { product: true } },
        customer: true,
      },
    });

    if (!order) throw new NotFoundException('Order not found');

    if (role !== 'ADMIN' && order.customerId !== userId)
      throw new ForbiddenException();

    return order;
  }

  // ============================================================
  // RAW ORDER (no authorization)
  // ============================================================
  async getOrderRaw(orderId: number) {
    return this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: { include: { product: true } },
        customer: true,
      },
    });
  }

  // ============================================================
  // REQUEST MIDTRANS PAYMENT TOKEN
  // ============================================================
  async payOrder(orderId: number, userId: number) {
    const order = await this.getOrderRaw(orderId);

    if (!order) throw new NotFoundException('Order not found');
    if (order.customerId !== userId) throw new ForbiddenException();

    const snap = await this.midtrans.createTransaction(order);

    return {
      token: snap.token,
      redirect_url: snap.redirect_url,
      clientKey: process.env.MIDTRANS_CLIENT_KEY,
    };
  }

  // ============================================================
  // ADMIN: UPDATE ORDER STATUS
  // ============================================================
  async updateStatus(orderId: number, dto: UpdateOrderStatusDto) {
    const updated = await this.prisma.order.update({
      where: { id: orderId },
      data: { status: dto.status },
      include: { customer: true },
    });

    await this.mail.sendOrderStatusUpdate(updated.customer.email, updated);

    return updated;
  }

  // ============================================================
  // WEBHOOK: UPDATE PAYMENT STATUS (Midtrans → Your DB)
  // ============================================================
  async updatePaymentStatusByOrderNumber(
    orderNumber: string,
    paymentStatus: string,
  ) {
    return this.prisma.order.update({
      where: { orderNumber },
      data: { paymentStatus: paymentStatus.toUpperCase() },
    });
  }
}
