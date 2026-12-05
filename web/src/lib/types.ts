export type UserRole =
  | 'candidate'
  | 'recruiter'
  | 'freelancer'
  | 'client'
  | 'partner'
  | 'supporter';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  title: string;
  companyName: string | null;
  location: string;
  bio: string;
  skills: string[];
  portfolioUrl: string | null;
  avatarInitials: string;
  createdAt: string;
}

export interface CompanyInfo {
  id: string;
  name: string;
  tagline: string;
  description: string;
  cultureHighlights: string[];
  techStack: string[];
  location: string;
  size: string;
  website: string;
  isPartner: boolean;
  partnerTier: string | null;
  coverImage: string;
}

export interface JobItem {
  id: string;
  companyId: string;
  recruiterId: string;
  title: string;
  department: string;
  employmentType: string;
  workMode: 'remote' | 'hybrid' | 'onsite';
  location: string;
  salaryMin: number;
  salaryMax: number;
  currency: string;
  description: string;
  requirements: string[];
  benefits: string[];
  isPartnerBacked: boolean;
  status: string;
  createdAt: string;
  saved?: boolean;
  applied?: boolean;
  applicantsCount?: number;
  company: CompanyInfo;
}

export interface FreelanceService {
  id: string;
  freelancerId: string;
  title: string;
  category: string;
  tagline: string;
  description: string;
  deliverables: string[];
  price: number;
  deliveryDays: number;
  rating: number;
  completedCount: number;
  coverImage: string;
  createdAt: string;
  freelancer: {
    id: string;
    name: string;
    title: string;
    location: string;
    skills: string[];
    avatarInitials: string;
  };
}

export interface ProposalItem {
  id: string;
  projectId: string;
  freelancerId: string;
  freelancerName: string;
  freelancerTitle: string;
  freelancerInitials: string;
  coverLetter: string;
  proposedPrice: number;
  deliveryDays: number;
  deliverables: string[];
  status: 'pending' | 'accepted' | 'declined';
  createdAt: string;
}

export interface FreelanceProject {
  id: string;
  clientId: string;
  clientName: string;
  clientCompany: string | null;
  clientInitials: string;
  title: string;
  category: string;
  description: string;
  budgetMin: number;
  budgetMax: number;
  timelineDays: number;
  skills: string[];
  status: 'open' | 'in_progress' | 'completed';
  createdAt: string;
  proposals: ProposalItem[];
}

export interface MilestoneItem {
  id: string;
  title: string;
  amount: number;
  status: 'pending' | 'in_progress' | 'submitted' | 'approved';
}

export interface ContractItem {
  id: string;
  title: string;
  sourceType: string;
  clientId: string;
  freelancerId: string;
  clientName: string;
  freelancerName: string;
  amount: number;
  status: 'active' | 'delivered' | 'completed';
  milestones: MilestoneItem[];
  createdAt: string;
}

export interface PartnerOrganization {
  id: string;
  userId: string;
  companyName: string;
  arabicLabel: string;
  tier: string;
  industry: string;
  headquarters: string;
  contributionSummary: string;
  coHostedInitiatives: string[];
  openRolesCount: number;
  status: string;
  contactName: string;
  createdAt: string;
}

export interface SupporterItem {
  id: string;
  userId: string | null;
  supporterName: string;
  organization: string | null;
  arabicLabel: string;
  tier: string;
  amount: number;
  message: string;
  featured: boolean;
  createdAt: string;
}
