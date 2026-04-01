import { NextRequest, NextResponse } from "next/server";
import { fetchAllProducts, updateProductDescription } from "@/lib/shopify";

export async function GET() {
  try {
    const products = await fetchAllProducts();
    return NextResponse.json({ products });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const { productId, bodyHtml } = await req.json();
    if (!productId || bodyHtml === undefined) {
      return NextResponse.json(
        { error: "productId and bodyHtml are required" },
        { status: 400 }
      );
    }
    const updated = await updateProductDescription(Number(productId), bodyHtml);
    return NextResponse.json({ product: updated });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
