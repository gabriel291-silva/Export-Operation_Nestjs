import { HttpService } from '@nestjs/axios';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import getAttachmentByName from 'src/util/getAttachmentByName';
import { formatDateUS, hasAppId } from 'src/util/hasAppId';

@Injectable()
export class OrderService {
    private readonly logger = new Logger(OrderService.name);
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

    async getProductsFromVtex(seller?: string, VtexIdclientAutCookie?: string) {
        const sellerheader = {
            VtexIdclientAutCookie: VtexIdclientAutCookie,
        }
        const response = await this.getOrderOperations(seller, sellerheader)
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
                    console.log({
                        ShippingEstimatedDateMax
                    })
                    const listProducts = await Promise.all(
                        items?.map(async (item: any) => {
                            const especification = await this.getProductEspecification(item.id)
                            console.log({ especification })
                            return ({
                                refId: item?.refId ? item?.refId : "",
                                skuName: item?.name ? item?.name : "",
                                quantity: item?.quantity ? item.quantity * item.unitMultiplier : 0,
                                unitOfMeasurement: item?.measurementUnit === "un" ? (especification.length != 0 ? especification[0].Value[0] : 'un') : "EA",
                                unitMultiplier: item?.unitMultiplier ? item?.unitMultiplier : "",
                                sellingPrice: item?.sellingPrice ? item.sellingPrice / 100 : '',
                                productNotes: getAttachmentByName(item?.attachments, 'Nota')?.Nota,
                                productType: getAttachmentByName(item?.attachments, 'ProductType')?.value,
                                orderFinalPrice: value ? value / 100 : 0,
                                startTimeWindow: ShippingEstimatedDateMax ? formatDateUS(ShippingEstimatedDateMax) : "",
                                paymentSystemName: hasAppId(customData, 'commercehub') ? 'CC' : 'EBT',
                                clienteName: fistName ? fistName : "",
                                clienteLastName: lastName ? lastName : "",
                                phone: phone ? phone : "",
                                orderNumber: orderId ? orderId : "",
                                orderNote: openTextField ? openTextField : "",
                            })
                        })
                    )
                    const produtos62 = listProducts.filter(item => item.productType === '62');

                    const produtos54 = listProducts.filter(item => item.productType === '54');

                    allProducts62.push(...produtos62)
                    allProducts54.push(...produtos54)

                } catch (error) {
                    console.log("algo deu errado aqui", error)
                }


            })

        )
        console.log({ allProducts62: allProducts62.length })
        console.log({ allProducts54: allProducts54.length })

        return { allProducts62, allProducts54 }
    }

    private async getOrderOperations(seller?: string, sellerheader?: any): Promise<any[]> {
        const list: any[] = [];
        let page = 1;
        let totalPages = 1; // será atualizado após a primeira requisição

        try {
            while (page <= totalPages) {
                const { data } = await firstValueFrom(
                    this.httpService.get(
                        `https://${seller}.myvtex.com/api/oms/pvt/orders?f_status=ready-for-handling&f_shippingEstimate=7.days&page=${page}`,
                        { headers: sellerheader }
                    )
                );

                const items = data?.list ?? [];
                list.push(...items);

                // Atualiza totalPages com base na resposta
                totalPages = data?.paging?.pages || 1;

                page++;
            }

            return list;
        } catch (error) {
            this.logger.error(`Erro ao buscar operações do seller ${seller}`, error);
            throw error;
        }
    }

    private async getOrderCompleted(orderId) {
        const { data } = await firstValueFrom(
            this.httpService.get(`${this.urlBase}/api/oms/pvt/orders/${orderId.replace("SLR-", "")}?an=farewayqa`, { headers: this.headers }),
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
            ShippingEstimatedDateMax: data?.shippingData.logisticsInfo[0].deliveryWindow.startDateUtc
        }
    }

    private async getProductEspecification(productId) {
        const { data } = await firstValueFrom(
            this.httpService.get(`${this.urlBase}/api/catalog_system/pvt/products/${productId}/specification`, { headers: this.headers }),
        );

        const responseAmount = data?.filter((item) => item.Name === "Amount")
        const responseSizeDescription = data?.filter((item) => item.Name === "Size description")


        if (responseAmount) return responseAmount
        if (responseSizeDescription) return responseSizeDescription

        return null

    }



}
