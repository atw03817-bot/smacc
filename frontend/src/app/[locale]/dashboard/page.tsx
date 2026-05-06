"use client";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import AppLayout from "@/components/layout/AppLayout";
import Link from "next/link";
import { Icon } from "@/components/ui/Icons";
import { getCompany } from "@/lib/settings";
import { getExpiryAlerts } from "@/lib/inventory";

const fmt = (n: any) => Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2 });

const StatCard = ({ label, value, change, up, color, icon }: {
  label: string; value: string; change: string; up: boolean; color: string; icon: any;
}) => (
  <div className="stat-card">
    <div className="stat-icon" style={{ background: color + "18", color }}>{icon}</div>
    <div className="stat-content">
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      <div className={`stat-change ${up ? "up" : "down"}`}>{up ? "+" : "-"} {change}</div>
    </div>
  </div>
);

const QuickAction = ({ label, href, color, icon }: { label: string; href: string; color: string; icon: any }) => (
  <Link href={href} style={{ textDecoration: "none" }}>
    <div style={{
      padding: "16px 12px", background: "var(--surface)", border: "1px solid var(--border)",
      borderRadius: 12, cursor: "pointer", transition: "all 0.15s", textAlign: "center",
      display: "flex", flexDirection: "column", alignItems: "center", gap: 8,
    }}
      onMouseEnter={e => { e.currentTarget.style.borderColor = color; e.currentTarget.style.background = color + "08"; }}
      onMouseLeave={e => { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.background = "var(--surface)"; }}
    >
      <div style={{ width: 36, height: 36, borderRadius: 10, background: color + "18", display: "flex", alignItems: "center", justifyContent: "center", color }}>{icon}</div>
      <span style={{ fontSize: 12, fontWeight: 600, color: "var(--text-secondary)" }}>{label}</span>
    </div>
  </Link>
);

export default function DashboardPage({ params: { locale } }: { params: { locale: string } }) {
  const t = useTranslations("dashboard");
  const tc = useTranslations("common");
  const base = `/${locale}`;
  const ar = locale === "ar";

  const [businessType, setBusinessType] = useState("general");
  const [expiryAlerts, setExpiryAlerts] = useState<any>(null);

  useEffect(() => {
    getCompany().then(({ data }) => {
      const bt = data?.business_type || "general";
      setBusinessType(bt);
      if (bt === "pharmacy") {
        getExpiryAlerts(30).then(({ data: alerts }) => setExpiryAlerts(alerts)).catch(() => {});
      }
    }).catch(() => {});
  }, []);

  const stats = [
    { label: t("totalRevenue"), value: "245,800 SAR", change: "12% vs last month", up: true, color: "#2563EB", icon: <Icon name="trending" size={20} /> },
    { label: t("totalExpenses"), value: "182,300 SAR", change: "5% vs last month", up: false, color: "#DC2626", icon: <Icon name="trendingDown" size={20} /> },
    { label: t("netProfit"), value: "63,500 SAR", change: "23% vs last month", up: true, color: "#059669", icon: <Icon name="profit" size={20} /> },
    { label: t("pendingInvoices"), value: "18", change: "3 new", up: false, color: "#D97706", icon: <Icon name="invoice" size={20} /> },
  ];

  const recentTx = [
    { id: "JE-0042", desc: ar ? "قيد مبيعات - فاتورة #1024" : "Sales Entry - Invoice #1024", date: "19/04/2026", amount: "12,500", type: "credit" },
    { id: "JE-0041", desc: ar ? "مصروفات إيجار المكتب" : "Office Rent Expense", date: "18/04/2026", amount: "8,000", type: "debit" },
    { id: "JE-0040", desc: ar ? "استلام دفعة من العميل" : "Customer Payment Received", date: "17/04/2026", amount: "35,000", type: "credit" },
    { id: "JE-0039", desc: ar ? "فاتورة مورد - مستلزمات" : "Vendor Bill - Supplies", date: "16/04/2026", amount: "4,200", type: "debit" },
    { id: "JE-0038", desc: ar ? "رواتب شهر أبريل" : "April Payroll", date: "15/04/2026", amount: "62,000", type: "debit" },
  ];

  return (
    <AppLayout locale={locale}>
      <div className="page-header">
        <div>
          <div className="breadcrumb">
            <span>{ar ? "الرئيسية" : "Home"}</span>
            <span className="breadcrumb-sep">/</span>
            <span>{t("welcome")}</span>
          </div>
          <h1 className="page-title">{t("welcome")}، {ar ? "مدير النظام" : "Admin"}</h1>
          <p className="page-subtitle">{ar ? "نظرة عامة على أداء الشركة" : "Company performance overview"}</p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn btn-secondary btn-sm">{ar ? "هذا الشهر" : "This Month"}</button>
          <button className="btn btn-primary btn-sm">{ar ? "تصدير" : "Export"}</button>
        </div>
      </div>

      {/* ── تنبيه انتهاء الصلاحية — للصيدلية فقط ── */}
      {businessType === "pharmacy" && expiryAlerts && (expiryAlerts.expired_count > 0 || expiryAlerts.near_expiry_count > 0) && (
        <div style={{ marginBottom: 20, display: "flex", flexDirection: "column", gap: 8 }}>
          {expiryAlerts.expired_count > 0 && (
            <div style={{
              background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: 10,
              padding: "12px 16px", display: "flex", alignItems: "center", justifyContent: "space-between",
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 36, height: 36, borderRadius: 8, background: "#DC2626", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13, color: "#DC2626" }}>
                    {ar ? `${expiryAlerts.expired_count} تشغيلة منتهية الصلاحية` : `${expiryAlerts.expired_count} expired batches`}
                  </div>
                  <div style={{ fontSize: 12, color: "#9CA3AF" }}>
                    {ar ? `قيمة: ${fmt(expiryAlerts.expired_value)} SAR` : `Value: ${fmt(expiryAlerts.expired_value)} SAR`}
                  </div>
                </div>
              </div>
              <Link href={`/${locale}/reports/inventory/expiry`} className="btn btn-sm" style={{ background: "#DC2626", color: "white", border: "none" }}>
                {ar ? "عرض التفاصيل" : "View Details"}
              </Link>
            </div>
          )}
          {expiryAlerts.near_expiry_count > 0 && (
            <div style={{
              background: "#FFFBEB", border: "1px solid #FDE68A", borderRadius: 10,
              padding: "12px 16px", display: "flex", alignItems: "center", justifyContent: "space-between",
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 36, height: 36, borderRadius: 8, background: "#D97706", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13, color: "#D97706" }}>
                    {ar ? `${expiryAlerts.near_expiry_count} تشغيلة تنتهي خلال 30 يوم` : `${expiryAlerts.near_expiry_count} batches expiring within 30 days`}
                  </div>
                  <div style={{ fontSize: 12, color: "#9CA3AF" }}>
                    {ar ? `قيمة: ${fmt(expiryAlerts.near_expiry_value)} SAR` : `Value: ${fmt(expiryAlerts.near_expiry_value)} SAR`}
                  </div>
                </div>
              </div>
              <Link href={`/${locale}/reports/inventory/expiry`} className="btn btn-sm" style={{ background: "#D97706", color: "white", border: "none" }}>
                {ar ? "عرض التفاصيل" : "View Details"}
              </Link>
            </div>
          )}
        </div>
      )}

      <div className="grid-4" style={{ marginBottom: 24 }}>
        {stats.map((s, i) => <StatCard key={i} {...s} />)}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 300px", gap: 20, marginBottom: 24 }}>
        <div className="card">
          <div className="card-header">
            <span className="card-title">{t("recentTransactions")}</span>
            <Link href={`${base}/accounting/journal`} style={{ fontSize: 12, color: "var(--primary)", textDecoration: "none", fontWeight: 600 }}>
              {ar ? "عرض الكل" : "View All"}
            </Link>
          </div>
          <div className="table-wrapper" style={{ border: "none", borderRadius: 0 }}>
            <table>
              <thead>
                <tr>
                  <th>{ar ? "رقم القيد" : "Entry #"}</th>
                  <th>{tc("description")}</th>
                  <th>{tc("date")}</th>
                  <th style={{ textAlign: "end" }}>{tc("amount")}</th>
                  <th>{tc("status")}</th>
                </tr>
              </thead>
              <tbody>
                {recentTx.map(tx => (
                  <tr key={tx.id}>
                    <td><span style={{ fontWeight: 600, color: "var(--primary)", fontSize: 12 }}>{tx.id}</span></td>
                    <td>{tx.desc}</td>
                    <td style={{ color: "var(--text-secondary)", fontSize: 12 }}>{tx.date}</td>
                    <td style={{ textAlign: "end", fontWeight: 600 }}>{tx.amount} {tc("currency")}</td>
                    <td>
                      <span className={`badge ${tx.type === "credit" ? "badge-success" : "badge-info"}`}>
                        {tx.type === "credit" ? (ar ? "دائن" : "Credit") : (ar ? "مدين" : "Debit")}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header"><span className="card-title">{t("quickActions")}</span></div>
          <div className="card-body">
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <QuickAction label={t("newInvoice")} href={`${base}/sales/invoices/new`} color="#2563EB" icon={<Icon name="invoice" size={18} />} />
              <QuickAction label={t("newJournalEntry")} href={`${base}/accounting/journal/new`} color="#7C3AED" icon={<Icon name="journal" size={18} />} />
              <QuickAction label={t("newExpense")} href={`${base}/accounting/payments/new`} color="#DC2626" icon={<Icon name="expense" size={18} />} />
              <QuickAction label={ar ? "أمر شراء" : "Purchase Order"} href={`${base}/purchases/orders/new`} color="#059669" icon={<Icon name="box" size={18} />} />
              <QuickAction label={ar ? "عميل جديد" : "New Customer"} href={`${base}/sales/customers/new`} color="#D97706" icon={<Icon name="users" size={18} />} />
              <QuickAction label={ar ? "تقرير" : "Report"} href={`${base}/reports`} color="#0891B2" icon={<Icon name="chart" size={18} />} />
            </div>
          </div>
        </div>
      </div>

      <div style={{
        background: "linear-gradient(135deg, #1E3A5F, #2563EB)", borderRadius: 12, padding: "20px 24px",
        display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap"
      }}>
        <div style={{ color: "white" }}>
          <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>
            {ar ? "ربط زاتكا — الفوترة الإلكترونية" : "ZATCA Integration — e-Invoicing"}
          </div>
          <div style={{ fontSize: 13, opacity: 0.8 }}>
            {ar ? "نظامك متوافق مع متطلبات هيئة الزكاة والضريبة والجمارك للمرحلة الثانية" : "Your system is compliant with ZATCA Phase 2 e-invoicing requirements"}
          </div>
        </div>
        <Link href={`${base}/settings/tax`} className="btn" style={{ background: "rgba(255,255,255,0.15)", color: "white", border: "1px solid rgba(255,255,255,0.3)", flexShrink: 0 }}>
          {ar ? "إعدادات زاتكا" : "ZATCA Settings"}
        </Link>
      </div>
    </AppLayout>
  );
}
