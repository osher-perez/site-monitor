/**
 * פרמוט תאריך לפורמט ישראלי מקובל
 */
export function formatDate(dateString: string | null | undefined): string {
  if (!dateString) return "לא ידוע";
  try {
    return new Date(dateString).toLocaleDateString("he-IL", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  } catch {
    return "תאריך לא תקין";
  }
}

/**
 * פרמוט תאריך ושעה מלאים
 */
export function formatDateTime(dateString: string | null | undefined): string {
  if (!dateString) return "לא ידוע";
  try {
    return new Date(dateString).toLocaleString("he-IL", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "תאריך לא תקין";
  }
}

/**
 * הפיכת סטטוס באנגלית לתווית בעברית עם צבע Tailwind מתאים
 */
export function getStatusBadge(status: string) {
  const isUp = status === "ONLINE" || status === "UP";
  return {
    label: isUp ? "תקין (Online)" : "מוזנח / מושבת (Down)",
    colorClass: isUp
      ? "bg-emerald-50 text-emerald-700 border-emerald-100"
      : "bg-rose-50 text-rose-700 border-rose-100",
  };
}