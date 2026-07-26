export interface Site {
  _id: string;
  id: string;
  url: string;
  status: string;
  isUp: boolean;
  last_checked: string;
  lastChecked: string;
}

export interface UserProfile {
  name: string;
  plan: string;
  email?: string;
}

export interface SystemMessage {
  id: string;
  type: "success" | "info" | "warning" | "error";
  text: string;
}

export interface AlertChannel {
  email: "sent" | "failed" | "none";
  telegram: "sent" | "failed" | "none";
}

export interface AlertEvent {
  id: string;
  timestamp: string;
  targetUrl: string;
  eventType: "incident_start" | "incident_resolved" | "system_report";
  channels: AlertChannel;
}

export interface HistoryLog {
  timestamp: string;
  status: string;
  response_time: number;
}

export interface SiteStats {
  url: string;
  uptime_percentage: number;
  average_response_time: number;
  history: HistoryLog[];
}