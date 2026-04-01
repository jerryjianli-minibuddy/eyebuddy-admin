import { NextResponse } from "next/server";
import { fetchAllProducts } from "@/lib/shopify";
import { auditProducts } from "@/lib/audit";

export async function GET() {
  try {
    const products = await fetchAllProducts();
    const results = auditProducts(products);

    const passing = results.filter((r) => r.passes).length;
    const needsFix = results.filter((r) => !r.passes).length;
    const soldOut = results.filter((r) => r.isSoldOut).length;
    const badNames = results.filter((r) => r.isBadName).length;
    const typos = results.filter((r) => r.hasTypo).length;

    return NextResponse.json({
      summary: {
        total: results.length,
        passing,
        needsFix,
        soldOut,
        badNames,
        typos,
      },
      results,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
