import prisma from "@/lib/db/client";
import { sendTextMessage, sendInteractiveButtons, sendListMessage } from "./client";
import { answerProductQuestion } from "@/lib/ai/client";

type Session = {
  phone: string;
  state: string;
  data: Record<string, any>;
};

// In-memory session store — replace with Redis in production
const sessions = new Map<string, Session>();

function getSession(phone: string): Session {
  if (!sessions.has(phone)) {
    sessions.set(phone, { phone, state: "WELCOME", data: {} });
  }
  return sessions.get(phone)!;
}

function setSession(phone: string, updates: Partial<Session>) {
  const current = getSession(phone);
  sessions.set(phone, { ...current, ...updates });
}

export async function handleIncomingMessage(params: {
  phone: string;
  name: string;
  text: string;
  type: string;
  buttonId?: string | null;
  listId?: string | null;
  imageId?: string | null;
}) {
  const { phone, name, text, buttonId, listId } = params;
  const session = getSession(phone);
  const input = (buttonId ?? listId ?? text).toLowerCase().trim();

  // Save conversation to DB
  let conversation = await prisma.whatsAppConversation.findFirst({
    where: { phone, isActive: true },
  });
  if (!conversation) {
    conversation = await prisma.whatsAppConversation.create({ data: { phone } });
  }

  await prisma.chatMessage.create({
    data: {
      conversationId: conversation.id,
      direction: "INBOUND",
      type: params.type.toUpperCase(),
      content: text || buttonId || listId || "",
    },
  });

  // State machine
  if (input === "hi" || input === "hello" || input === "start" || session.state === "WELCOME") {
    return handleWelcome(phone, name);
  }

  if (input.includes("browse") || input === "1" || buttonId === "browse") {
    return handleBrowseCategories(phone);
  }

  if (input.includes("search") || input === "2" || buttonId === "search") {
    setSession(phone, { state: "AWAITING_SEARCH" });
    return sendTextMessage(phone, "What product are you looking for? Type your search term:");
  }

  if (input.includes("order") || input === "3" || buttonId === "orders") {
    setSession(phone, { state: "AWAITING_ORDER_NUMBER" });
    return sendTextMessage(phone, "Please enter your order number (e.g. ORD-12345):");
  }

  if (input.includes("help") || input === "4" || buttonId === "help") {
    return handleHelp(phone);
  }

  if (session.state === "AWAITING_SEARCH") {
    setSession(phone, { state: "SEARCH_RESULTS", data: { searchTerm: text } });
    return handleProductSearch(phone, text);
  }

  if (session.state === "AWAITING_ORDER_NUMBER") {
    setSession(phone, { state: "WELCOME" });
    return handleOrderLookup(phone, text);
  }

  // AI fallback
  const aiResponse = await answerProductQuestion(text, {});
  await prisma.chatMessage.create({
    data: {
      conversationId: conversation.id,
      direction: "OUTBOUND",
      type: "TEXT",
      content: aiResponse,
    },
  });
  return sendTextMessage(phone, aiResponse);
}

async function handleWelcome(phone: string, name: string) {
  setSession(phone, { state: "MAIN_MENU" });
  return sendInteractiveButtons(
    phone,
    `Welcome to *KINTA* 🛍️\n\nHi ${name}! Africa's commerce platform.\n\nHow can I help you today?`,
    [
      { id: "browse", title: "Browse Products" },
      { id: "orders", title: "My Orders" },
      { id: "help", title: "Get Help" },
    ]
  );
}

async function handleBrowseCategories(phone: string) {
  const categories = await prisma.category.findMany({
    where: { isActive: true, parentId: null },
    take: 8,
    orderBy: { sortOrder: "asc" },
  });

  if (categories.length === 0) {
    return sendTextMessage(phone, "No categories available yet. Visit kinta.africa to browse all products!");
  }

  return sendListMessage(phone, "Browse our product categories:", [
    {
      title: "Categories",
      rows: categories.map((c) => ({
        id: `cat_${c.id}`,
        title: c.name,
        description: c.description ?? undefined,
      })),
    },
  ]);
}

async function handleProductSearch(phone: string, searchTerm: string) {
  const products = await prisma.product.findMany({
    where: {
      isActive: true,
      OR: [
        { name: { contains: searchTerm, mode: "insensitive" } },
        { description: { contains: searchTerm, mode: "insensitive" } },
        { tags: { has: searchTerm.toLowerCase() } },
      ],
    },
    include: { store: true },
    take: 5,
  });

  if (products.length === 0) {
    return sendTextMessage(
      phone,
      `No products found for "${searchTerm}". Try a different search term or browse categories.`
    );
  }

  const productList = products
    .map((p, i) => `${i + 1}. *${p.name}* - GHS ${p.price}\n   Store: ${p.store.name}`)
    .join("\n\n");

  return sendTextMessage(
    phone,
    `Found ${products.length} products for "${searchTerm}":\n\n${productList}\n\nVisit kinta.africa to order!`
  );
}

async function handleOrderLookup(phone: string, orderNumber: string) {
  const order = await prisma.order.findFirst({
    where: {
      orderNumber: orderNumber.toUpperCase(),
      customer: { phone },
    },
    include: { items: true, shipment: true },
  });

  if (!order) {
    return sendTextMessage(phone, `Order "${orderNumber}" not found. Please check your order number and try again.`);
  }

  const statusMap: Record<string, string> = {
    PENDING: "⏳ Pending",
    CONFIRMED: "✅ Confirmed",
    PROCESSING: "📦 Processing",
    SHIPPED: "🚚 Shipped",
    DELIVERED: "✅ Delivered",
    CANCELLED: "❌ Cancelled",
  };

  return sendTextMessage(
    phone,
    `*Order #${order.orderNumber}*\n\nStatus: ${statusMap[order.status] ?? order.status}\nTotal: GHS ${order.total}\nItems: ${order.items.length}\n\nTrack at: ${process.env.NEXTAUTH_URL}/orders/${order.id}`
  );
}

async function handleHelp(phone: string) {
  return sendTextMessage(
    phone,
    `*KINTA Help Center* 🆘\n\n• Browse products: Type "browse"\n• Search: Type "search"\n• Track order: Type "order"\n• Visit our website: kinta.africa\n• Email: support@kinta.africa\n\nOur team is available Mon-Fri 8am-6pm`
  );
}
