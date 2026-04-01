"use client";

import { useState, useEffect, useMemo } from "react";
import { RefreshCw, AlertTriangle, CheckCircle, ShoppingBag, Tag, Wrench } from "lucide-react";
import ProductCard from "./ProductCard";
import EditModal from "./EditModal";
import type { ShopifyProduct } from "@/lib/shopify";
import type { ProductAuditResult } from "@/lib/audit";

type Filter = "all" | "needs_fix" | "passing" | "sold_out" | "bad_name";

interface AuditData {
  summary: {
    total: number;
    passing: number;
    needsFix: number;
    soldOut: number;
    badNames: number;
    typos: number;
  };
  results: ProductAuditResult[];
}

export default function Dashboard() {
  const [products, setProducts] = useState<ShopifyProduct[]>([]);
  const [auditData, setAuditData] = useState<AuditData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [editProduct, setEditProduct] = useState<ShopifyProduct | null>(null);
  const [bulkFixing, setBulkFixing] = useState(false);
  const [bulkResult, setBulkResult] = useState("");

  async function loadData() {
    setLoading(true);
    setError("");
    setBulkResult("");

    try {
      const [productsRes, auditRes] = await Promise.all([
        fetch("/api/products"),
        fetch("/api/audit"),
      ]);

      if (!productsRes.ok || !auditRes.ok) {
        throw new Error("Failed to load data from Shopify");
      }

      const productsData = await productsRes.json();
      const audit = await auditRes.json();

      setProducts(productsData.products);
      setAuditData(audit);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadData(); }, []);

  const auditMap = useMemo(() => {
    const map = new Map<number, ProductAuditResult>();
    auditData?.results.forEach((r) => map.set(r.productId, r));
    return map;
  }, [auditData]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const audit = auditMap.get(p.id);
      if (!audit) return filter === "all";
      switch (filter) {
        case "needs_fix": return !audit.passes;
        case "passing": return audit.passes;
        case "sold_out": return audit.isSoldOut;
        case "bad_name": return audit.isBadName;
        default: return true;
      }
    });
  }, [products, auditMap, filter]);

  function toggleSelect(id: number) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function selectAll() {
    if (selectedIds.size === filteredProducts.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredProducts.map((p) => p.id)));
    }
  }

  function handleSaved(productId: number, newHtml: string) {
    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, body_html: newHtml } : p))
    );
  }

  async function bulkFixTypo() {
    const targets = products.filter(
      (p) => selectedIds.has(p.id) && /recieve/i.test(p.body_html || "")
    );

    if (targets.length === 0) {
      setBulkResult("No selected products have the 'recieve' typo.");
      return;
    }

    setBulkFixing(true);
    setBulkResult("");

    let fixed = 0;
    let failed = 0;

    for (const product of targets) {
      const fixedHtml = (product.body_html || "").replace(/recieve/gi, "receive");
      const res = await fetch("/api/products", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: product.id, bodyHtml: fixedHtml }),
      });

      if (res.ok) {
        handleSaved(product.id, fixedHtml);
        fixed++;
      } else {
        failed++;
      }
    }

    setBulkFixing(false);
    setBulkResult(
      `Fixed typo in ${fixed} product${fixed !== 1 ? "s" : ""}${failed > 0 ? `, ${failed} failed` : ""}.`
    );

    // Refresh audit
    const auditRes = await fetch("/api/audit");
    if (auditRes.ok) {
      setAuditData(await auditRes.json());
    }
  }

  const summary = auditData?.summary;

  return (
    <div className="min-h-screen bg-cream">
      {/* Header */}
      <header className="bg-white border-b border-orange-100 px-6 py-4 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl">👓</span>
            <h1 className="font-baloo font-bold text-xl text-gray-800">
              EyeBuddy <span className="text-orange-500">Admin</span>
            </h1>
          </div>
          <button
            onClick={loadData}
            disabled={loading}
            className="flex items-center gap-2 text-sm text-gray-500 hover:text-orange-500 transition-colors disabled:opacity-50"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8">
        {/* Error */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 mb-6 text-sm">
            {error}
          </div>
        )}

        {/* Stats cards */}
        {summary && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
            <StatCard
              icon={<ShoppingBag size={20} className="text-orange-500" />}
              label="Total Products"
              value={summary.total}
              bg="bg-orange-50"
            />
            <StatCard
              icon={<CheckCircle size={20} className="text-green-500" />}
              label="Passing Audit"
              value={summary.passing}
              bg="bg-green-50"
            />
            <StatCard
              icon={<AlertTriangle size={20} className="text-red-500" />}
              label="Need Fixes"
              value={summary.needsFix}
              bg="bg-red-50"
            />
            <StatCard
              icon={<Tag size={20} className="text-yellow-500" />}
              label="Bad Names"
              value={summary.badNames}
              bg="bg-yellow-50"
            />
          </div>
        )}

        {/* Filters + Bulk actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          {/* Filters */}
          <div className="flex flex-wrap gap-2">
            {(
              [
                { key: "all", label: "All" },
                { key: "needs_fix", label: "Needs Fix" },
                { key: "passing", label: "Passing" },
                { key: "sold_out", label: "Sold Out" },
                { key: "bad_name", label: "Bad Name" },
              ] as { key: Filter; label: string }[]
            ).map(({ key, label }) => (
              <button
                key={key}
                onClick={() => { setFilter(key); setSelectedIds(new Set()); }}
                className={`px-3 py-1.5 rounded-xl text-sm font-medium transition-colors ${
                  filter === key
                    ? "bg-orange-500 text-white"
                    : "bg-white text-gray-600 hover:bg-orange-50 border border-gray-200"
                }`}
              >
                {label}
                {key === "needs_fix" && summary && summary.needsFix > 0 && (
                  <span className={`ml-1.5 text-xs px-1.5 py-0.5 rounded-full ${filter === key ? "bg-white/20" : "bg-red-100 text-red-600"}`}>
                    {summary.needsFix}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Bulk actions */}
          {selectedIds.size > 0 && (
            <div className="flex items-center gap-3">
              <span className="text-sm text-gray-500">{selectedIds.size} selected</span>
              <button
                onClick={bulkFixTypo}
                disabled={bulkFixing}
                className="flex items-center gap-1.5 bg-white border border-gray-200 hover:border-orange-400 text-gray-700 text-sm font-medium px-3 py-1.5 rounded-xl transition-colors disabled:opacity-50"
              >
                <Wrench size={14} />
                {bulkFixing ? "Fixing..." : "Fix 'recieve' typo"}
              </button>
            </div>
          )}
        </div>

        {bulkResult && (
          <div className="bg-green-50 border border-green-200 text-green-700 rounded-xl px-4 py-2.5 mb-4 text-sm">
            {bulkResult}
          </div>
        )}

        {/* Select all */}
        {filteredProducts.length > 0 && (
          <div className="flex items-center gap-2 mb-3">
            <button onClick={selectAll} className="text-xs text-orange-500 hover:underline">
              {selectedIds.size === filteredProducts.length ? "Deselect all" : "Select all"}
            </button>
            <span className="text-xs text-gray-400">
              ({filteredProducts.length} product{filteredProducts.length !== 1 ? "s" : ""})
            </span>
          </div>
        )}

        {/* Product grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-white rounded-2xl h-40 animate-pulse" />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <ShoppingBag size={40} className="mx-auto mb-3 opacity-30" />
            <p>No products match this filter.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredProducts.map((product) => {
              const audit = auditMap.get(product.id);
              if (!audit) return null;
              return (
                <ProductCard
                  key={product.id}
                  product={product}
                  audit={audit}
                  selected={selectedIds.has(product.id)}
                  onSelect={toggleSelect}
                  onEdit={setEditProduct}
                />
              );
            })}
          </div>
        )}
      </main>

      {/* Edit modal */}
      {editProduct && (
        <EditModal
          product={editProduct}
          onClose={() => setEditProduct(null)}
          onSaved={(id, html) => {
            handleSaved(id, html);
            setEditProduct(null);
          }}
        />
      )}
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  bg,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  bg: string;
}) {
  return (
    <div className={`${bg} rounded-2xl p-4`}>
      <div className="flex items-center gap-2 mb-1">{icon}</div>
      <div className="font-baloo font-bold text-2xl text-gray-800">{value}</div>
      <div className="text-xs text-gray-500 font-medium">{label}</div>
    </div>
  );
}
