import { HttpService } from '@nestjs/axios';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class OrderService {
    private readonly logger = new Logger(OrderService.name);
    private readonly baseUrlSeller = 'https://farewayqa1551.myvtex.com/api/oms/pvt/orders?f_status=ready-for-handling';
    private readonly baseUrl = 'https://farewayqa.myvtex.com/api/oms/pvt/orders';

    constructor(private readonly httpService: HttpService, private readonly configService: ConfigService,) { }

    private get headers() {
        return {
            'X-VTEX-API-AppKey': this.configService.get<string>('VTEX_APP_KEY'),
            'X-VTEX-API-AppToken': this.configService.get<string>('VTEX_APP_TOKEN'),
        };
    }

    async getProductsFromVtex(): Promise<any[]> {
        try {
            const { data } = await firstValueFrom(this.httpService.get(this.baseUrlSeller, { headers: this.headers }));

            const orders = data?.list || [];

            const allItems = await Promise.all(
                orders.map(async (order: any) => {
                    try {
                        const orderDetails = await this.getOrderDetails(order.orderId);
                        return await this.mapItems(orderDetails.items, order);
                    } catch (err) {
                        this.logger.warn(`Erro ao buscar detalhes do pedido ${order.orderId}: ${err}`);
                        return [];
                    }
                }),
            );

            return allItems.flat();
        } catch (error) {
            this.logger.error('Erro ao buscar pedidos da VTEX', error);
            throw error;
        }
    }

    private async getOrderDetails(orderId: string): Promise<any> {
        const { data } = await firstValueFrom(
            this.httpService.get(`${this.baseUrl}/${orderId.replace("SLR-", "")}`, { headers: this.headers }),
        );
        console.log({ orderID: orderId.replace("SLR-", ""), customData: data, })
        return data;
    }

    private async mapItems(items: any[], order: any): Promise<any[]> {
        return Promise.all(
            items.map(async (item) => {
                const productEspecifications = await this.getProductEspecifications(item?.productId)
                console.log({ productEspecifications })
                return (
                    {
                        productEspecification: productEspecifications,
                        refId: item?.refId,
                        skuName: item?.name,
                        quantity: item?.quantity ? item.quantity * item.unitMultiplier : 0,
                        unitOfMeasurement: item.unitOfMeasurement === 'uni' ? 'EA' : item.unitOfMeasurement,
                        unitMultiplier: item?.measurementUnit,
                        sellingPrice: item?.sellingPrice ? item.sellingPrice / 100 : '',
                        productNotes: this.getAttachmentValue(item?.attachments, 'Nota')?.Nota,
                        productType: this.getAttachmentValue(item?.attachments, 'ProductType'),
                        orderFinalPrice: order?.value ? order.value / 100 : 0,
                        startTimeWindow: order?.ShippingEstimatedDateMax,
                        paymentSystemName: this.hasAppId(item?.customData, 'commercehub') ? 'CC' : 'EBT',
                        clienteName: order?.clientProfileData?.firstName,
                        clienteLastName: order?.clientProfileData?.lastName,
                        phone: order?.clientProfileData?.phone,
                        orderNumber: order?.orderId,
                        orderNote: order?.openTextField,
                    }
                )
            })
        )

    }

    private async getProductEspecifications(productId: string): Promise<any> {
        const { data } = await firstValueFrom(this.httpService.get(`https://farewayqa.myvtex.com/api/catalog_system/pvt/products/${productId}/specification`, { headers: this.headers }));
        return data
    }

    private getAttachmentValue(attachments: any[], name: string): any {
        const attachment = attachments?.find((a) => a.name === name);
        return attachment?.content?.Nota || attachment?.content?.value || null;
    }

    private hasAppId(customData: any, id: string): boolean {
        return customData?.customApps?.some((app: any) => app.id === id) ?? false;
    }


    getOrders(): string {
        return 'todos os orders';
    }
}
