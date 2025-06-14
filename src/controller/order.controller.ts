import { Controller, Get } from '@nestjs/common';
import { OrderService } from 'src/service/order.service';

@Controller('order')
export class OrderController {
    constructor(private readonly orderService: OrderService) { }

    @Get()
    getOrders(): Promise<any> {
        return this.orderService.getProductsFromVtex();
    }
}
