import ComingSoon from "@/components/ui/ComingSoon";

const features = [
  { icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>, ar: "حساب اشتراكات GOSI", en: "GOSI Contribution Calculation" },
  { icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>, ar: "تقارير GOSI الشهرية", en: "Monthly GOSI Reports" },
  { icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>, ar: "سعودي وغير سعودي", en: "Saudi & Non-Saudi Rates" },
  { icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>, ar: "ربط تلقائي بالمحاسبة", en: "Auto Accounting Sync" },
];

export default function GOSIPage({ params: { locale } }: { params: { locale: string } }) {
  return (
    <ComingSoon
      locale={locale}
      titleAr="التأمينات الاجتماعية (GOSI)"
      titleEn="GOSI"
      descAr="حساب اشتراكات التأمينات الاجتماعية للموظفين السعوديين وغير السعوديين وفق نسب هيئة التأمينات."
      descEn="Calculate GOSI contributions for Saudi and non-Saudi employees per official rates."
      iconColor="#7C3AED"
      iconBg="linear-gradient(135deg, #EDE9FE, #DDD6FE)"
      icon={<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>}
      features={features}
      backHref={`/${locale}/hr`}
    />
  );
}
