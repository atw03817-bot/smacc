import ComingSoon from "@/components/ui/ComingSoon";

const features = [
  { icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>, ar: "تسجيل الحضور اليومي", en: "Daily Attendance" },
  { icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>, ar: "ساعات العمل والإضافي", en: "Work Hours & Overtime" },
  { icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>, ar: "تتبع الموقع الجغرافي", en: "Location Tracking" },
  { icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>, ar: "تقارير الحضور", en: "Attendance Reports" },
];

export default function AttendancePage({ params: { locale } }: { params: { locale: string } }) {
  return (
    <ComingSoon
      locale={locale}
      titleAr="الحضور والانصراف"
      titleEn="Attendance"
      descAr="تتبع حضور الموظفين وساعات العمل والإضافي مع تقارير تفصيلية."
      descEn="Track employee attendance, work hours and overtime with detailed reports."
      iconColor="#7C3AED"
      iconBg="linear-gradient(135deg, #EDE9FE, #DDD6FE)"
      icon={<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>}
      features={features}
      backHref={`/${locale}/hr`}
    />
  );
}
