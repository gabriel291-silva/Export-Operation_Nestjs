export default function getAttachmentByName(attachments: any[] = [], name: string): any | null {
    const attachment = attachments.find(a => a.name === name);
    if (!attachment || !attachment.content) return null;
    return attachment.content ? attachment.content : "";
}
