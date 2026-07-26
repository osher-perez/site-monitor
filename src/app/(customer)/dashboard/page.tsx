"use client";

import { Suspense } from "react";
import { WelcomeBanner } from "@/components/customer/WelcomeBanner";
import { NotificationFeed } from "@/components/customer/NotificationFeed";
import { QuickActionGate } from "@/components/customer/QuickActionGate";
import { MonitoredSitesGrid } from "@/components/customer/MonitoredSitesGrid";
import { ImpersonationBanner } from "@/components/customer/ImpersonationBanner";
import { useDashboardData } from "@/hooks/useDashboardData";

function DashboardContent() {
  const {
    loading,
    errorMsg,
    profile,
    sites,
    messages,
    isAdminAction,
    viewAsId,
    MAX_SITES_LIMIT,
  } = useDashboardData();

  if (loading) {
    return (
      <div
        className="flex flex-col items-center justify-center py-20 bg-white rounded-3xl border border-gray-100 shadow-sm"
        dir="rtl"
      >
        <p className="text-gray-400 font-sans text-sm animate-pulse">
          טוען סביבת עבודה אישית...
        </p>
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div
        className="bg-red-50 p-6 rounded-2xl text-center border border-red-100 max-w-2xl mx-auto"
        dir="rtl"
      >
        <p className="text-red-600 text-sm font-medium">{errorMsg}</p>
      </div>
    );
  }

  const isLimitReached = sites.length >= MAX_SITES_LIMIT;

  return (
    <div className="max-w-6xl mx-auto space-y-8 text-right" dir="rtl">
      {isAdminAction && <ImpersonationBanner />}

      {profile && (
        <WelcomeBanner
          name={profile.name}
          plan={profile.plan}
          sitesCount={sites.length}
          maxLimit={MAX_SITES_LIMIT}
        />
      )}

      <NotificationFeed messages={messages} />

      <QuickActionGate
        isLimitReached={isLimitReached}
        isImpersonating={isAdminAction}
        viewAsId={viewAsId}
      />

      <MonitoredSitesGrid
        sites={sites}
        isImpersonating={isAdminAction}
        viewAsId={viewAsId}
      />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div
          className="flex flex-col items-center justify-center py-20 bg-white rounded-3xl border border-gray-100 shadow-sm"
          dir="rtl"
        >
          <p className="text-gray-400 font-sans text-sm animate-pulse">
            מכין ממשק בקרה...
          </p>
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}