export type ServiceCategory =
  | 'Website Design'
  | 'Website Development'
  | 'Graphic Design'
  | 'Logo & Branding'
  | 'AI Automation'
  | 'Data Analysis'
  | 'Video Editing';

export type InquiryStatus =
  | 'New'
  | 'Contacted'
  | 'In Progress'
  | 'Completed'
  | 'Archived';

export type MediaCategory =
  | 'Website Screenshots'
  | 'Graphic Designs'
  | 'Logos'
  | 'Videos'
  | 'Project Mockups'
  | 'Other';

export type PageRoute =
  | '/'
  | '/about'
  | '/services'
  | '/projects'
  | '/contact'
  | '/admin';

export interface ProjectItem {
  id: string;
  title: string;
  slug: string;
  category: ServiceCategory;
  shortDescription: string;
  thumbnailUrl: string;
  screenshots: string[];
  videoUrl: string;
  liveUrl: string;
  clientIndustry: string;
  isDemo: boolean;
  featured: boolean;
  published: boolean;
  overview: string;
  challenge: string;
  solution: string;
  outcome: string;
  tools: string[];
  displayOrder: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface ClientInquiry {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  businessName: string;
  serviceRequired: string;
  budget: string;
  timeline: string;
  description: string;
  attachmentName: string;
  attachmentUrl: string;
  source: 'contact_form' | 'project_assistant';
  status: InquiryStatus;
  notes: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface MediaItem {
  id: string;
  title: string;
  category: MediaCategory;
  url: string;
  mimeType: string;
  sizeBytes: number;
  createdAt?: string;
}

export interface TestimonialItem {
  id: string;
  clientName: string;
  role: string;
  company: string;
  quote: string;
  projectType: string;
  isPlaceholder: boolean;
  published: boolean;
  displayOrder: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface StatItem {
  label: string;
  value: string;
  context: string;
}

export interface ServiceDefinition {
  id: string;
  slug: string;
  title: ServiceCategory;
  shortDesc: string;
  fullDesc: string;
  problemsSolved: string;
  deliverables: string[];
  benefits: string[];
}

export interface WebsiteSettings {
  heroLabel: string;
  heroHeadline: string;
  heroSubheadline: string;
  availabilityText: string;
  introHeadline: string;
  introBody: string;
  aboutHeadline: string;
  aboutBio: string;
  aboutPhilosophy: string;
  aboutApproach: string;
  founderPortraitUrl: string;
  toolsAndTech: string[];
  stats: StatItem[];
  services: ServiceDefinition[];
  contactEmail: string;
  primaryPhone: string;
  altPhone: string;
  whatsappNumber: string;
  updatedAt?: string;
}

export interface AdminActivity {
  id: string;
  action: string;
  target: string;
  actorEmail: string;
  createdAt?: string;
}
