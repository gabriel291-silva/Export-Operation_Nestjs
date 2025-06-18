import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { OrderController } from 'src/controller/order.controller';
import { OrderMiddleware } from 'src/middleware/orders.middleware';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule } from '@nestjs/config';
import { OrderService } from 'src/service/order.service';


@Module({
  imports: [
    HttpModule,
    ConfigModule.forRoot({ isGlobal: true }),],
  controllers: [OrderController],
  providers: [OrderService],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(OrderMiddleware)
      .forRoutes('order');
  }
}