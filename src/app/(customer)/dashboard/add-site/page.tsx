"use client";

import { Suspense } from "react";
import { AddSiteForm } from "@/components/customer/AddSiteForm";
import { useAddSite } from "@/hooks/useAddSite";

function AddSiteContent() {
  const {
    url,
    setUrl,
    message,
    isLoading,
    isMaxedOut,
    isAdminAction,
    backLink,
    handleSubmit,
  } = useAddSite();

  return (
    <AddSiteForm
      url={url}
      setUrl={setUrl}
      message={message}
      isLoading={isLoading}
      isMaxedOut={isMaxedOut}
      isAdminAction={isAdminAction}
      backLink={backLink}
      handleSubmit={handleSubmit}
    />
  );
}

export default function AddSitePage() {
  return (
    <Suspense
      fallback={
        <div
          className="max-w-xl mx-auto text-center py-20 bg-white rounded-3xl border border-gray-100 shadow-sm"
          dir="rtl"
        >
          <p className="text-gray-400 font-mono text-sm animate-pulse">
            טוען ממשק הוספה...
          </p>
        </div>
      }
    >
      <AddSiteContent />
    </Suspense>
  );
}