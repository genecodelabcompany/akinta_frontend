import { NextRequest, NextResponse } from "next/server";
import { verifyWebhook, parseIncomingMessage } from "@/lib/whatsapp/client";
import { handleIncomingMessage } from "@/lib/whatsapp/bot";

// Webhook verification
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  if (mode === "subscribe" && verifyWebhook(token ?? "")) {
    return new NextResponse(challenge, { status: 200 });
  }
  return NextResponse.json({ error: "Forbidden" }, { status: 403 });
}

// Message handler
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const message = parseIncomingMessage(body);

    if (!message) return NextResponse.json({ received: true });

    // Process asynchronously so we return 200 quickly (WhatsApp requires < 5s)
    handleIncomingMessage({
      phone: message.phone,
      name: message.name,
      text: message.text,
      type: message.type,
      buttonId: message.buttonId,
      listId: message.listId,
      imageId: message.imageId,
    }).catch((err) => console.error("[WHATSAPP BOT ERROR]", err));

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("[WHATSAPP WEBHOOK ERROR]", error);
    return NextResponse.json({ error: "Webhook failed" }, { status: 500 });
  }
}
