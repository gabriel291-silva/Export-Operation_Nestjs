export function hasAppId(customData: any, id: string): boolean {
    return customData?.customApps?.some((app: any) => app.id === id) ?? false;
}


export function formatDateUS(dateString: string): string {
    const [datePart, timeAndZone] = dateString.split('T');
    const [year, month, day] = datePart.split('-');

    return `${month}-${day}-${year} ${timeAndZone}`;
}