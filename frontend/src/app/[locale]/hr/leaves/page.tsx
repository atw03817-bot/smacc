import ComingSoon from "@/components/ui/ComingSoon";

const features = [
  { icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>, ar: "طلبات الإجازة", en: "Leave Requests" },
  { icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>, ar: "الموافقة والرفض", en: "Approval Workflow" },
  { icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>, ar: "رصيد الإجازات", en: "Leave Balance" },
  { icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>, ar: "إجازة سنوية وعارضة ومرضية", en: "Annual, Casual & Sick Leave" },
];

export default function LeavesPage({ params: { locale } }: { params: { locale: string } }) {
  return (
    <ComingSoon
      locale={locale}
      titleAr="الإجازات"
      titleEn="Leaves"
      descAr="إدارة طلبات الإجازات وأرصدتها وسير الموافقة وفق نظام العمل السعودي."
      descEn="Manage leave requests, balances and approval workflows per Saudi labor law."
      iconColor="#7C3AED"
      iconBg="linear-gradient(135deg, #EDE9FE, #DDD6FE)"
      icon={<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>}
      features={features}
      backHref={`/${locale}/hr`}
    />
  );
}
