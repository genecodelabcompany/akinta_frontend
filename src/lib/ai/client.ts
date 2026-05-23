import axios from "axios";

const openRouterClient = axios.create({
  baseURL: process.env.OPENROUTER_BASE_URL ?? "https://openrouter.ai/api/v1",
  headers: {
    Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
    "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL,
    "X-Title": "KINTA Commerce Platform",
    "Content-Type": "application/json",
  },
});

const DEFAULT_MODEL = process.env.AI_MODEL ?? "anthropic/claude-3-haiku";

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export async function chat(messages: ChatMessage[], model?: string) {
  const response = await openRouterClient.post("/chat/completions", {
    model: model ?? DEFAULT_MODEL,
    messages,
    max_tokens: 1024,
    temperature: 0.7,
  });
  return response.data.choices[0].message.content as string;
}

export async function generateProductDescription(product: {
  name: string;
  category?: string;
  price?: number;
  attributes?: Record<string, any>;
}): Promise<string> {
  const messages: ChatMessage[] = [
    {
      role: "system",
      content:
        "You are a professional e-commerce copywriter for KINTA, an African commerce platform. Write compelling, SEO-friendly product descriptions in 2-3 paragraphs. Be specific, highlight benefits, and use a warm, trustworthy tone.",
    },
    {
      role: "user",
      content: `Write a product description for: ${product.name}
Category: ${product.category ?? "General"}
Price: GHS ${product.price ?? "TBD"}
Attributes: ${JSON.stringify(product.attributes ?? {})}`,
    },
  ];
  return chat(messages);
}

export async function generateSearchKeywordsFromImage(description: string): Promise<string[]> {
  const messages: ChatMessage[] = [
    {
      role: "system",
      content:
        "You are a product sourcing expert. Extract 5-10 search keywords from the product description for finding similar products on wholesale marketplaces. Return ONLY a JSON array of strings.",
    },
    {
      role: "user",
      content: `Extract search keywords for sourcing this product: ${description}`,
    },
  ];
  const result = await chat(messages);
  try {
    return JSON.parse(result);
  } catch (_e) {
    return result.split(",").map((k) => k.trim());
  }
}

export async function answerProductQuestion(
  question: string,
  context: {
    product?: any;
    store?: any;
    orderStatus?: string;
  }
): Promise<string> {
  const messages: ChatMessage[] = [
    {
      role: "system",
      content: `You are KINTA's helpful shopping assistant. You help customers with product questions, order status, and store information. Be friendly, concise, and helpful. Use the context provided. If you don't know something, say so honestly.

Platform: KINTA - African Commerce Platform
Currency: GHS (Ghana Cedis)`,
    },
    {
      role: "user",
      content: `Context: ${JSON.stringify(context)}

Customer question: ${question}`,
    },
  ];
  return chat(messages);
}

export async function analyzeImageForSourcing(imageDescription: string): Promise<{
  category: string;
  keywords: string[];
  attributes: Record<string, string>;
  suggestedSearches: string[];
}> {
  const messages: ChatMessage[] = [
    {
      role: "system",
      content:
        "You are an expert product sourcing analyst. Analyze the product description and extract structured information for sourcing. Return valid JSON only.",
    },
    {
      role: "user",
      content: `Analyze this product for sourcing: ${imageDescription}

Return JSON with: { category, keywords: [], attributes: {}, suggestedSearches: [] }`,
    },
  ];
  const result = await chat(messages);
  try {
    return JSON.parse(result);
  } catch (_e) {
    return {
      category: "General",
      keywords: [imageDescription],
      attributes: {},
      suggestedSearches: [imageDescription],
    };
  }
}

export async function detectFraudRisk(orderData: any): Promise<{
  riskScore: number;
  flags: string[];
  recommendation: string;
}> {
  const messages: ChatMessage[] = [
    {
      role: "system",
      content:
        "You are a fraud detection system. Analyze order data and return a risk assessment as JSON: { riskScore: 0-100, flags: [], recommendation: 'ALLOW|REVIEW|BLOCK' }",
    },
    {
      role: "user",
      content: `Analyze this order for fraud risk: ${JSON.stringify(orderData)}`,
    },
  ];
  const result = await chat(messages);
  try {
    return JSON.parse(result);
  } catch (_e) {
    return { riskScore: 0, flags: [], recommendation: "ALLOW" };
  }
}
