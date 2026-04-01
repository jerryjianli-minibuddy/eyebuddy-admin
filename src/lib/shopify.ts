export interface ShopifyVariant {
  id: number;
  title: string;
  price: string;
  inventory_quantity: number;
  sku: string;
}

export interface ShopifyImage {
  id: number;
  src: string;
  alt: string | null;
}

export interface ShopifyProduct {
  id: number;
  title: string;
  body_html: string;
  product_type: string;
  tags: string;
  status: string;
  images: ShopifyImage[];
  variants: ShopifyVariant[];
}

function shopifyHeaders() {
  return {
    "X-Shopify-Access-Token": process.env.SHOPIFY_ADMIN_TOKEN!,
    "Content-Type": "application/json",
  };
}

function shopifyBaseUrl() {
  const store = process.env.SHOPIFY_STORE_URL!;
  return `https://${store}/admin/api/2024-01`;
}

export async function fetchAllProducts(): Promise<ShopifyProduct[]> {
  const products: ShopifyProduct[] = [];
  let url: string | null =
    `${shopifyBaseUrl()}/products.json?limit=250&fields=id,title,body_html,product_type,tags,status,images,variants`;

  while (url) {
    const res = await fetch(url, { headers: shopifyHeaders() });
    if (!res.ok) {
      throw new Error(`Shopify API error: ${res.status} ${await res.text()}`);
    }
    const data = await res.json();
    products.push(...data.products);

    // Handle pagination via Link header
    const link = res.headers.get("Link");
    if (link && link.includes('rel="next"')) {
      const match = link.match(/<([^>]+)>;\s*rel="next"/);
      url = match ? match[1] : null;
    } else {
      url = null;
    }
  }

  return products;
}

export async function updateProductDescription(
  productId: number,
  bodyHtml: string
): Promise<ShopifyProduct> {
  const url = `${shopifyBaseUrl()}/products/${productId}.json`;
  const res = await fetch(url, {
    method: "PUT",
    headers: shopifyHeaders(),
    body: JSON.stringify({ product: { id: productId, body_html: bodyHtml } }),
  });
  if (!res.ok) {
    throw new Error(`Shopify update error: ${res.status} ${await res.text()}`);
  }
  const data = await res.json();
  return data.product;
}
