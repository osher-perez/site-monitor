"use client";

import { useAdminData } from "@/hooks/useAdminData";
import { CustomerTable } from "@/components/admin/CustomerTable";

export default function AdminDashboardPage() {
  const {
    customers,
    filteredCustomers,
    searchQuery,
    setSearchQuery,
    loading,
    error,
    totalUpSites,
    totalDownSites,
    handleManageCustomer,
  } = useAdminData();

  if (loading) {
    return (
      <div
        className="flex items-center justify-center py-20 bg-white rounded-3xl border border-gray-100 shadow-sm"
        dir="rtl"
      >
        <p className="text-gray-400 font-mono text-sm animate-pulse">
          טוען נתוני מערכת מנהל...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center py-12" dir="rtl">
        <div className="bg-red-50 border border-red-100 p-6 rounded-2xl max-w-md text-center shadow-sm animate-in fade-in">
          <p className="text-red-600 font-black text-sm mb-1">⚠️ הגנת מערכת</p>
          <p className="text-gray-500 font-mono text-xs leading-relaxed">
            {error}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-right max-w-7xl mx-auto" dir="rtl">
      {/* כותרת וסטטיסטיקה עליונה */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
        <div>
          <h1 className="text-2xl font-black text-gray-950 tracking-tight">
            ניהול לקוחות ומערכת
          </h1>
          <p className="text-xs text-gray-400 font-medium mt-1">
            מבט על של כל המשתמשים הרשומים, סטטוס הניטור שלהם וכניסה לחשבונות לתמיכה טכנית.
          </p>
        </div>

        {/* מונים מהירים */}
        <div className="bg-gray-50 border border-gray-100 px-5 py-3 rounded-2xl flex items-center gap-6 self-start lg:self-auto shadow-inner">
          <div className="text-center">
            <span className="block text-xl font-black text-gray-950 font-mono">
              {customers.length}
            </span>
            <span className="text-[10px] font-black text-gray-400 uppercase tracking-wider">
              לקוחות
            </span>
          </div>
          <div className="w-px h-8 bg-gray-200" />
          <div className="text-center">
            <span className="block text-xl font-black text-emerald-600 font-mono">
              {totalUpSites}
            </span>
            <span className="text-[10px] font-black text-gray-400 uppercase tracking-wider">
              אתרים תקינים
            </span>
          </div>
          <div className="w-px h-8 bg-gray-200" />
          <div className="text-center">
            <span className="block text-xl font-black text-rose-600 font-mono">
              {totalDownSites}
            </span>
            <span className="text-[10px] font-black text-gray-400 uppercase tracking-wider">
              מושבתים
            </span>
          </div>
        </div>
      </div>

      {/* שורת חיפוש */}
      <div className="flex items-center justify-start">
        <input
          type="text"
          placeholder="חפש לקוח לפי שם או כתובת אימייל..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full sm:max-w-md px-4 py-3 rounded-xl border border-gray-200 bg-white text-gray-900 placeholder-gray-400 outline-none focus:border-gray-300 font-medium text-xs transition-all text-right shadow-inner"
        />
      </div>

      {/* טבלת הלקוחות */}
      <CustomerTable
        customers={filteredCustomers}
        onManageCustomer={handleManageCustomer}
      />
    </div>
  );
}