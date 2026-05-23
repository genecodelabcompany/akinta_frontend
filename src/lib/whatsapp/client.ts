import axios from "axios";

const WA_BASE = "https://graph.facebook.com/v18.0";
const PHONE_ID = process.env.WHATSAPP_PHONE_NUMBER_ID;
const TOKEN = process.env.WHATSAPP_ACCESS_TOKEN;

const waClient = axios.create({
  baseURL: `${WA_BASE}/${PHONE_ID}`,
  headers: {
    Authorization: `Bearer ${TOKEN}`,
    "Content-Type": "application/json",
  },
});

export async function sendTextMessage(to: string, body: string) {
  if (!PHONE_ID || !TOKEN) {
    console.log("[WhatsApp] Not configured, skipping send to:", to);
    return null;
  }
  try {
    const response = await waClient.post("/messages", {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to,
      type: "text",
      text: { preview_url: false, body },
    });
    return response.data;
  } catch (error: any) {
    console.error("[WhatsApp] Send error:", error.response?.data ?? error.message);
    return null;
  }
}

export async function sendInteractiveButtons(
  to: string,
  body: string,
  buttons: Array<{ id: string; title: string }>
) {
  if (!PHONE_ID || !TOKEN) return null;
  try {
    const response = await waClient.post("/messages", {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to,
      type: "interactive",
      interactive: {
        type: "button",
        body: { text: body },
        action: {
          buttons: buttons.map((b) => ({
            type: "reply",
            reply: { id: b.id, title: b.title },
          })),
        },
      },
    });
    return response.data;
  } catch (error: any) {
    console.error("[WhatsApp] Button error:", error.response?.data ?? error.message);
    return null;
  }
}

export async function sendListMessage(
  to: string,
  body: string,
  sections: Array<{ title: string; rows: Array<{ id: string; title: string; description?: string }> }>
) {
  if (!PHONE_ID || !TOKEN) return null;
  try {
    const response = await waClient.post("/messages", {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to,
      type: "interactive",
      interactive: {
        type: "list",
        body: { text: body },
        action: {
          button: "Browse",
          sections,
        },
      },
    });
    return response.data;
  } catch (error: any) {
    console.error("[WhatsApp] List error:", error.response?.data ?? error.message);
    return null;
  }
}

export async function sendTemplate(to: string, templateName: string, components: any[]) {
  if (!PHONE_ID || !TOKEN) return null;
  try {
    const response = await waClient.post("/messages", {
      messaging_product: "whatsapp",
      to,
      type: "template",
      template: {
        name: templateName,
        language: { code: "en_US" },
        components,
      },
    });
    return response.data;
  } catch (error: any) {
    console.error("[WhatsApp] Template error:", error.response?.data ?? error.message);
    return null;
  }
}

export function verifyWebhook(token: string): boolean {
  return token === process.env.WHATSAPP_VERIFY_TOKEN;
}

export function parseIncomingMessage(body: any) {
  try {
    const entry = body?.entry?.[0];
    const change = entry?.changes?.[0];
    const value = change?.value;
    const messages = value?.messages;
    if (!messages || messages.length === 0) return null;

    const message = messages[0];
    const contact = value?.contacts?.[0];

    return {
      phone: message.from,
      name: contact?.profile?.name ?? "Customer",
      type: message.type,
      messageId: message.id,
      text: message.text?.body ?? "",
      imageId: message.image?.id ?? null,
      buttonId: message.interactive?.button_reply?.id ?? null,
      listId: message.interactive?.list_reply?.id ?? null,
      timestamp: message.timestamp,
    };
  } catch (_e) {
    return null;
  }
}
