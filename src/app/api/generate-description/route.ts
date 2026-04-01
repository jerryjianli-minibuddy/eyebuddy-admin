import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY!,
});

export async function POST(req: NextRequest) {
  try {
    const { product } = await req.json();
    if (!product) {
      return NextResponse.json({ error: "product is required" }, { status: 400 });
    }

    const { title, body_html, product_type, tags, variants } = product;

    // Extract any existing spec data from the current description to preserve it
    const existingHtml = body_html || "";

    const prompt = `You are writing product descriptions for EyeBuddy Kids, a children's eyeglasses brand. Your tone is warm, parent-relatable, playful but professional.

Product details:
- Title: ${title}
- Type: ${product_type || "Kids eyeglasses"}
- Tags: ${tags || "N/A"}
- Variants: ${variants?.map((v: { title: string; sku: string }) => `${v.title} (SKU: ${v.sku})`).join(", ") || "N/A"}
- Current description: ${existingHtml || "None"}

Write a product description in EXACTLY this HTML format:

<p>[1-2 sentences that a parent will relate to — mention how these glasses fit their child's active, creative, or playful life. Do NOT use generic phrases like "perfect for any occasion". Be specific and warm.]</p>
<p><strong>Buddy Family:</strong> [extract from existing data or infer from title/tags]<br>
<strong>Frame Dimensions:</strong> [extract from existing data, or write "See size chart"]<br>
<strong>Weight:</strong> [extract from existing data, or write "Lightweight"]<br>
<strong>Suggested PD Range:</strong> [extract from existing data, or write "Contact us for fitting"]<br>
<strong>Recommended Age:</strong> [infer from product type/tags, e.g. "Ages 3-5" or "Ages 6-12"]<br>
<strong>Material:</strong> [extract from existing data, or infer from tags]<br>
<strong>Shape:</strong> [extract from title or tags]<br>
<strong>SKU:</strong> [use first variant SKU, or the title if no SKU]</p>

Return ONLY the HTML. No markdown, no explanation, no extra text.`;

    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 1024,
      messages: [{ role: "user", content: prompt }],
    });

    const content = message.content[0];
    if (content.type !== "text") {
      return NextResponse.json({ error: "Unexpected response type" }, { status: 500 });
    }

    return NextResponse.json({ bodyHtml: content.text.trim() });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
