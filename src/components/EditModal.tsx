"use client";

import { useState } from "react";
import { X, Save, Sparkles, Eye, Code } from "lucide-react";
import type { ShopifyProduct } from "@/lib/shopify";

interface EditModalProps {
  product: ShopifyProduct;
  onClose: () => void;
  onSaved: (productId: number, newHtml: string) => void;
}

export default function EditModal({ product, onClose, onSaved }: EditModalProps) {
  const [html, setHtml] = useState(product.body_html || "");
  const [previewMode, setPreviewMode] = useState<"code" | "preview">("preview");
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState(false);

  async function handleSave() {
    setSaving(true);
    setSaveError("");
    setSaveSuccess(false);

    const res = await fetch("/api/products", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId: product.id, bodyHtml: html }),
    });

    setSaving(false);

    if (res.ok) {
      setSaveSuccess(true);
      onSaved(product.id, html);
      setTimeout(() => setSaveSuccess(false), 3000);
    } else {
      const data = await res.json();
      setSaveError(data.error || "Failed to save");
    }
  }

  async function handleGenerate() {
    setGenerating(true);
    setSaveError("");

    const res = await fetch("/api/generate-description", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ product }),
    });

    setGenerating(false);

    if (res.ok) {
      const data = await res.json();
      setHtml(data.bodyHtml);
    } else {
      const data = await res.json();
      setSaveError(data.error || "Failed to generate description");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            {product.images[0] && (
              <img
                src={product.images[0].src}
                alt={product.title}
                className="w-10 h-10 rounded-lg object-cover"
              />
            )}
            <div>
              <h2 className="font-baloo font-bold text-gray-800">{product.title}</h2>
              <p className="text-xs text-gray-400">ID: {product.id}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* Editor / Preview toggle */}
        <div className="flex gap-1 px-6 pt-4">
          <button
            onClick={() => setPreviewMode("preview")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              previewMode === "preview"
                ? "bg-orange-500 text-white"
                : "text-gray-500 hover:bg-gray-100"
            }`}
          >
            <Eye size={14} />
            Preview
          </button>
          <button
            onClick={() => setPreviewMode("code")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              previewMode === "code"
                ? "bg-orange-500 text-white"
                : "text-gray-500 hover:bg-gray-100"
            }`}
          >
            <Code size={14} />
            HTML
          </button>
        </div>

        {/* Content */}
        <div className="flex flex-1 gap-4 px-6 py-4 min-h-0">
          {/* Editor - always visible */}
          <div className={`flex flex-col ${previewMode === "code" ? "w-full" : "w-1/2"}`}>
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
              HTML Editor
            </label>
            <textarea
              value={html}
              onChange={(e) => setHtml(e.target.value)}
              className="flex-1 font-mono text-xs border border-gray-200 rounded-xl p-3 resize-none focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent min-h-[300px]"
              spellCheck={false}
            />
          </div>

          {/* Preview pane */}
          {previewMode === "preview" && (
            <div className="flex flex-col w-1/2">
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                Rendered Preview
              </label>
              <div
                className="flex-1 border border-gray-200 rounded-xl p-4 overflow-y-auto description-preview min-h-[300px] bg-gray-50"
                dangerouslySetInnerHTML={{ __html: html }}
              />
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100">
          <button
            onClick={handleGenerate}
            disabled={generating}
            className="flex items-center gap-2 bg-purple-50 hover:bg-purple-100 text-purple-700 font-semibold rounded-xl px-4 py-2.5 text-sm transition-colors disabled:opacity-50"
          >
            <Sparkles size={15} />
            {generating ? "Generating..." : "Generate AI Description"}
          </button>

          <div className="flex items-center gap-3">
            {saveError && <p className="text-red-500 text-sm">{saveError}</p>}
            {saveSuccess && <p className="text-green-600 text-sm font-medium">Saved!</p>}
            <button
              onClick={onClose}
              className="px-4 py-2.5 text-sm text-gray-600 hover:text-gray-800 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white font-semibold rounded-xl px-4 py-2.5 text-sm transition-colors"
            >
              <Save size={15} />
              {saving ? "Saving..." : "Save to Shopify"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
