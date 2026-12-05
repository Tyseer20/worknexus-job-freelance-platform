export type UserRole =
  | 'candidate'
  | 'recruiter'
  | 'freelancer'
  | 'client'
  | 'partner'
  | 'supporter';

export type WorkMode = 'remote' | 'hybrid' | 'onsite';
export type ApplicationStatus = 'submitted' | 'reviewing' | 'interview' | 'offer' | 'rejected';

export interface MilestoneItem {
  id: string;
  title: string;
  amount: number;
  status: 'pending' | 'in_progress' | 'submitted' | 'approved';
}

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  title: string;
  company_name: string | null;
  location: string;
  bio: string;
  skills_json: string;
  portfolio_url: string | null;
  avatar_initials: string;
  created_at: string;
}
