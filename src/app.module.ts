import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { ProductsModule } from './products/products.module';
import { CartModule } from './cart/cart.module';
import { OrdersModule } from './orders/orders.module';
import { UploadModule } from './upload/upload.module';
import { MailModule } from './mail/mail.module';
import { UsersModule } from './users/users.module';
import { ShippingModule } from './shipping/shipping.module';
import { MidtransService } from './midtrans/midtrans.service';
import { MidtransModule } from './midtrans/midtrans.module';
import { PaymentsController } from './payments/payments.controller';
import { PaymentsModule } from './payments/payments.module';
import { DashboardModule } from './dashboard/dashboard.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule, 
    AuthModule, 
    ProductsModule, 
    CartModule, OrdersModule, UploadModule, MailModule, UsersModule, ShippingModule, MidtransModule, PaymentsModule, DashboardModule],
  controllers: [AppController, PaymentsController],
  providers: [AppService, MidtransService],
})
export class AppModule {}
