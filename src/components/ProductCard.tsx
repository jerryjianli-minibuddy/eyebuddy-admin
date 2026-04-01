"use client";

import { AlertTriangle, CheckCircle, Package, Tag } from "lucide-react";
import type { ShopifyProduct } from "@/lib/shopify";
import type { ProductAuditResult } from "@/lib/audit";

interface ProductCardProps {
  product: ShopifyProduct;
  audit: ProductAuditResult;
  selected: boolean;
  onSelect: (id: number) => void;
  onEdit: (product: ShopifyProduct) => void;
}

const ISSUE_LABELS: Record<string, string> = {
  MISSING_INTRO: "No intro paragraph",
  MISSING_SPECS_BLOCK: "No specs block",
  MISSING_FIELD_BUDDY_FAMILY: "Missing: Buddy Family",
  MISSING_FIELD_FRAME_DIMENSIONS: "Missing: Frame Dimensions",
  MISSING_FIELD_WEIGHT: "Missing: Weight",
  "MISSING_FIELD_SUGGESTED_PD_RANGE": "Missing: PD Range",
  MISSING_FIELD_RECOMMENDED_AGE: "Missing: Age",
  MISSING_FIELD_MATERIAL: "Missing: Material",
  MISSING_FIELD_SHAPE: "Missing: Shape",
  MISSING_FIELD_SKU: "Missing: SKU",
  TYPO_RECIEVE: "Typo: 'recieve'",
  SOLD_OUT: "Sold out",
  BAD_NAME: "Model-number name",
};

export default function ProductCard({
  product,
  audit,
  selected,
  onSelect,
  onEdit,
}: ProductCardProps) {
  const thumb = product.images[0]?.src;

  return (
    <div
      className={`bg-white rounded-2xl border transition-all ${
        selected ? "border-orange-500 ring-2 ring-orange-200" : "border-gray-100 hover:border-orange-200"
      } overflow-hidden`}
    >
      <div className="p-4 flex gap-3">
        {/* Checkbox */}
        <div className="pt-0.5">
          <input
            type="checkbox"
            checked={selected}
            onChange={() => onSelect(product.id)}
            className="w-4 h-4 rounded accent-orange-500"
          />
        </div>

        {/* Thumbnail */}
        <div className="w-14 h-14 rounded-xl bg-gray-100 overflow-hidden flex-shrink-0">
          {thumb ? (
            <img src={thumb} alt={product.title} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-gray-300">
              <Package size={20} />
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="font-baloo font-semibold text-gray-800 text-sm leading-tight truncate">
                {product.title}
              </h3>
              <div className="flex items-center gap-2 mt-0.5">
                <span
                  className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium ${
                    product.status === "active"
                      ? "bg-green-50 text-green-700"
                      : "bg-gray-100 text-gray-500"
                  }`}
                >
                  {product.status}
                </span>
                {audit.isSoldOut && (
                  <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium bg-red-50 text-red-600">
                    Sold out
                  </span>
                )}
                {audit.isBadName && (
                  <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium bg-yellow-50 text-yellow-700">
                    <Tag size={10} />
                    Bad name
                  </span>
                )}
              </div>
            </div>

            {/* Audit status badge */}
            <div className="flex-shrink-0">
              {audit.passes ? (
                <CheckCircle size={18} className="text-green-500" />
              ) : (
                <AlertTriangle size={18} className="text-orange-500" />
              )}
            </div>
          </div>

          {/* Description preview */}
          {product.body_html && (
            <div
              className="description-preview mt-2 text-xs text-gray-500 line-clamp-2"
              dangerouslySetInnerHTML={{ __html: product.body_html }}
            />
          )}

          {/* Issues */}
          {!audit.passes && audit.issues.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {audit.issues
                .filter((i) => i.code !== "SOLD_OUT" && i.code !== "BAD_NAME")
                .slice(0, 4)
                .map((issue) => (
                  <span
                    key={issue.code}
                    className="text-xs bg-red-50 text-red-600 px-2 py-0.5 rounded-full"
                  >
                    {ISSUE_LABELS[issue.code] || issue.message}
                  </span>
                ))}
              {audit.issues.filter((i) => i.code !== "SOLD_OUT" && i.code !== "BAD_NAME").length > 4 && (
                <span className="text-xs text-gray-400 px-1">
                  +{audit.issues.filter((i) => i.code !== "SOLD_OUT" && i.code !== "BAD_NAME").length - 4} more
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Edit button */}
      <div className="border-t border-gray-50 px-4 py-2">
        <button
          onClick={() => onEdit(product)}
          className="text-orange-500 hover:text-orange-600 text-xs font-semibold transition-colors"
        >
          Edit description →
        </button>
      </div>
    </div>
  );
}
