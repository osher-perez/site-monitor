export interface CustomerReport {
  userId: string;
  name: string;
  email: string;
  phone: string;
  totalSites: number;
  upSites: number;
  downSites: number;
  createdAt: string | null;
}