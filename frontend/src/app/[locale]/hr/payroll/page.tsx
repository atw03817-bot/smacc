import ComingSoon from "@/components/ui/ComingSoon";

const features = [
  { icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>, ar: "حساب الرواتب الشهرية", en: "Monthly Payroll Calculation" },
  { icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>, ar: "قسائم الرواتب", en: "Pay Slips" },
  { icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>, ar: "تحويل الرواتب البنكي", en: "Bank Transfer" },
  { icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>, ar: "ربط تلقائي بالمحاسبة", en: "Auto Accounting Sync" },
];

export default function PayrollPage({ params: { locale } }: { params: { locale: string } }) {
  return (
    <ComingSoon
      locale={locale}
      titleAr="مسير الرواتب"
      titleEn="Payroll"
      descAr="حساب الرواتب الشهرية وإصدار قسائم الرواتب مع ربط تلقائي بالمحاسبة المالية."
      descEn="Calculate monthly payroll and issue pay slips with auto accounting sync."
      iconColor="#7C3AED"
      iconBg="linear-gradient(135deg, #EDE9FE, #DDD6FE)"
      icon={<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>}
      features={features}
      backHref={`/${locale}/hr`}
    />
  );
}
