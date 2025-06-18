import { HttpService } from '@nestjs/axios';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import getAttachmentByName from 'src/util/getAttachmentByName';
import { formatDateUS, hasAppId } from 'src/util/hasAppId';

@Injectable()
export class OrderService {
    private readonly logger = new Logger(OrderService.name);
    private readonly baseUrl = '';

    constructor(private readonly httpService: HttpService, private readonly configService: ConfigService,) { }

    private get headers() {
        return {
            'X-VTEX-API-AppKey': this.configService.get<string>('VTEX_APP_KEY'),
            'X-VTEX-API-AppToken': this.configService.get<string>('VTEX_APP_TOKEN'),
        };
    }
    private get urlBase() {
        return this.configService.get<string>('VTEX_ADMIN_MAIN_URL')
    }

    async getProductsFromVtex(seller: string) {
        const response = await this.getOrderOperations(seller)
        if (!seller) return "seller não identificado";
        const allProducts62: any[] = []
        const allProducts54: any[] = []
        await Promise.all(
            response.map(async (order) => {
                try {
                    const {
                        items,
                        phone,
                        fistName,
                        lastName,
                        customData,
                        value,
                        openTextField,
                        orderId,
                        ShippingEstimatedDateMax
                    } = await this.getOrderCompleted(order?.orderId)

                    const listProducts = items?.map((item: any) => ({
                        refId: item?.refId,
                        skuName: item?.name,
                        quantity: item?.quantity ? item.quantity * item.unitMultiplier : 0,
                        unitOfMeasurement: item.unitOfMeasurement === 'uni' ? 'EA' : item.unitOfMeasurement,
                        unitMultiplier: item?.measurementUnit,
                        sellingPrice: item?.sellingPrice ? item.sellingPrice / 100 : '',
                        productNotes: getAttachmentByName(item?.attachments, 'Nota')?.Nota,
                        productType: getAttachmentByName(item?.attachments, 'ProductType')?.value,
                        orderFinalPrice: value ? value / 100 : 0,
                        startTimeWindow: ShippingEstimatedDateMax ? formatDateUS(ShippingEstimatedDateMax) : "",
                        paymentSystemName: hasAppId(customData, 'commercehub') ? 'CC' : 'EBT',
                        clienteName: fistName,
                        clienteLastName: lastName,
                        phone: phone,
                        orderNumber: orderId,
                        orderNote: openTextField,
                    }))
                    const produtos62 = listProducts.filter(item => item.productType === '62');
                    const produtos54 = listProducts.filter(item => item.productType === '54');

                    allProducts62.push(...produtos62)
                    allProducts54.push(...produtos54)

                } catch (error) {
                    console.log("algo deu errado aqui", error)
                }


            })

        )


        return { allProducts62, allProducts54 }
    }
    private async getOrderOperations(seller: string) {
        try {
            const { data } = await firstValueFrom(this.httpService.get(`https://${seller}.myvtex.com/api/oms/pvt/orders?f_status=ready-for-handling`, { headers: this.headers }));
            return data?.list ?? []
        } catch (error) {

        }
    }

    private async getOrderCompleted(orderId) {
        const { data } = await firstValueFrom(
            this.httpService.get(`${this.urlBase}/${orderId.replace("SLR-", "")}`, { headers: this.headers }),
        );

        return {
            value: data?.value,
            items: data?.items ?? [],
            phone: data.clientProfileData.phone,
            fistName: data.clientProfileData.firstName,
            lastName: data.clientProfileData.lastName,
            customData: data.customData,
            orderId: data?.orderId,
            openTextField: data?.openTextField,
            ShippingEstimatedDateMax: data?.ShippingEstimatedDateMax
        }
    }



}
