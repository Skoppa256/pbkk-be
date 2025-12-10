import { Injectable } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  private transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.MAIL_HOST,
      port: Number(process.env.MAIL_PORT),
      secure: false,
      auth: {
        user: process.env.MAIL_USER,
        pass: process.env.MAIL_PASS,
      },
    });
  }

  async sendMail(to: string, subject: string, html: string) {
    await this.transporter.sendMail({
      from: process.env.MAIL_FROM,
      to,
      subject,
      html,
    });
  }

  async sendOrderConfirmation(email: string, order: any) {
    const html = `
      <h2>Thank you for your order!</h2>
      <p>Your order <b>${order.orderNumber}</b> has been received.</p>
      <p>Total: <b>IDR ${order.total.toLocaleString()}</b></p>
      <p>We will notify you when your order status changes.</p>
    `;

    await this.sendMail(email, `Order Confirmation: ${order.orderNumber}`, html);
  }

  async sendOrderStatusUpdate(email: string, order: any) {
    const html = `
      <h2>Your order is now: ${order.status}</h2>
      <p>Order Number: <b>${order.orderNumber}</b></p>
      <p>Status: <b>${order.status}</b></p>
      <p>We will keep you updated on future changes.</p>
    `;

    await this.sendMail(email, `Order Status Update: ${order.orderNumber}`, html);
  }
}
