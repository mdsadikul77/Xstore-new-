export type CategoryType = 
  | 'Productivity'
  | 'Education'
  | 'Entertainment'
  | 'Tools'
  | 'AI Tools'
  | 'Photography'
  | 'Utilities'
  | 'Games'
  | 'Other';

export interface AppItem {
  id: string;
  name: string;
  tagline: string;
  shortDescription: string;
  fullDescription: string;
  icon: string;
  category: CategoryType;
  version: string;
  fileSize: string;
  minAndroid: string;
  compatibility: string;
  releaseDate: string;
  lastUpdated: string;
  developer: string;
  apkUrl: string;
  downloadType: 'direct_upload' | 'google_drive' | 'external_url';
  screenshots: string[];
  changelog: string[];
  permissions: string[];
  featured: boolean;
  status: 'Published' | 'Draft';
  downloadsCount: number;
  seoTitle: string;
  seoDescription: string;
  rating: number;
  reviewsCount: number;
}

export interface AppVersion {
  id: string;
  appId: string;
  version: string;
  changelog: string;
  apkUrl: string;
  fileSize: string;
  releasedAt: string;
}

export interface WebsiteItem {
  id: string;
  name: string;
  tagline: string;
  shortDescription: string;
  fullDescription: string;
  logo: string;
  previewImage: string;
  category: CategoryType;
  liveUrl: string;
  technologies: string[];
  screenshots: string[];
  features: string[];
  featured: boolean;
  status: 'Published' | 'Draft';
  visitsCount: number;
  publishedDate: string;
  updatedDate: string;
  seoTitle: string;
  seoDescription: string;
}

export interface Category {
  id: string;
  name: CategoryType;
  slug: string;
  description: string;
  icon: string;
  active: boolean;
  order: number;
}

export interface Advertisement {
  id: string;
  title: string;
  placement: 'homepage' | 'apps_page' | 'websites_page' | 'app_detail' | 'website_detail' | 'sidebar' | 'footer';
  enabled: boolean;
  bannerImage: string;
  destinationUrl: string;
  startDate: string;
  endDate: string;
  priority: number;
  ctaLabel?: string;
  clicksCount?: number;
}

export interface DownloadEvent {
  id: string;
  itemId: string;
  itemName: string;
  itemType: 'app' | 'website';
  timestamp: string;
  version: string;
  source: string;
}

export interface MediaItem {
  id: string;
  name: string;
  url: string;
  type: 'image' | 'apk' | 'document';
  size: string;
  uploadedAt: string;
}

export interface SiteSettings {
  storeName: string;
  tagline: string;
  logoUrl: string;
  faviconUrl: string;
  contactEmail: string;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  announcementText: string;
  announcementActive: boolean;
  socialLinks: {
    github: string;
    twitter: string;
    discord: string;
    telegram: string;
  };
  seoDefaults: {
    title: string;
    description: string;
  };
}

export interface CampaignStat {
  id: string;
  name: string;
  activityCount: number;
  growth: number;
  progress: number;
  color: string;
}

export interface TrafficSourceStat {
  source: string;
  visits: number;
  percentage: number;
  color: string;
}

export interface AdminActivityLog {
  id: string;
  action: string;
  targetName: string;
  timestamp: string;
  adminEmail: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  message: string;
  createdAt: string;
  read: boolean;
}
