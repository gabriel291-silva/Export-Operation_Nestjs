import { HttpService } from '@nestjs/axios';
import { Injectable } from '@nestjs/common';
import { firstValueFrom } from 'rxjs';
@Injectable()
export class OrderService {

    constructor(private readonly httpService: HttpService) { }

    getOrders(): any {
        return 'todos os orders';
    }

    async getProductsFromVtex(): Promise<any> {
        const url = '';
        const headers = {
            'X-VTEX-API-AppKey': '',
            'X-VTEX-API-AppToken': '',
        };

        const observableResponse = this.httpService.get(url, { headers });

        // RxJS: converte Observable para Promise
        const response = await firstValueFrom(observableResponse);

        return response.data;
    }

}
