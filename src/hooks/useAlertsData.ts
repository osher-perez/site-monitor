"use client";

import { useState } from "react";
import { AlertEvent } from "@/types/site";

// נתוני מוק ראשוניים
const INITIAL_EVENTS: AlertEvent[] = [
  {
    id: "evt_101",
    timestamp: "22/06/2026, 11:42:01",
    targetUrl: "my-shop.co.il",
    eventType: "incident_start",
    channels: { email: "sent", telegram: "sent" },
  },
  {
    id: "evt_102",
    timestamp: "22/06/2026, 11:45:14",
    targetUrl: "my-shop.co.il",
    eventType: "incident_resolved",
    channels: { email: "sent", telegram: "none" },
  },
  {
    id: "evt_103",
    timestamp: "21/06/2026, 09:00:00",
    targetUrl: "portfolio-site.com",
    eventType: "system_report",
    channels: { email: "sent", telegram: "none" },
  },
  {
    id: "evt_104",
    timestamp: "20/06/2026, 18:14:22",
    targetUrl: "api.service-core.net",
    eventType: "incident_start",
    channels: { email: "sent", telegram: "failed" },
  },
];

export function useAlertsData() {
  const [events, setEvents] = useState<AlertEvent[]>(INITIAL_EVENTS);

  const handleMarkAllAsRead = () => {
    // לוגיקת עתיד: פנייה ל-API לעדכון סטטוס קריאה במסד הנתונים
    console.log("All events marked as read.");
  };

  return {
    events,
    handleMarkAllAsRead,
  };
}
