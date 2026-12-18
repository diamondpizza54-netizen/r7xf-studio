export type NavSection =
  | 'home'
  | 'gear'
  | 'calendar'
  | 'scripts'
  | 'finance'
  | 'clients'
  | 'backup';

export interface SocialLinks {
  youtube: string;
  tiktok: string;
  instagram: string;
  facebook: string;
}

export interface StudioProfile {
  brandName: string;
  fullName: string;
  title: string;
  location: string;
  bio: string;
  profilePhoto: string;
  logoImage: string;
  currency: string;
  socialLinks: SocialLinks;
}

export type SkillCategory =
  | 'Cinematography'
  | 'Post-Production'
  | 'Direction'
  | 'Aerial & Motion'
  | 'Audio'
  | 'Strategy';

export interface SkillItem {
  id: string;
  name: string;
  category: SkillCategory;
  level: 'Core' | 'Advanced' | 'Specialist';
}

export type PortfolioCategory =
  | 'Commercial'
  | 'Music Video'
  | 'Automotive'
  | 'Editorial'
  | 'Aerial'
  | 'Reels';

export interface PortfolioItem {
  id: string;
  title: string;
  category: PortfolioCategory;
  client: string;
  year: string;
  format: string;
  description: string;
  thumbnail: string;
  featured?: boolean;
  links: SocialLinks;
}

export type GearCategory =
  | 'Camera'
  | 'Lens'
  | 'Gimbal'
  | 'Microphone'
  | 'Lighting'
  | 'Tripod & Support'
  | 'Batteries'
  | 'Memory Cards'
  | 'Accessories';

export interface GearItem {
  id: string;
  name: string;
  category: GearCategory;
  quantity: number;
  spec: string;
  condition: 'Ready' | 'Maintenance' | 'Reserve';
  inKit: boolean;
  packed: boolean;
  returned: boolean;
}

export interface GearCheckSession {
  activeProjectName: string;
  lastUpdated: string;
}

export type ProjectStatus = 'Pending' | 'Shooting Done' | 'Editing' | 'Delivered';

export interface ProjectEvent {
  id: string;
  title: string;
  client: string;
  shootDate: string; // YYYY-MM-DD
  shootTime: string; // HH:MM
  location: string;
  editingDeadline: string; // YYYY-MM-DD
  status: ProjectStatus;
  notes: string;
}

export interface ShotItem {
  id: string;
  scene: string;
  shotNumber: string;
  angle: string;
  lens: string;
  lighting: string;
  movement: string;
  description: string;
  completed: boolean;
}

export type ScriptFormat =
  | 'Commercial'
  | 'Short Film'
  | 'Music Video'
  | 'Documentary'
  | 'YouTube'
  | 'Social Reel';

export interface ScriptDocument {
  id: string;
  title: string;
  client: string;
  format: ScriptFormat;
  duration: string;
  updatedAt: string;
  content: string;
  shots: ShotItem[];
}

export type FinanceCategory = 'Income' | 'Expenses' | 'Savings' | 'Investments';

export interface FinanceEntry {
  id: string;
  date: string; // YYYY-MM-DD
  category: FinanceCategory;
  title: string;
  amount: number;
  account: string;
  notes: string;
}

export interface ClientPayment {
  id: string;
  clientName: string;
  projectTitle: string;
  totalFee: number;
  advancePaid: number;
  dueDate: string; // YYYY-MM-DD
  notes: string;
  history: {
    id: string;
    date: string;
    amount: number;
    note: string;
  }[];
}

export interface ClientHistoryEntry {
  id: string;
  title: string;
  date: string;
  role: string;
}

export interface ClientRecord {
  id: string;
  name: string;
  company: string;
  phone: string;
  email: string;
  location: string;
  notes: string;
  pastProjects: ClientHistoryEntry[];
}

export interface R7XFDataStore {
  version: number;
  lastSavedAt: string;
  profile: StudioProfile;
  skills: SkillItem[];
  portfolio: PortfolioItem[];
  gear: GearItem[];
  gearSession: GearCheckSession;
  projects: ProjectEvent[];
  scripts: ScriptDocument[];
  finances: FinanceEntry[];
  clientPayments: ClientPayment[];
  clients: ClientRecord[];
}
