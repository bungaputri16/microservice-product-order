import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Transport } from '@nestjs/microservices';


async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.connectMicroservice({
    transport: Transport.RMQ,
    options: {
      urls: ['amqp://localhost:5672'],   // kalau jalan di host
      queue: 'order_queue',              // sama dengan queue yang dipublish oleh order-service
      queueOptions: { durable: false },
    },
  });
  
  await app.startAllMicroservices();
  // await app.listen(process.env.PORT ?? 3000);
  await app.listen(3000);
}
bootstrap();
