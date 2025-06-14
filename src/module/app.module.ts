import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { OrderController } from 'src/controller/order.controller';
import { OrderMiddleware } from 'src/middleware/orders.middleware';
import { OrderService } from 'src/service/order.service';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule } from '@nestjs/config';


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