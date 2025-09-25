import { Controller, Inject } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { ProductsService } from './products.service';

@Controller()
export class OrdersListener {
  constructor(private readonly productsService: ProductsService) {}

  @EventPattern('order.created')
  async handleOrderCreated(@Payload() data: { productId: number }) {
    console.log('📩 Received order.created event:', data);
    await this.productsService.reduceQty(data.productId);
  }
}
