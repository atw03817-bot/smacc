"use client";
/**
 * ItemPicker — مكوّن اختيار الصنف من المخزون
 * 3 أوضاع:
 *   free   — نص حر (خدمة / بدون مخزون)
 *   item   — صنف بكمية (quantity/batch/variant)
 *   serial — صنف بسيريال (يختار سيريال واحد)
 *
 * الـ dropdown يستخدم position:fixed لتجنب القطع داخل الجداول
 */
import { useEffect, useRef, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import { getItemsForPicker, getAvailableSerials } from "@/lib/inventory";

// جلب متغيرات الصنف (للملابس)
async function getItemVariants(productId: string) {
  const { default: api } = await import("@/lib/api");
  return api.get(`/inventory/items/${productId}/variants`);
}

export type LineMode = "free" | "item" | "serial" | "batch" | "variant";

export interface PickedItem {
  mode: LineMode;
  description_ar: string;
  unit_price: number;
  quantity: number;
  inventory_item_id?: string;
  serial_item_id?: string;
  item_name?: string;
  serial_number?: string;
  available_qty?: number;
  condition?: string;
  // للشراء: سيريال جديد
  new_serial_number?: string;
  new_serial_condition?: string;
  new_serial_sale_price?: number;
  // للصيدلية: تشغيلة جديدة
  batch_number?: string;
  batch_expiry_date?: string;
  // للملابس: متغير
  variant_id?: string;
  variant_label?: string;
}

interface Props {
  locale: string;
  value: PickedItem;
  onChange: (v: PickedItem) => void;
  purchaseMode?: boolean; // true = فاتورة شراء → يجلب cost_price
}

const conditionAr: Record<string, string> = {
  new: "جديد", used: "مستعمل", refurbished: "مجدد",
};

export default function ItemPicker({ locale, value, onChange, purchaseMode = false }: Props) {
  const ar = locale === "ar";
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<any[]>([]);
  const [showDrop, setShowDrop] = useState(false);
  const [serials, setSerials] = useState<any[]>([]);
  const [variants, setVariants] = useState<any[]>([]);
  const [loadingSerials, setLoadingSerials] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [dropPos, setDropPos] = useState({ top: 0, left: 0, width: 0 });

  // حساب موضع الـ dropdown — position:fixed يعمل بالنسبة للـ viewport (بدون scrollY)
  const calcDropPos = useCallback(() => {
    if (!inputRef.current) return;
    const rect = inputRef.current.getBoundingClientRect();
    setDropPos({
      top: rect.bottom + 2,          // fixed = viewport coords, لا نضيف scrollY
      left: rect.left,
      width: Math.max(rect.width, 280),
    });
  }, []);

  // بحث في المخزون
  useEffect(() => {
    if (query.length < 1) { setResults([]); setShowDrop(false); return; }
    const t = setTimeout(async () => {
      try {
        const { data } = await getItemsForPicker({ search: query });
        setResults(data);
        calcDropPos();
        setShowDrop(true);
      } catch { setResults([]); }
    }, 250);
    return () => clearTimeout(t);
  }, [query, calcDropPos]);

  // جلب السيريالات عند اختيار صنف serial
  useEffect(() => {
    if (value.mode === "serial" && value.inventory_item_id) {
      setLoadingSerials(true);
      getAvailableSerials(value.inventory_item_id)
        .then(({ data }) => setSerials(data))
        .catch(() => setSerials([]))
        .finally(() => setLoadingSerials(false));
    }
  }, [value.inventory_item_id, value.mode]);

  // إغلاق dropdown عند الضغط خارجه أو عند الـ scroll
  useEffect(() => {
    const fn = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        const portal = document.getElementById("item-picker-portal");
        if (portal && portal.contains(e.target as Node)) return;
        setShowDrop(false);
      }
    };
    const onScroll = () => {
      if (showDrop) calcDropPos();
    };
    document.addEventListener("mousedown", fn);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", calcDropPos);
    return () => {
      document.removeEventListener("mousedown", fn);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", calcDropPos);
    };
  }, [showDrop, calcDropPos]);

  // اختيار صنف من نتائج البحث
  const pickItem = (item: any) => {
    const isSerial  = item.tracking_type === "serial";
    const isBatch   = item.tracking_type === "batch";
    const isVariant = item.tracking_type === "variant";
    setQuery("");
    setShowDrop(false);
    setSerials([]);
    setVariants([]);
    // جلب المتغيرات للملابس
    if (isVariant) {
      getItemVariants(item.id).then(({ data }) => setVariants(data)).catch(() => setVariants([]));
    }
    onChange({
      mode: isSerial ? "serial" : isBatch ? "batch" : isVariant ? "variant" : "item",
      inventory_item_id: item.id,
      serial_item_id: undefined,
      variant_id: undefined,
      item_name: item.name_ar,
      description_ar: item.name_ar,
      unit_price: isSerial ? 0 : Number(purchaseMode ? item.cost_price : item.sale_price),
      quantity: 1,
      available_qty: (isSerial || isBatch || isVariant) ? undefined : Number(item.quantity_on_hand ?? 0),
    });
  };

  // اختيار سيريال
  const pickSerial = (s: any) => {
    const price = purchaseMode
      ? Number(s.cost_price)
      : (s.sale_price != null ? Number(s.sale_price) : 0);
    onChange({
      ...value,
      serial_item_id: s.id,
      serial_number: s.serial_number,
      condition: s.condition,
      unit_price: price,
      quantity: 1,
      description_ar: [
        value.item_name,
        s.serial_number,
        s.condition ? conditionAr[s.condition] || s.condition : null,
      ].filter(Boolean).join(" — "),
    });
  };

  // مسح الاختيار والعودة لنص حر
  const clear = () => {
    setQuery("");
    setSerials([]);
    onChange({ mode: "free", description_ar: "", unit_price: 0, quantity: 1 });
  };

  // ─── لم يُختر صنف بعد → حقل بحث ─────────────────────────────────
  if (!value.inventory_item_id) {
    const dropContent = (
      <div
        id="item-picker-portal"
        style={{
          position: "fixed",
          top: dropPos.top,
          left: dropPos.left,
          width: dropPos.width,
          zIndex: 99999,
          background: "white",
          border: "1px solid var(--border)",
          borderRadius: 8,
          boxShadow: "0 8px 24px rgba(0,0,0,0.15)",
          maxHeight: 320,
          overflowY: "auto",
        }}
      >
        {results.length === 0 && query.length > 0 ? (
          <div
            style={{ padding: "10px 14px", fontSize: 12, color: "var(--text-secondary)", cursor: "pointer" }}
            onMouseDown={() => {
              onChange({ ...value, mode: "free", description_ar: query });
              setShowDrop(false);
            }}
          >
            {ar ? `استخدام "${query}" كوصف حر` : `Use "${query}" as free text`}
          </div>
        ) : (
          results.map(item => (
            <div
              key={item.id}
              onMouseDown={() => pickItem(item)}
              style={{
                padding: "10px 14px", cursor: "pointer",
                borderBottom: "1px solid #F1F5F9",
                display: "flex", justifyContent: "space-between", alignItems: "center",
              }}
              onMouseEnter={e => (e.currentTarget.style.background = "#F8FAFC")}
              onMouseLeave={e => (e.currentTarget.style.background = "white")}
            >
              <div>
                <div style={{ fontWeight: 600, fontSize: 13, color: "var(--text-primary)" }}>
                  {item.name_ar}
                  {item.color ? <span style={{ fontSize: 11, color: "#6B7280", marginRight: 6 }}>({item.color})</span> : null}
                  {item.storage ? <span style={{ fontSize: 11, color: "#6B7280", marginRight: 4 }}>{item.storage}</span> : null}
                </div>
                <div style={{ fontSize: 11, color: "var(--text-secondary)", marginTop: 2, display: "flex", gap: 8 }}>
                  <span>{item.sku}</span>
                  {item.tracking_type === "serial" && (
                    <span style={{ color: "#7C3AED", fontWeight: 600 }}>سيريال</span>
                  )}
                  {item.tracking_type === "quantity" && (
                    <span style={{ color: item.quantity_on_hand > 0 ? "#059669" : "#DC2626" }}>
                      متاح: {item.quantity_on_hand ?? 0}
                    </span>
                  )}
                  {item.category?.name_ar && (
                    <span style={{ color: "#9CA3AF" }}>{item.category.name_ar}</span>
                  )}
                </div>
              </div>
              <div style={{ fontSize: 12, fontWeight: 700, color: "var(--primary)", whiteSpace: "nowrap", marginRight: 8 }}>
                {Number(purchaseMode ? item.cost_price : item.sale_price).toFixed(2)} SAR
              </div>
            </div>
          ))
        )}
      </div>
    );

    return (
      <div ref={wrapRef} style={{ position: "relative" }}>
        <input
          ref={inputRef}
          className="form-input"
          style={{ width: "100%", minWidth: 180 }}
          value={query}
          onChange={e => {
            setQuery(e.target.value);
            if (!e.target.value) onChange({ ...value, description_ar: "" });
          }}
          onFocus={() => {
            calcDropPos();
            if (query.length >= 1) setShowDrop(true);
          }}
          onKeyDown={() => calcDropPos()}
          placeholder={ar ? "ابحث عن صنف من المخزون..." : "Search inventory item..."}
          dir="rtl"
          autoComplete="off"
        />
        {showDrop && typeof document !== "undefined" && createPortal(dropContent, document.body)}
      </div>
    );
  }

  // ─── صنف مختار ───────────────────────────────────────────────────
  const isSerial = value.mode === "serial";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      {/* بطاقة الصنف المختار */}
      <div style={{
        display: "flex", alignItems: "center", gap: 8,
        background: isSerial ? "#F5F3FF" : "#F0FDF4",
        border: `1px solid ${isSerial ? "#C4B5FD" : "#86EFAC"}`,
        borderRadius: 8, padding: "8px 12px",
      }}>
        {/* أيقونة النوع */}
        <div style={{
          width: 28, height: 28, borderRadius: 6, flexShrink: 0,
          background: isSerial ? "#7C3AED" : "#059669",
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
            {isSerial
              ? <><rect x="5" y="2" width="14" height="20" rx="2"/><line x1="12" y1="18" x2="12" y2="18"/></>
              : <><path d="M20 7H4a2 2 0 00-2 2v6a2 2 0 002 2h16a2 2 0 002-2V9a2 2 0 00-2-2z"/><circle cx="12" cy="12" r="2"/></>
            }
          </svg>
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 700, fontSize: 13, color: isSerial ? "#5B21B6" : "#065F46", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {value.item_name}
          </div>
          <div style={{ fontSize: 11, color: isSerial ? "#7C3AED" : "#059669", marginTop: 1 }}>
            {isSerial
              ? (value.serial_number
                  ? `${value.serial_number}${value.condition ? ` — ${conditionAr[value.condition] || value.condition}` : ""}`
                  : (ar ? "اختر سيريال..." : "Select serial..."))
              : (value.available_qty !== undefined
                  ? `متاح: ${value.available_qty} وحدة`
                  : "")
            }
          </div>
        </div>

        <button
          type="button" onClick={clear}
          style={{
            background: "none", border: "none", cursor: "pointer",
            color: "#9CA3AF", fontSize: 18, lineHeight: 1, padding: "0 2px",
            flexShrink: 0,
          }}
          title={ar ? "تغيير الصنف" : "Change item"}
        >×</button>
      </div>

      {/* حقول التشغيلة — للصيدلية في وضع الشراء فقط */}
      {value.mode === "batch" && purchaseMode && (
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: "#059669", textTransform: "uppercase", letterSpacing: "0.05em" }}>
            {ar ? "بيانات التشغيلة" : "Batch Details"}
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            <div style={{ flex: 2 }}>
              <input
                className="form-input"
                style={{ fontSize: 12, width: "100%" }}
                value={value.batch_number || ""}
                onChange={e => onChange({ ...value, batch_number: e.target.value })}
                placeholder={ar ? "رقم التشغيلة (LOT) *" : "Batch/LOT Number *"}
                dir="ltr"
              />
            </div>
            <div style={{ flex: 2 }}>
              <input
                type="date"
                className="form-input"
                style={{ fontSize: 12, width: "100%" }}
                value={value.batch_expiry_date || ""}
                onChange={e => onChange({ ...value, batch_expiry_date: e.target.value })}
                title={ar ? "تاريخ الانتهاء *" : "Expiry Date *"}
              />
            </div>
          </div>
          {(!value.batch_number || !value.batch_expiry_date) && (
            <div style={{ fontSize: 11, color: "#DC2626" }}>
              {ar ? "رقم التشغيلة وتاريخ الانتهاء مطلوبان" : "Batch number and expiry date are required"}
            </div>
          )}
        </div>
      )}

      {/* في وضع البيع — التشغيلة تُخصم تلقائياً FEFO */}
      {value.mode === "batch" && !purchaseMode && (
        <div style={{ fontSize: 11, color: "#059669", padding: "4px 8px", background: "#F0FDF4", borderRadius: 6, border: "1px solid #BBF7D0" }}>
          {ar ? "سيُخصم تلقائياً من الأقرب للانتهاء (FEFO)" : "Auto-deducted from nearest expiry (FEFO)"}
        </div>
      )}
      {isSerial && (
        <div>
          {purchaseMode ? (
            /* ── وضع الشراء: إدخال سيريال جديد ── */
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <div style={{
                fontSize: 11, fontWeight: 700, color: "#7C3AED",
                padding: "4px 0", textTransform: "uppercase", letterSpacing: "0.05em"
              }}>
                {ar ? "بيانات السيريال الجديد" : "New Serial Details"}
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                <div style={{ flex: 2 }}>
                  <input
                    className="form-input"
                    style={{ fontSize: 12, width: "100%" }}
                    value={value.new_serial_number || ""}
                    onChange={e => onChange({ ...value, new_serial_number: e.target.value,
                      description_ar: value.item_name
                        ? `${value.item_name} — ${e.target.value}`
                        : e.target.value
                    })}
                    placeholder={ar ? "رقم السيريال *" : "Serial Number *"}
                    dir="ltr"
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <select
                    className="form-input form-select"
                    style={{ fontSize: 12 }}
                    value={value.new_serial_condition || "new"}
                    onChange={e => onChange({ ...value, new_serial_condition: e.target.value })}
                  >
                    <option value="new">{ar ? "جديد" : "New"}</option>
                    <option value="used">{ar ? "مستعمل" : "Used"}</option>
                    <option value="refurbished">{ar ? "مجدد" : "Refurbished"}</option>
                  </select>
                </div>
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                <div style={{ flex: 1 }}>
                  <input
                    type="number"
                    className="form-input"
                    style={{ fontSize: 12, width: "100%" }}
                    value={value.unit_price || ""}
                    onChange={e => onChange({ ...value, unit_price: parseFloat(e.target.value) || 0 })}
                    placeholder={ar ? "سعر الشراء (تكلفة)" : "Cost Price"}
                    min="0"
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <input
                    type="number"
                    className="form-input"
                    style={{ fontSize: 12, width: "100%" }}
                    value={value.new_serial_sale_price || ""}
                    onChange={e => onChange({ ...value, new_serial_sale_price: parseFloat(e.target.value) || 0 })}
                    placeholder={ar ? "سعر البيع المتوقع" : "Expected Sale Price"}
                    min="0"
                  />
                </div>
              </div>
              {!value.new_serial_number && (
                <div style={{ fontSize: 11, color: "#DC2626" }}>
                  {ar ? "أدخل رقم السيريال لإضافته للمخزون عند التأكيد" : "Enter serial number to add to inventory on confirm"}
                </div>
              )}
            </div>
          ) : (
            /* ── وضع البيع: اختر من المخزون ── */
            loadingSerials ? (
              <div style={{ fontSize: 12, color: "var(--text-secondary)", padding: "4px 2px" }}>
                {ar ? "جاري تحميل السيريالات..." : "Loading serials..."}
              </div>
            ) : serials.length === 0 ? (
              <div style={{
                fontSize: 12, color: "#DC2626", padding: "6px 10px",
                background: "#FEF2F2", borderRadius: 6, border: "1px solid #FECACA",
              }}>
                {ar ? "لا توجد سيريالات متاحة في المخزون" : "No serials available in stock"}
              </div>
            ) : (
              <select
                className="form-input form-select"
                style={{ fontSize: 12, width: "100%" }}
                value={value.serial_item_id || ""}
                onChange={e => {
                  const s = serials.find((x: any) => x.id === e.target.value);
                  if (s) pickSerial(s);
                }}
              >
                <option value="">{ar ? "— اختر السيريال —" : "— Select Serial —"}</option>
                {serials.map((s: any) => (
                  <option key={s.id} value={s.id}>
                    {s.serial_number}
                    {s.condition ? ` (${conditionAr[s.condition] || s.condition})` : ""}
                    {" — "}
                    {s.sale_price != null ? `${Number(s.sale_price).toFixed(2)} SAR` : "بدون سعر"}
                  </option>
                ))}
              </select>
            )
          )}
        </div>
      )}
    </div>
  );
}
