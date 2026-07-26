"use client";

import { CustomerReport } from "@/types/user";

interface CustomerTableProps {
  customers: CustomerReport[];
  onManageCustomer: (userId: string) => void;
}

export const CustomerTable = ({
  customers,
  onManageCustomer,
}: CustomerTableProps) => {
  if (customers.length === 0) {
    return (
      <div className="bg-white border border-gray-100 rounded-3xl p-12 text-center shadow-sm">
        <p className="text-gray-400 text-sm font-medium">
          לא נמצאו לקוחות העונים לנתוני החיפוש.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white border border-gray-100 rounded-3xl overflow-hidden shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-right border-collapse">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100 text-gray-400 text-[11px]">
              <th className="p-4 font-black uppercase tracking-wider">לקוח</th>
              <th className="p-4 font-black uppercase tracking-wider">פרטי קשר</th>
              <th className="p-4 font-black uppercase tracking-wider text-center">
                אתרים
              </th>
              <th className="p-4 font-black uppercase tracking-wider text-center">
                סטטוס ניטור
              </th>
              <th className="p-4 font-black uppercase tracking-wider text-left">
                פעולות
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50 text-xs">
            {customers.map((customer) => (
              <tr
                key={customer.userId}
                className="hover:bg-gray-50/30 transition-colors"
              >
                <td className="p-4">
                  <div className="font-bold text-gray-900 text-sm">
                    {customer.name}
                  </div>
                  <div className="text-[10px] text-gray-400 font-mono mt-0.5">
                    ID: {customer.userId.slice(0, 8)}... | הצטרף:{" "}
                    {customer.createdAt
                      ? new Date(customer.createdAt).toLocaleDateString("he-IL")
                      : "לא ידוע"}
                  </div>
                </td>

                <td className="p-4">
                  <div className="text-gray-600 font-mono">{customer.email}</div>
                  <div className="text-[11px] text-gray-400 font-mono mt-0.5">
                    {customer.phone}
                  </div>
                </td>

                <td className="p-4 text-center font-mono font-bold text-sm text-gray-700">
                  {customer.totalSites}
                </td>

                <td className="p-4">
                  <div className="flex items-center justify-center gap-2">
                    <span className="inline-flex items-center gap-1.5 bg-emerald-50 border border-emerald-100 px-2.5 py-1 rounded-lg text-emerald-700 text-[10px] font-black uppercase tracking-wide">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      {customer.upSites} תקינים
                    </span>

                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wide ${
                        customer.downSites > 0
                          ? "bg-rose-50 border border-rose-100 text-rose-700"
                          : "bg-gray-50 border border-gray-100 text-gray-400"
                      }`}
                    >
                      {customer.downSites > 0 && (
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping" />
                      )}
                      {customer.downSites} מושבתים
                    </span>
                  </div>
                </td>

                <td className="p-4 text-left">
                  <button
                    onClick={() => onManageCustomer(customer.userId)}
                    className="bg-gray-900 hover:bg-gray-800 text-white text-[11px] font-bold px-4 py-2 rounded-xl transition-all active:scale-95 shadow-sm cursor-pointer"
                  >
                    התחזות וכניסה לחשבון ←
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};