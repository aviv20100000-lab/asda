export type CaseStatus = 'פתוח' | 'הסדר' | 'בית משפט' | 'סגור';
export type ActionType = 'שיחה' | 'מכתב התראה' | 'וואטסאפ' | 'SMS' | 'אימייל';
export type LetterStatus = 'נשלח' | 'נמסר' | 'נפתח';
export type InstallmentStatus = 'ממתין' | 'שולם' | 'פיגור' | 'שולם חלקי';
export type TaskPriority = 'גבוהה' | 'בינונית' | 'נמוכה';
export type TaskStatus = 'ממתין' | 'בתהליך' | 'הושלם' | 'בוטל';
export type PaymentMethod = 'העברה בנקאית' | 'שיקים' | 'מזומן' | 'כרטיס אשראי';
export type OwnershipType = 'בעלות' | 'חכירה' | 'שכירות' | 'אחר';
export type SignatureStatus = 'חתם' | 'לא חתם' | 'בתהליך' | 'סירב';

export interface PropertyOwner {
  id: string;
  projectId?: string;
  serialNumber: string;
  agreementSigned: boolean;
  fullSignature: boolean;
  fullName: string;
  idNumber: string;
  sharedPropertyShare: string;
  signingDate?: string;
  propertyShareRatio: string;
  phone: string;
  email: string;
  ownershipType: OwnershipType;
  relativeShare: string;
  floor: string;
  area: string;
  deedNumber: string;
  attachments: string;
  contactPerson: string;
  mortgage: string;
  registryNotes: string;
  birthDate?: string;
  livingInApartment: boolean;
  disability: boolean;
  signatureNotes: string;
  signingAttorney: string;
  signatureStatus: SignatureStatus;
  lastContactDate?: string;
  nextFollowUpDate?: string;
  block?: string;
  plot?: string;
  street?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LegalCase {
  id: string;
  internalCaseNumber: string;
  executionOfficeCaseNumber?: string;
  status: CaseStatus;
  creditorName: string;
  debtorName: string;
  debtorId: string;
  debtorPhone?: string;
  debtorEmail?: string;
  debtorAddress?: string;
  originalDebtAmount: number;
  currentBalance: number;
  interestRate?: number;
  restrictions?: string;
  openedDate: string;
  lastActionDate?: string;
  assignedAttorney?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  debtAgingDays?: number;
  debtCategory?: 'שוטף' | '30-60 יום' | '60-90 יום' | 'מעל 90 יום';
}

export interface CaseInteraction {
  id: string;
  caseId?: string;
  ownerId?: string;
  timestamp: string;
  actionType: ActionType;
  content: string;
  performedBy?: string;
  outcome?: string;
}

export interface SentLetter {
  id: string;
  caseId: string;
  letterType: string;
  templateId: string;
  sentDate: string;
  status: LetterStatus;
  recipientName: string;
  recipientEmail?: string;
  trackingNumber?: string;
}

export interface Installment {
  installmentNumber: number;
  dueDate: string;
  amount: number;
  paidDate?: string;
  status: InstallmentStatus;
  notes?: string;
}

export interface FinancialSettlement {
  id: string;
  caseId: string;
  totalSettlementAmount: number;
  totalInstallments: number;
  paymentMethod: PaymentMethod;
  startDate: string;
  endDate?: string;
  installmentsTracker: Installment[];
  notes?: string;
  createdAt: string;
}

export interface CalendarTask {
  id: string;
  caseId?: string;
  propertyOwnerId?: string;
  title: string;
  description?: string;
  startDatetime: string;
  endDatetime: string;
  priority: TaskPriority;
  status: TaskStatus;
  taskType: 'פגישה' | 'שיחה' | 'תזכורת' | 'דיון' | 'אחר';
  createdAt: string;
}

export interface Project {
  id: string;
  name: string;
  block: string;
  plot: string;
  street: string;
  city: string;
  totalApartments: number;
  amidarApartments: number;
  privateApartments: number;
  owners: PropertyOwner[];
  createdAt: string;
  updatedAt: string;
}

export interface DashboardStats {
  totalCases: number;
  openCases: number;
  totalDebt: number;
  collectedThisMonth: number;
  totalOwners: number;
  signedOwners: number;
  pendingFollowUps: number;
  overdueInstallments: number;
}
