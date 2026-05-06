"use client";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { Icon } from "@/components/ui/Icons";

export default function SettingsPage({ params: { locale } }: { params: { locale: string } }) {
  const t = useTranslations("settings");
  const ar = locale === "ar";

  const sectionIcons: Record<string, { name: "building" | "users" | "settings" | "tax" | "link"; }> = {
    company: { name: "building" },
    users: { name: "users" },
    roles: { name: "settings" },
    branches: { name: "building" },
    taxSettings: { name: "tax" },
    integrations: { name: "link" },
  };

  const sections = [
    { key: "company", desc: ar ? "بيانات الشركة، الشعار، العنوان، الرقم الضريبي" : "Company info, logo, address, VAT number" },
    { key: "users", desc: ar ? "إدارة المستخدمين والصلاحيات" : "Manage users and permissions" },
    { key: "roles", desc: ar ? "تحديد أدوار وصلاحيات المستخدمين" : "Define user roles and permissions" },
    { key: "branches", desc: ar ? "إدارة فروع الشركة" : "Manage company branches" },
    { key: "taxSettings", desc: ar ? "إعدادات ضريبة القيمة المضافة ١٥٪" : "VAT 15% settings" },
    { key: "integrations", desc: ar ? "ربط الأنظمة الخارجية وزاتكا" : "External integrations and ZATCA" },
  ];

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">{t("title")}</h1>
          <p className="page-subtitle">{ar ? "إدارة إعدادات النظام والشركة" : "Manage system and company settings"}</p>
        </div>
      </div>
      <div className="grid-3">
        {sections.map(s => (
          <Link key={s.key} href={`/${locale}/settings/${s.key}`} style={{ textDecoration: "none" }}>
            <div className="card" style={{ padding: 20, cursor: "pointer", transition: "box-shadow 0.15s" }}
              onMouseEnter={e => (e.currentTarget.style.boxShadow = "0 4px 20px rgba(0,0,0,0.08)")}
              onMouseLeave={e => (e.currentTarget.style.boxShadow = "none")}>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: "var(--border)", marginBottom: 12, display: "flex", alignItems: "center", justifyContent: "center", color: "#64748B" }}>
                <Icon name={sectionIcons[s.key]?.name ?? "settings"} size={24} />
              </div>
              <div style={{ fontWeight: 600, marginBottom: 4 }}>{t(s.key as any)}</div>
              <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>{s.desc}</div>
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}
