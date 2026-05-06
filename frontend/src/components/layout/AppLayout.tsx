"use client";
import { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import Sidebar from "./Sidebar";
import Header from "./Header";
import AIWidget from "@/components/ai/AIWidget";

export default function AppLayout({ children, locale }: { children: React.ReactNode; locale: string }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { token, _hasHydrated } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => { setMobileOpen(false); }, [pathname]);

  useEffect(() => {
    if (_hasHydrated && !token) router.replace(`/${locale}/login`);
  }, [_hasHydrated, token, locale, router]);

  const isMobile = () => typeof window !== "undefined" && window.innerWidth <= 768;

  const handleToggle = () => {
    if (isMobile()) {
      setMobileOpen(v => !v);
    } else {
      setCollapsed(v => !v);
    }
  };

  if (!_hasHydrated) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--bg)" }}>
        <div style={{ textAlign: "center", color: "var(--text-muted)", fontSize: 13 }}>
          {locale === "ar" ? "جاري التحميل..." : "Loading..."}
        </div>
      </div>
    );
  }

  if (!token) return null;

  return (
    <div className="app-layout">
      {/* Mobile overlay */}
      <div
        className={`sidebar-overlay${mobileOpen ? " visible" : ""}`}
        onClick={() => setMobileOpen(false)}
      />

      <Sidebar
        locale={locale}
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onToggle={handleToggle}
      />

      <div className={`main-content${collapsed ? " collapsed" : ""}`}>
        <Header
          locale={locale}
          collapsed={collapsed}
          onMobileMenuClick={() => setMobileOpen(v => !v)}
        />
        <main className="page-content animate-fade">
          {children}
        </main>
        <AIWidget locale={locale} />
      </div>
    </div>
  );
}
