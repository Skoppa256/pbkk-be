import { Module } from '@nestjs/common';
import { PaymentsController } from './payments.controller';
import { OrdersModule } from '../orders/orders.module';
import { MidtransModule } from '../midtrans/midtrans.module';

@Module({
  imports: [OrdersModule, MidtransModule],
  controllers: [PaymentsController],
})
export class PaymentsModule {}
