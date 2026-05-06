"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { getWarehouses, createWarehouse, getStockByWarehouse, transferStock, getItems } from "@/lib/inventory";
import { Icon } from "@/components/ui/Icons";

const fmt = (n: any) => Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2 });

const TRACKING_AR: Record<string, string> = {
  quantity: "كمية", serial: "سيريال", batch: "تشغيلة", variant: "متغيرات", weight: "وزن",
};

export default function WarehousesPage({ params: { locale } }: { params: { locale: string } }) {
  const ar = locale === "ar";
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [selectedWarehouse, setSelectedWarehouse] = useState<string>("");
  const [stock, setStock] = useState<any[]>([]);
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingStock, setLoadingStock] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [warehouseForm, setWarehouseForm] = useState({ name_ar: "", name_en: "", branch_name: "", is_default: false });
  const [transferForm, setTransferForm] = useState({ item_id: "", from_warehouse_id: "", to_warehouse_id: "", quantity: "", notes: "" });

  const load = async () => {
    try {
      const { data: wh } = await getWarehouses();
      setWarehouses(wh);
    } catch {} finally { setLoading(false); }
  };

  const loadStock = async (warehouseId?: string) => {
    setLoadingStock(true);
    try {
      const { data } = await getStockByWarehouse(warehouseId);
      setStock(data);
    } catch {} finally { setLoadingStock(false); }
  };

  useEffect(() => {
    load();
    loadStock();
    getItems({ tracking_type: "quantity" }).then(({ data }) => setItems(data)).catch(() => {});
  }, []);

  useEffect(() => { loadStock(selectedWarehouse || undefined); }, [selectedWarehouse]);

  const handleAddWarehouse = async () => {
    if (!warehouseForm.name_ar) return alert(ar ? "اسم المستودع مطلوب" : "Warehouse name required");
    setSaving(true);
    try {
      await createWarehouse(warehouseForm);
      setShowAddModal(false);
      setWarehouseForm({ name_ar: "", name_en: "", branch_name: "", is_default: false });
      load();
    } catch (e: any) { alert(e?.response?.data?.detail || "Error"); }
    finally { setSaving(false); }
  };

  const handleTransfer = async () => {
    if (!transferForm.item_id || !transferForm.from_warehouse_id || !transferForm.to_warehouse_id || !transferForm.quantity)
      return alert(ar ? "يرجى تعبئة جميع الحقول" : "Please fill all fields");
    if (transferForm.from_warehouse_id === transferForm.to_warehouse_id)
      return alert(ar ? "المستودعان يجب أن يكونا مختلفين" : "Warehouses must be different");
    setSaving(true);
    try {
      const { data } = await transferStock({
        item_id: transferForm.item_id,
        from_warehouse_id: transferForm.from_warehouse_id,
        to_warehouse_id: transferForm.to_warehouse_id,
        quantity: parseFloat(transferForm.quantity),
        notes: transferForm.notes || null,
      });
      alert(ar ? data.message : `Transfer successful`);
      setShowTransferModal(false);
      setTransferForm({ item_id: "", from_warehouse_id: "", to_warehouse_id: "", quantity: "", notes: "" });
      loadStock(selectedWarehouse || undefined);
    } catch (e: any) { alert(e?.response?.data?.detail || "Error"); }
    finally { setSaving(false); }
  };

  // إجماليات
  const totalValue = stock.reduce((s, r) => s + r.stock_value, 0);
  const lowStockCount = stock.filter(r => r.is_low_stock).length;
  const totalItems = new Set(stock.map(r => r.item_id)).size;

  return (
    <>
      <div className="page-header">
        <div>
          <div className="breadcrumb">
            <Link href={`/${locale}/inventory`}>{ar ? "المخزون" : "Inventory"}</Link>
            <span className="breadcrumb-sep">/</span>
            <span>{ar ? "المستودعات" : "Warehouses"}</span>
          </div>
          <h1 className="page-title">{ar ? "المستودعات" : "Warehouses"}</h1>
          <p className="page-subtitle">{ar ? "إدارة المخزون لكل مستودع مع إمكانية التحويل" : "Manage stock per warehouse with transfer capability"}</p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn btn-secondary btn-sm" onClick={() => setShowTransferModal(true)}>
            <Icon name="reverse" size={14} /> {ar ? "تحويل بين المستودعات" : "Transfer Stock"}
          </button>
          <button className="btn btn-primary btn-sm" onClick={() => setShowAddModal(true)}>
            <Icon name="plus" size={14} /> {ar ? "+ مستودع جديد" : "+ New Warehouse"}
          </button>
        </div>
      </div>

      {/* بطاقات المستودعات */}
      <div style={{ display: "flex", gap: 10, marginBottom: 20, flexWrap: "wrap" }}>
        <button
          onClick={() => setSelectedWarehouse("")}
          style={{
            padding: "10px 16px", borderRadius: 10, border: "2px solid",
            borderColor: selectedWarehouse === "" ? "var(--primary)" : "var(--border)",
            background: selectedWarehouse === "" ? "var(--primary)" : "white",
            color: selectedWarehouse === "" ? "white" : "var(--text-primary)",
            fontWeight: 600, fontSize: 13, cursor: "pointer",
          }}>
          {ar ? "كل المستودعات" : "All Warehouses"}
          <span style={{ marginInlineStart: 8, fontSize: 11, opacity: 0.8 }}>({warehouses.length})</span>
        </button>
        {warehouses.map(wh => (
          <button key={wh.id}
            onClick={() => setSelectedWarehouse(wh.id)}
            style={{
              padding: "10px 16px", borderRadius: 10, border: "2px solid",
              borderColor: selectedWarehouse === wh.id ? "var(--primary)" : "var(--border)",
              background: selectedWarehouse === wh.id ? "var(--primary)" : "white",
              color: selectedWarehouse === wh.id ? "white" : "var(--text-primary)",
              fontWeight: 600, fontSize: 13, cursor: "pointer",
            }}>
            {wh.name_ar}
            {wh.is_default && <span style={{ marginInlineStart: 6, fontSize: 10, opacity: 0.8 }}>{ar ? "(افتراضي)" : "(default)"}</span>}
          </button>
        ))}
      </div>

      {/* إحصائيات */}
      <div className="grid-3" style={{ marginBottom: 20 }}>
        {[
          { label: ar ? "إجمالي الأصناف" : "Total Items", value: totalItems, color: "#2563EB" },
          { label: ar ? "قيمة المخزون" : "Stock Value", value: `${fmt(totalValue)} SAR`, color: "#7C3AED" },
          { label: ar ? "أصناف منخفضة" : "Low Stock", value: lowStockCount, color: lowStockCount > 0 ? "#DC2626" : "#059669" },
        ].map(s => (
          <div key={s.label} className="card" style={{ padding: "14px 16px" }}>
            <div style={{ fontSize: 12, color: "var(--text-secondary)", marginBottom: 4 }}>{s.label}</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: s.color }}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* جدول المخزون */}
      <div className="card">
        <div className="card-header">
          <span className="card-title">
            {selectedWarehouse
              ? `${ar ? "مخزون" : "Stock in"} ${warehouses.find(w => w.id === selectedWarehouse)?.name_ar || ""}`
              : (ar ? "مخزون جميع المستودعات" : "All Warehouses Stock")}
          </span>
          <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>{stock.length} {ar ? "صنف" : "items"}</span>
        </div>
        <div className="table-wrapper" style={{ border: "none", borderRadius: 0 }}>
          {loadingStock ? (
            <div className="empty-state"><div style={{ color: "var(--text-muted)" }}>{ar ? "جاري التحميل..." : "Loading..."}</div></div>
          ) : stock.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-title">{ar ? "لا يوجد مخزون" : "No stock found"}</div>
              <p style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 6 }}>
                {ar ? "أضف كميات للأصناف عبر صفحة الأصناف" : "Add quantities via the Items page"}
              </p>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>{ar ? "الصنف" : "Item"}</th>
                  <th>{ar ? "التصنيف" : "Category"}</th>
                  <th>{ar ? "نوع التتبع" : "Tracking"}</th>
                  {!selectedWarehouse && <th>{ar ? "المستودع" : "Warehouse"}</th>}
                  <th style={{ textAlign: "end" }}>{ar ? "الكمية" : "Qty"}</th>
                  <th style={{ textAlign: "end" }}>{ar ? "المتاح" : "Available"}</th>
                  <th style={{ textAlign: "end" }}>{ar ? "قيمة المخزون" : "Stock Value"}</th>
                  <th>{ar ? "الحالة" : "Status"}</th>
                </tr>
              </thead>
              <tbody>
                {stock.map((row: any) => (
                  <tr key={row.stock_id} style={row.is_low_stock ? { background: "#FFF5F5" } : {}}>
                    <td>
                      <Link href={`/${locale}/inventory/items/${row.item_id}`} style={{ fontWeight: 600, color: "var(--primary)", textDecoration: "none" }}>
                        {row.item_name}
                      </Link>
                      {row.item_sku && <div style={{ fontSize: 11, color: "var(--text-muted)", fontFamily: "monospace" }}>{row.item_sku}</div>}
                    </td>
                    <td style={{ fontSize: 12, color: "var(--text-secondary)" }}>{row.category_name || "—"}</td>
                    <td><span className="badge badge-info" style={{ fontSize: 11 }}>{TRACKING_AR[row.item_tracking] || row.item_tracking}</span></td>
                    {!selectedWarehouse && <td style={{ fontSize: 13 }}>{row.warehouse_name}</td>}
                    <td style={{ textAlign: "end", fontWeight: 600 }}>{fmt(row.quantity)}</td>
                    <td style={{ textAlign: "end", fontWeight: 600, color: row.available_qty > 0 ? "#059669" : "#DC2626" }}>
                      {fmt(row.available_qty)}
                    </td>
                    <td style={{ textAlign: "end", color: "#7C3AED", fontWeight: 600 }}>{fmt(row.stock_value)} SAR</td>
                    <td>
                      {row.is_low_stock
                        ? <span className="badge badge-danger">{ar ? "منخفض" : "Low Stock"}</span>
                        : <span className="badge badge-success">{ar ? "متاح" : "Available"}</span>
                      }
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr style={{ background: "#F8FAFC", fontWeight: 700, borderTop: "2px solid var(--border)" }}>
                  <td colSpan={!selectedWarehouse ? 6 : 5} style={{ padding: "12px 16px" }}>{ar ? "الإجمالي" : "Total"}</td>
                  <td style={{ textAlign: "end", padding: "12px 16px", color: "#7C3AED" }}>{fmt(totalValue)} SAR</td>
                  <td />
                </tr>
              </tfoot>
            </table>
          )}
        </div>
      </div>

      {/* Modal إضافة مستودع */}
      {showAddModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
          <div style={{ background: "white", borderRadius: 16, width: "100%", maxWidth: 400 }} className="animate-slide">
            <div style={{ padding: "20px 24px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between" }}>
              <h2 style={{ fontSize: 16, fontWeight: 700 }}>{ar ? "مستودع جديد" : "New Warehouse"}</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowAddModal(false)}>✕</button>
            </div>
            <div style={{ padding: 24 }}>
              <div className="form-group">
                <label className="form-label">{ar ? "الاسم بالعربي" : "Arabic Name"} <span className="required">*</span></label>
                <input className="form-input" value={warehouseForm.name_ar} onChange={e => setWarehouseForm(f => ({ ...f, name_ar: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">{ar ? "الاسم بالإنجليزي" : "English Name"}</label>
                <input className="form-input" value={warehouseForm.name_en} onChange={e => setWarehouseForm(f => ({ ...f, name_en: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">{ar ? "الفرع" : "Branch"}</label>
                <input className="form-input" value={warehouseForm.branch_name} onChange={e => setWarehouseForm(f => ({ ...f, branch_name: e.target.value }))} />
              </div>
              <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, cursor: "pointer", marginBottom: 16 }}>
                <input type="checkbox" checked={warehouseForm.is_default} onChange={e => setWarehouseForm(f => ({ ...f, is_default: e.target.checked }))} />
                {ar ? "تعيين كمستودع افتراضي" : "Set as default"}
              </label>
              <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
                <button className="btn btn-secondary" onClick={() => setShowAddModal(false)}>{ar ? "إلغاء" : "Cancel"}</button>
                <button className="btn btn-primary" onClick={handleAddWarehouse} disabled={saving}>
                  {saving ? (ar ? "جاري الحفظ..." : "Saving...") : (ar ? "حفظ" : "Save")}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal تحويل المخزون */}
      {showTransferModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
          <div style={{ background: "white", borderRadius: 16, width: "100%", maxWidth: 480 }} className="animate-slide">
            <div style={{ padding: "20px 24px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between" }}>
              <div>
                <h2 style={{ fontSize: 16, fontWeight: 700 }}>{ar ? "تحويل بين المستودعات" : "Transfer Between Warehouses"}</h2>
                <p style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 2 }}>{ar ? "نقل كمية من مستودع لآخر" : "Move quantity from one warehouse to another"}</p>
              </div>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowTransferModal(false)}>✕</button>
            </div>
            <div style={{ padding: 24 }}>
              <div className="form-group">
                <label className="form-label">{ar ? "الصنف" : "Item"} <span className="required">*</span></label>
                <select className="form-input form-select" value={transferForm.item_id} onChange={e => setTransferForm(f => ({ ...f, item_id: e.target.value }))}>
                  <option value="">{ar ? "— اختر الصنف —" : "— Select Item —"}</option>
                  {items.map(i => <option key={i.id} value={i.id}>{i.name_ar} ({i.sku})</option>)}
                </select>
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">{ar ? "من مستودع" : "From Warehouse"} <span className="required">*</span></label>
                  <select className="form-input form-select" value={transferForm.from_warehouse_id} onChange={e => setTransferForm(f => ({ ...f, from_warehouse_id: e.target.value }))}>
                    <option value="">{ar ? "— اختر —" : "— Select —"}</option>
                    {warehouses.map(w => <option key={w.id} value={w.id}>{w.name_ar}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">{ar ? "إلى مستودع" : "To Warehouse"} <span className="required">*</span></label>
                  <select className="form-input form-select" value={transferForm.to_warehouse_id} onChange={e => setTransferForm(f => ({ ...f, to_warehouse_id: e.target.value }))}>
                    <option value="">{ar ? "— اختر —" : "— Select —"}</option>
                    {warehouses.filter(w => w.id !== transferForm.from_warehouse_id).map(w => <option key={w.id} value={w.id}>{w.name_ar}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">{ar ? "الكمية" : "Quantity"} <span className="required">*</span></label>
                <input type="number" className="form-input" value={transferForm.quantity}
                  onChange={e => setTransferForm(f => ({ ...f, quantity: e.target.value }))} min="0.001" step="0.001" />
              </div>
              <div className="form-group">
                <label className="form-label">{ar ? "ملاحظات" : "Notes"}</label>
                <input className="form-input" value={transferForm.notes} onChange={e => setTransferForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
              <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
                <button className="btn btn-secondary" onClick={() => setShowTransferModal(false)}>{ar ? "إلغاء" : "Cancel"}</button>
                <button className="btn btn-primary" onClick={handleTransfer} disabled={saving}>
                  {saving ? (ar ? "جاري التحويل..." : "Transferring...") : (ar ? "تحويل" : "Transfer")}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
