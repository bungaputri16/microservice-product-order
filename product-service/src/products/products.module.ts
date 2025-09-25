import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProductsService } from './products.service';
import { ProductsController } from './products.controller';
import { Product } from './products.entity'
import { ClientsModule, Transport} from '@nestjs/microservices';
import { OrdersListener } from './orders.listener';


@Module({
  imports: [
    TypeOrmModule.forFeature([Product]),
    ClientsModule.register([
      {
        name: 'RABBITMQ_SERVICE',
        transport: Transport.RMQ,
        options: {
          urls: ['amqp://rabbitmq:5672'], 
          queue: 'product_queue',
          queueOptions: { durable: false },
        },
      },
    ]),
  ],
  controllers: [ProductsController, OrdersListener],
  providers: [ProductsService],
})
export class ProductsModule {}
