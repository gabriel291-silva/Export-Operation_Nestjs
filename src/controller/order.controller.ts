import { Controller, Get, Param } from '@nestjs/common';
import { OrderService } from 'src/service/order.service';

@Controller('orders')
export class OrderController {
    constructor(private readonly orderService: OrderService) { }

    @Get(":seller")
    getOrders(
        @Param('seller') seller: string,
    ): Promise<any> {
        return this.orderService.getProductsFromVtex(seller);
    }
}
