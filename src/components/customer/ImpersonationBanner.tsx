import Link from "next/link";

export const ImpersonationBanner = () => {
  return (
    <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl flex justify-between items-center text-amber-900 text-xs font-bold shadow-sm animate-in slide-in-from-top-2">
      <div className="flex items-center gap-2">
        <span className="flex h-2 w-2 rounded-full bg-amber-500 animate-ping" />
        <span>
          👀 פנל ניהול: צפייה בדשבורד של לקוח מנוהל (מצב התחזות פעיל)
        </span>
      </div>
      <Link
        href="/admin-panel"
        className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-xl transition-all shadow-sm active:scale-95 transform hover:scale-[1.02]"
      >
        חזרה לפנל הניהול ←
      </Link>
    </div>
  );
};