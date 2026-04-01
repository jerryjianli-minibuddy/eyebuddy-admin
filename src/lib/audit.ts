import type { ShopifyProduct } from "./shopify";

export interface AuditIssue {
  code: string;
  message: string;
}

export interface ProductAuditResult {
  productId: number;
  title: string;
  passes: boolean;
  issues: AuditIssue[];
  isSoldOut: boolean;
  isBadName: boolean;
  hasTypo: boolean;
}

// Required spec fields that must appear in the second <p> block
const REQUIRED_FIELDS = [
  "Buddy Family",
  "Frame Dimensions",
  "Weight",
  "Suggested PD Range",
  "Recommended Age",
  "Material",
  "Shape",
  "SKU",
];

// Names that look like model numbers or generic color/name codes
const BAD_NAME_PATTERN =
  /^[A-Z]{1,3}\d{3,}$|^\d{4,}$|^(Gray|Glenn|Black|Blue|Red|Pink|White|Brown|Purple|Green|Yellow|Orange)$/i;

export function auditProduct(product: ShopifyProduct): ProductAuditResult {
  const issues: AuditIssue[] = [];
  const html = product.body_html || "";

  // --- Format checks ---

  // Must start with <p>...</p> (intro paragraph)
  const hasIntroParagraph = /<p>[^<]+.*?<\/p>/is.test(html);
  if (!hasIntroParagraph) {
    issues.push({
      code: "MISSING_INTRO",
      message: "Missing opening <p> intro paragraph",
    });
  }

  // Must have a specs <p> block with <strong> fields
  const hasSpecsBlock = /<p>.*?<strong>.*?<\/p>/is.test(html);
  if (!hasSpecsBlock) {
    issues.push({
      code: "MISSING_SPECS_BLOCK",
      message: "Missing specs <p> block with <strong> fields",
    });
  }

  // Check each required field
  for (const field of REQUIRED_FIELDS) {
    const escaped = field.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const fieldRegex = new RegExp(`<strong>${escaped}:</strong>`, "i");
    if (!fieldRegex.test(html)) {
      issues.push({
        code: `MISSING_FIELD_${field.replace(/\s+/g, "_").toUpperCase()}`,
        message: `Missing required field: ${field}`,
      });
    }
  }

  // Typo check
  const hasTypo = /recieve/i.test(html) || /recieve/i.test(product.title);
  if (hasTypo) {
    issues.push({
      code: "TYPO_RECIEVE",
      message: "Contains typo 'recieve' (should be 'receive')",
    });
  }

  // Sold-out check: any variant with inventory_quantity <= 0 and all variants exhausted
  const isSoldOut =
    product.variants.length > 0 &&
    product.variants.every((v) => v.inventory_quantity <= 0);
  if (isSoldOut) {
    issues.push({
      code: "SOLD_OUT",
      message: "All variants are sold out",
    });
  }

  // Bad name check (model-number style names)
  const isBadName = BAD_NAME_PATTERN.test(product.title.trim());
  if (isBadName) {
    issues.push({
      code: "BAD_NAME",
      message: `Product title looks like a model number or generic name: "${product.title}"`,
    });
  }

  const passes = issues.length === 0;

  return {
    productId: product.id,
    title: product.title,
    passes,
    issues,
    isSoldOut,
    isBadName,
    hasTypo,
  };
}

export function auditProducts(products: ShopifyProduct[]): ProductAuditResult[] {
  return products.map(auditProduct);
}
