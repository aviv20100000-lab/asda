import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type {
  LegalCase, PropertyOwner, CaseInteraction, SentLetter,
  FinancialSettlement, CalendarTask, Project, Installment
} from '@/types';

let syncTimer: ReturnType<typeof setTimeout> | null = null;

function scheduleServerSync(state: { projects: Project[]; propertyOwners: PropertyOwner[] }) {
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    fetch('/api/state', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        projects: state.projects,
        propertyOwners: state.propertyOwners,
      }),
    }).catch((err) => console.warn('[sync] שגיאה בשמירה לשרת:', err));
  }, 800);
}

function ownerDuplicateKey(owner: PropertyOwner) {
  const idNumber = owner.idNumber?.replace(/\D/g, '');
  const projectId = owner.projectId ?? 'default';
  if (idNumber) return `project:${projectId}:id:${idNumber}`;

  const unit = [owner.block, owner.plot, owner.serialNumber]
    .map((value) => (value ?? '').trim())
    .join('|');
  const name = owner.fullName.trim().replace(/\s+/g, ' ');

  return `project:${projectId}:unit-name:${unit}:${name}`;
}

interface AppState {
  cases: LegalCase[];
  propertyOwners: PropertyOwner[];
  interactions: CaseInteraction[];
  sentLetters: SentLetter[];
  settlements: FinancialSettlement[];
  tasks: CalendarTask[];
  projects: Project[];
  activeProjectId: string | null;
  activePage: string;
  selectedCaseId: string | null;
  selectedOwnerId: string | null;
  addCase: (c: LegalCase) => void;
  updateCase: (id: string, updates: Partial<LegalCase>) => void;
  deleteCase: (id: string) => void;
  addOwners: (owners: PropertyOwner[]) => void;
  updateOwner: (id: string, updates: Partial<PropertyOwner>) => void;
  deleteOwner: (id: string) => void;
  addInteraction: (i: CaseInteraction) => void;
  addSentLetter: (l: SentLetter) => void;
  updateLetterStatus: (id: string, status: SentLetter['status']) => void;
  addSettlement: (s: FinancialSettlement) => void;
  updateInstallment: (settlementId: string, installmentNumber: number, updates: Partial<Installment>) => void;
  addTask: (t: CalendarTask) => void;
  updateTask: (id: string, updates: Partial<CalendarTask>) => void;
  deleteTask: (id: string) => void;
  addProject: (p: Project) => void;
  updateProject: (id: string, updates: Partial<Project>) => void;
  setActiveProject: (id: string | null) => void;
  setActivePage: (page: string) => void;
  setSelectedCase: (id: string | null) => void;
  setSelectedOwner: (id: string | null) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      cases: [],
      propertyOwners: [],
      interactions: [],
      sentLetters: [],
      settlements: [],
      tasks: [],
      projects: [],
      activeProjectId: null,
      activePage: 'dashboard',
      selectedCaseId: null,
      selectedOwnerId: null,

      addCase: (c) => set((s) => ({ cases: [...s.cases, c] })),
      updateCase: (id, updates) => set((s) => ({
        cases: s.cases.map((c) => c.id === id ? { ...c, ...updates, updatedAt: new Date().toISOString() } : c)
      })),
      deleteCase: (id) => set((s) => ({ cases: s.cases.filter((c) => c.id !== id) })),

      addOwners: (owners) => set((s) => {
        const existingKeys = new Set(s.propertyOwners.map(ownerDuplicateKey));
        const uniqueOwners = owners.filter((owner) => {
          const key = ownerDuplicateKey(owner);
          if (existingKeys.has(key)) return false;
          existingKeys.add(key);
          return true;
        });
        const next = { propertyOwners: [...s.propertyOwners, ...uniqueOwners] };
        scheduleServerSync({ projects: s.projects, propertyOwners: next.propertyOwners });
        return next;
      }),
      updateOwner: (id, updates) => set((s) => {
        const propertyOwners = s.propertyOwners.map((o) => o.id === id ? { ...o, ...updates, updatedAt: new Date().toISOString() } : o);
        scheduleServerSync({ projects: s.projects, propertyOwners });
        return { propertyOwners };
      }),
      deleteOwner: (id) => set((s) => {
        const propertyOwners = s.propertyOwners.filter((o) => o.id !== id);
        scheduleServerSync({ projects: s.projects, propertyOwners });
        return { propertyOwners };
      }),

      addInteraction: (i) => set((s) => ({ interactions: [...s.interactions, i] })),

      addSentLetter: (l) => set((s) => ({ sentLetters: [...s.sentLetters, l] })),
      updateLetterStatus: (id, status) => set((s) => ({
        sentLetters: s.sentLetters.map((l) => l.id === id ? { ...l, status } : l)
      })),

      addSettlement: (settlement) => set((s) => ({ settlements: [...s.settlements, settlement] })),
      updateInstallment: (settlementId, installmentNumber, updates) => set((s) => ({
        settlements: s.settlements.map((settlement) =>
          settlement.id === settlementId
            ? {
                ...settlement,
                installmentsTracker: settlement.installmentsTracker.map((inst) =>
                  inst.installmentNumber === installmentNumber ? { ...inst, ...updates } : inst
                )
              }
            : settlement
        )
      })),

      addTask: (t) => set((s) => ({ tasks: [...s.tasks, t] })),
      updateTask: (id, updates) => set((s) => ({
        tasks: s.tasks.map((t) => t.id === id ? { ...t, ...updates } : t)
      })),
      deleteTask: (id) => set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) })),

      addProject: (p) => set((s) => {
        const projects = [...s.projects, p];
        scheduleServerSync({ projects, propertyOwners: s.propertyOwners });
        return { projects, activeProjectId: p.id };
      }),
      updateProject: (id, updates) => set((s) => {
        const projects = s.projects.map((p) => p.id === id ? { ...p, ...updates, updatedAt: new Date().toISOString() } : p);
        scheduleServerSync({ projects, propertyOwners: s.propertyOwners });
        return { projects };
      }),
      setActiveProject: (id) => set({ activeProjectId: id }),

      setActivePage: (page) => set({ activePage: page }),
      setSelectedCase: (id) => set({ selectedCaseId: id }),
      setSelectedOwner: (id) => set({ selectedOwnerId: id }),
    }),
    {
      name: 'crm-legal-storage',
      storage: createJSONStorage(() => localStorage),
    }
  )
);
