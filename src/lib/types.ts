export type InvestorType =
  | 'individual'
  | 'joint'
  | 'corporate'
  | 'institutional'
  | 'non_resident';

export type KycStatus =
  | 'Not Started'
  | 'Draft'
  | 'Submitted'
  | 'Under Review'
  | 'Additional Information Required'
  | 'Approved'
  | 'Rejected'
  | 'Expired / Update Required';

export type ProductCategory =
  | 'Open IPO'
  | 'Upcoming IPO'
  | 'FPO'
  | 'Rights Share'
  | 'Pre-IPO'
  | 'Listed Equity'
  | 'Mutual Fund'
  | 'Debenture & Bond'
  | 'Government Security'
  | 'Fixed Income';

export type ProductStatus = 'Upcoming' | 'Open' | 'Closed' | 'Published' | 'Unpublished';

export type RiskCategory = 'Low' | 'Moderate' | 'Moderate-High' | 'High';

export type ApplicationStatus =
  | 'Draft'
  | 'Submitted'
  | 'Awaiting Payment'
  | 'Payment Pending'
  | 'Payment Confirmed'
  | 'Under Processing'
  | 'Allotted'
  | 'Partially Allotted'
  | 'Not Allotted'
  | 'Refunded'
  | 'Cancelled';

export type AdminRole =
  | 'Super Administrator'
  | 'System Administrator'
  | 'Compliance Officer'
  | 'KYC Officer'
  | 'Investment Manager'
  | 'Portfolio Manager'
  | 'Research Analyst'
  | 'Finance Officer'
  | 'Customer Support'
  | 'Content Manager'
  | 'Auditor';

export type PaymentChannel = 'ConnectIPS' | 'Fonepay' | 'eSewa' | 'Khalti' | 'Bank Transfer';

export interface InvestorProfile {
  uid: string;
  investorId: string;
  displayName: string;
  email: string;
  mobile: string;
  investorType: InvestorType;
  kycStatus: KycStatus;
  accountStatus: 'Active' | 'Pending' | 'Suspended';
  profileCompletion: number;
  lastLogin: string;
  relationshipManager: string;
  cashBalanceNpr: number;
  cashVerified: boolean;
  isDemo: boolean;
  nationality?: string;
  panNumber?: string;
  residentialAddress?: string;
  permanentAddress?: string;
}

export interface KycDocumentItem {
  id: string;
  label: string;
  fileName: string;
  fileSizeKb: number;
  uploadedAt: string;
  status: 'Uploaded (Pending Human Review)' | 'Verified' | 'Re-upload Requested';
}

export interface KycSubmission {
  id: string;
  userId: string;
  investorName: string;
  investorType: InvestorType;
  legalName: string;
  dobOrIncorporation: string;
  gender?: string;
  nationality: string;
  citizenshipOrRegNo: string;
  passportNo?: string;
  taxId: string;
  occupationOrSector: string;
  employerOrDirectors: string;
  residentialAddress: string;
  permanentAddress: string;
  sourceOfFunds: string;
  sourceOfWealth: string;
  investmentExperience: string;
  investmentObjectives: string;
  riskAppetite: 'Conservative' | 'Moderate' | 'Balanced' | 'Growth' | 'Aggressive';
  status: KycStatus;
  reviewComment?: string;
  nextReviewDate?: string;
  amlScreeningState: 'Pending External Provider' | 'Manual Cleared (DEMO)' | 'Escalated';
  pepFlag: boolean;
  documents: KycDocumentItem[];
  updatedAt: string;
  submittedAt?: string;
}

export interface InvestmentProduct {
  id: string;
  title: string;
  symbol: string;
  issuer: string;
  sector: string;
  category: ProductCategory;
  status: ProductStatus;
  offerPriceNpr: number;
  minInvestmentNpr: number;
  minUnits: number;
  issueSizeNpr: number;
  openingDate: string;
  closingDate: string;
  tenure: string;
  expectedMaturity?: string;
  indicativeYieldOrCoupon?: string;
  returnTypeNote: string;
  riskCategory: RiskCategory;
  eligibility: string;
  summary: string;
  thesis: string;
  riskFactors: string[];
  disclosures: string;
  applicationProcess: string;
  documentTitles: string[];
  requiresKycApproved: boolean;
  requiresNda?: boolean;
  isDemo: boolean;
}

export interface InvestmentApplication {
  id: string;
  userId: string;
  investorName: string;
  productId: string;
  productTitle: string;
  category: ProductCategory;
  quantity: number;
  amountNpr: number;
  status: ApplicationStatus;
  paymentChannel?: PaymentChannel;
  paymentReference?: string;
  ndaAccepted?: boolean;
  allottedUnits?: number;
  remarks?: string;
  createdAt: string;
  updatedAt: string;
}

export interface InvestorHolding {
  id: string;
  userId: string;
  symbol: string;
  name: string;
  assetClass: 'Equity' | 'Fixed Income' | 'Mutual Fund' | 'Government Security' | 'Pre-IPO';
  sector: string;
  quantity: number;
  avgCostNpr: number;
  currentPriceNpr: number;
  acquisitionDate: string;
  maturityDate?: string;
  realizedGainNpr: number;
  incomeReceivedNpr: number;
  riskCategory: RiskCategory;
}

export interface LedgerEntry {
  id: string;
  userId: string;
  referenceId: string;
  debitAccount: string;
  creditAccount: string;
  amountNpr: number;
  narration: string;
  channel: string;
  reconciled: boolean;
  createdAt: string;
}

export interface ResearchArticle {
  id: string;
  title: string;
  category:
    | 'NEPSE Market Commentary'
    | 'IPO Analysis'
    | 'Sector Analysis'
    | 'Economic Outlook'
    | 'Financial Planning'
    | 'Quarterly Report';
  summary: string;
  body: string;
  author: string;
  publishedDate: string;
  readTime: string;
  hasPdfReport: boolean;
}

export interface SupportTicket {
  id: string;
  userId: string;
  investorName: string;
  category: 'KYC & Onboarding' | 'Investment Application' | 'Payment & Reconciliation' | 'Portfolio & Statements' | 'General Advisory';
  subject: string;
  message: string;
  status: 'Open' | 'In Progress' | 'Resolved' | 'Closed';
  assignedRm: string;
  adminReply?: string;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  category: 'KYC' | 'Application' | 'Payment' | 'Maturity' | 'Announcement';
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
}

export interface PublicEnquiry {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  topic: string;
  appointmentRequested: boolean;
  preferredDate?: string;
  message: string;
  status: 'New' | 'Reviewed' | 'Scheduled' | 'Closed';
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorName: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string;
  detail: string;
  createdAt: string;
}

export interface RegulatoryLicenseGate {
  id: string;
  activity: string;
  regulator: 'SEBON' | 'NRB' | 'NEPSE' | 'CDSC' | 'OCR / IRD';
  mode: 'Information Only' | 'Expression of Interest' | 'Authorized Execution Enabled';
  requiresLicenseVerification: boolean;
  notes: string;
}

export interface CmsContent {
  announcementText: string;
  announcementActive: boolean;
  heroHeadline: string;
  heroSubheadline: string;
  stats: {
    investorsServed: string;
    aumPlaceholder: string;
    curatedProducts: string;
    complianceStandard: string;
    isPlaceholderNotice: string;
  };
  officeAddress: string;
  officialEmail: string;
  officialPhone: string;
}

export interface NepseMarketTicker {
  symbol: string;
  name: string;
  sector: string;
  ltpNpr: number;
  changePct: number;
  volume: number;
  dividendYieldPct: number;
  peRatio: number;
}
