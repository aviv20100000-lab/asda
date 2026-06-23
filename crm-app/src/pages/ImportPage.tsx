import { useEffect, useMemo, useRef, useState } from 'react';
import ExcelJS from 'exceljs';
import { useAppStore } from '@/store';
import { generateId } from '@/lib/utils';
import type { Project, PropertyOwner } from '@/types';
import {
  Camera,
  CheckCircle2,
  Download,
  FileImage,
  FileSpreadsheet,
  LoaderCircle,
  Pencil,
  Plus,
  ScanLine,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';

type ScanForm = {
  block: string;
  plot: string;
  serialNumber: string;
  agreementSigned: boolean;
  fullSignature: boolean;
  street: string;
  floor: string;
  area: string;
  sharedPropertyShare: string;
  fullName: string;
  idNumber: string;
  phone: string;
  email: string;
  birthDate: string;
  mortgage: string;
  registryNotes: string;
  ownershipType: string;
  signingDate: string;
  propertyShareRatio: string;
  relativeShare: string;
  deedNumber: string;
  attachments: string;
  contactPerson: string;
  signingAttorney: string;
  signatureNotes: string;
  livingInApartment: boolean;
  disability: boolean;
};

type OcrOwner = {
  fullName?: string | null;
  idNumber?: string | null;
  phone?: string | null;
  email?: string | null;
  birthDate?: string | null;
  sharedPropertyShare?: string | null;
  ownershipType?: string | null;
  mortgage?: string | null;
  registryNotes?: string | null;
  signingDate?: string | null;
  signingAttorney?: string | null;
  signatureNotes?: string | null;
  livesInProperty?: boolean | null;
  hasDisability?: boolean | null;
  subParcel?: string | null;
  agreementSigned?: boolean | null;
  fullSignature?: boolean | null;
  propertyShareRatio?: string | null;
  relativeShare?: string | null;
  floor?: string | null;
  area?: string | null;
  deedNumber?: string | null;
  attachments?: string | null;
  contactPerson?: string | null;
};

type OcrResult = {
  block?: string | null;
  parcel?: string | null;
  subParcel?: string | null;
  street?: string | null;
  floor?: string | null;
  area?: string | null;
  owners?: OcrOwner[];
  fullName?: string | null;
  idNumber?: string | null;
  phone?: string | null;
  email?: string | null;
  birthDate?: string | null;
  sharedPropertyShare?: string | null;
  ownershipType?: string | null;
  mortgage?: string | null;
  registryNotes?: string | null;
  signingDate?: string | null;
  signingAttorney?: string | null;
  signatureNotes?: string | null;
  livesInProperty?: boolean | null;
  hasDisability?: boolean | null;
  agreementSigned?: boolean | null;
  fullSignature?: boolean | null;
  propertyShareRatio?: string | null;
  relativeShare?: string | null;
  deedNumber?: string | null;
  attachments?: string | null;
  contactPerson?: string | null;
};

const EMPTY_FORM: ScanForm = {
  block: '',
  plot: '',
  serialNumber: '',
  agreementSigned: true,
  fullSignature: true,
  street: '',
  floor: '',
  area: '',
  sharedPropertyShare: '',
  fullName: '',
  idNumber: '',
  phone: '',
  email: '',
  birthDate: '',
  mortgage: '',
  registryNotes: '',
  ownershipType: '',
  signingDate: '',
  propertyShareRatio: '',
  relativeShare: '',
  deedNumber: '',
  attachments: '',
  contactPerson: '',
  signingAttorney: '',
  signatureNotes: '',
  livingInApartment: false,
  disability: false,
};

const SCANNED_NOTE = "נספח ב' נקלט מסריקה";

function ownerToRow(owner: PropertyOwner, signaturePct?: number) {
  return {
    'מס"ד / תת חלקה': owner.serialNumber,
    'הסכם חתום': owner.agreementSigned ? 'כן' : 'לא',
    'חתימה מלאה': owner.fullSignature ? 'כן' : 'לא',
    '% חתימה לדירה': signaturePct !== undefined ? `${signaturePct}%` : '',
    'שם מלא': owner.fullName,
    'ת.ז': owner.idNumber,
    'החלק ברכוש המשותף': owner.sharedPropertyShare,
    'תאריך חתימה על הסכם': owner.signingDate ?? '',
    'חלקו ברכוש המשותף': owner.propertyShareRatio,
    'מספר טלפון': owner.phone,
    Email: owner.email,
    'סוג בעלות': owner.ownershipType,
    'החלק היחסי': owner.relativeShare,
    קומה: owner.floor,
    שטח: owner.area,
    'מספר שטר': owner.deedNumber,
    הצמדות: owner.attachments,
    'איש קשר': owner.contactPerson,
    משכנתה: owner.mortgage,
    'הערות בנסח': owner.registryNotes,
    'תאריך לידה': owner.birthDate ?? '',
    'מתגוררים בדירה': owner.livingInApartment ? 'כן' : 'לא',
    נכות: owner.disability ? 'כן' : 'לא',
    'הערות לחתימה': owner.signatureNotes,
    'עו"ד מחתים': owner.signingAttorney,
  };
}

function buildUnitSignatureMap(owners: PropertyOwner[]) {
  const units = new Map<string, PropertyOwner[]>();
  owners.forEach((owner) => {
    const key = [owner.block ?? '', owner.plot ?? '', owner.serialNumber].join('|');
    units.set(key, [...(units.get(key) ?? []), owner]);
  });
  const pctMap = new Map<string, number>();
  units.forEach((unitOwners, key) => {
    const signed = unitOwners.filter((o) => o.agreementSigned).length;
    pctMap.set(key, unitOwners.length ? Math.round((signed / unitOwners.length) * 100) : 0);
  });
  return pctMap;
}

function normalizeDate(value: string) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toISOString().slice(0, 10);
}

function toStringValue(value: unknown) {
  return typeof value === 'string' ? value : '';
}

function duplicateKeyFromForm(form: ScanForm, projectId: string) {
  const idNumber = form.idNumber.replace(/\D/g, '');
  if (idNumber) return `project:${projectId}:id:${idNumber}`;

  const unit = [form.block, form.plot, form.serialNumber]
    .map((value) => value.trim())
    .join('|');
  const name = form.fullName.trim().replace(/\s+/g, ' ');

  return `project:${projectId}:unit-name:${unit}:${name}`;
}

function duplicateKeyFromOwner(owner: PropertyOwner) {
  const idNumber = owner.idNumber?.replace(/\D/g, '');
  const projectId = owner.projectId ?? 'default';
  if (idNumber) return `project:${projectId}:id:${idNumber}`;

  const unit = [owner.block ?? '', owner.plot ?? '', owner.serialNumber]
    .map((value) => value.trim())
    .join('|');
  const name = owner.fullName.trim().replace(/\s+/g, ' ');

  return `project:${projectId}:unit-name:${unit}:${name}`;
}

function unitKeyFromForm(form: ScanForm) {
  return [form.block, form.plot, form.serialNumber]
    .map((value) => value.trim())
    .join('|');
}

function applyFullSignatureRule(forms: ScanForm[]) {
  const unitSigningStatus = new Map<string, boolean>();

  forms.forEach((form) => {
    const key = unitKeyFromForm(form);
    const current = unitSigningStatus.get(key);
    unitSigningStatus.set(key, (current ?? true) && form.agreementSigned);
  });

  return forms.map((form) => ({
    ...form,
    fullSignature: unitSigningStatus.get(unitKeyFromForm(form)) === true,
  }));
}

function calculateSignatureStats(owners: PropertyOwner[]) {
  const units = new Map<string, PropertyOwner[]>();

  owners.forEach((owner) => {
    const key = [owner.block ?? '', owner.plot ?? '', owner.serialNumber]
      .map((value) => value.trim())
      .join('|');
    units.set(key, [...(units.get(key) ?? []), owner]);
  });

  let signedUnits = 0;
  let fullySignedUnits = 0;

  units.forEach((unitOwners) => {
    if (unitOwners.some((owner) => owner.agreementSigned)) signedUnits += 1;
    if (unitOwners.length && unitOwners.every((owner) => owner.agreementSigned)) {
      fullySignedUnits += 1;
    }
  });

  return {
    totalUnits: units.size,
    signedUnits,
    fullySignedUnits,
    fullSignatureRate: units.size ? Math.round((fullySignedUnits / units.size) * 100) : 0,
  };
}

function buildFormsFromOcr(data: OcrResult): ScanForm[] {
  const owners = data.owners?.length
    ? data.owners
    : [{
        fullName: data.fullName,
        idNumber: data.idNumber,
        phone: data.phone,
        email: data.email,
        birthDate: data.birthDate,
        sharedPropertyShare: data.sharedPropertyShare,
        ownershipType: data.ownershipType,
        mortgage: data.mortgage,
        registryNotes: data.registryNotes,
        signingDate: data.signingDate,
        propertyShareRatio: data.propertyShareRatio,
        relativeShare: data.relativeShare,
        floor: data.floor,
        area: data.area,
        deedNumber: data.deedNumber,
        attachments: data.attachments,
        contactPerson: data.contactPerson,
        signingAttorney: data.signingAttorney,
        signatureNotes: data.signatureNotes,
        livesInProperty: data.livesInProperty,
        hasDisability: data.hasDisability,
      }];

  return owners.map((owner) => ({
    block: toStringValue(data.block),
    plot: toStringValue(data.parcel),
    serialNumber: toStringValue(owner.subParcel) || toStringValue(data.subParcel),
    agreementSigned: owner.agreementSigned !== false,
    fullSignature: owner.fullSignature !== false,
    street: toStringValue(data.street),
    floor: toStringValue(owner.floor) || toStringValue(data.floor),
    area: toStringValue(owner.area) || toStringValue(data.area),
    sharedPropertyShare: toStringValue(owner.sharedPropertyShare),
    fullName: toStringValue(owner.fullName),
    idNumber: toStringValue(owner.idNumber),
    phone: toStringValue(owner.phone),
    email: toStringValue(owner.email),
    birthDate: normalizeDate(toStringValue(owner.birthDate)),
    mortgage: toStringValue(owner.mortgage),
    registryNotes: toStringValue(owner.registryNotes),
    ownershipType: toStringValue(owner.ownershipType),
    signingDate: normalizeDate(toStringValue(owner.signingDate)),
    propertyShareRatio: toStringValue(owner.propertyShareRatio),
    relativeShare: toStringValue(owner.relativeShare),
    deedNumber: toStringValue(owner.deedNumber),
    attachments: toStringValue(owner.attachments),
    contactPerson: toStringValue(owner.contactPerson),
    signingAttorney: toStringValue(owner.signingAttorney),
    signatureNotes: toStringValue(owner.signatureNotes) || SCANNED_NOTE,
    livingInApartment: owner.livesInProperty === true,
    disability: owner.hasDisability === true,
  }));
}

function makeOwner(form: ScanForm, fileName: string | undefined, projectId: string): PropertyOwner {
  const now = new Date().toISOString();

  return {
    id: generateId(),
    projectId,
    serialNumber: form.serialNumber,
    agreementSigned: form.agreementSigned,
    fullSignature: form.fullSignature,
    fullName: form.fullName,
    idNumber: form.idNumber,
    sharedPropertyShare: form.sharedPropertyShare,
    signingDate: form.signingDate || undefined,
    propertyShareRatio: form.propertyShareRatio,
    phone: form.phone,
    email: form.email,
    ownershipType: (form.ownershipType || 'בעלות') as PropertyOwner['ownershipType'],
    relativeShare: form.relativeShare,
    floor: form.floor,
    area: form.area,
    deedNumber: form.deedNumber,
    attachments: form.attachments || fileName || '',
    contactPerson: form.contactPerson,
    mortgage: form.mortgage,
    registryNotes: form.registryNotes,
    birthDate: form.birthDate || undefined,
    livingInApartment: form.livingInApartment,
    disability: form.disability,
    signatureNotes: form.signatureNotes?.includes('נספח')
      ? form.signatureNotes
      : [form.signatureNotes, SCANNED_NOTE].filter(Boolean).join(' | '),
    signingAttorney: form.signingAttorney,
    signatureStatus: 'חתם',
    block: form.block,
    plot: form.plot,
    street: form.street,
    createdAt: now,
    updatedAt: now,
  };
}

export function ImportPage() {
  const {
    propertyOwners: allPropertyOwners,
    addOwners,
    projects,
    activeProjectId,
    addProject,
    setActiveProject,
  } = useAppStore();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [status, setStatus] = useState<'idle' | 'scanning' | 'review'>('idle');
  const [forms, setForms] = useState<ScanForm[]>([]);
  const [scanError, setScanError] = useState('');
  const [saveNotice, setSaveNotice] = useState('');
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectApartments, setNewProjectApartments] = useState('');
  const [cloudReady, setCloudReady] = useState(false);
  const [cloudStatus, setCloudStatus] = useState<'loading' | 'synced' | 'local'>('loading');

  useEffect(() => {
    let cancelled = false;

    fetch('/api/state')
      .then(async (response) => {
        if (!response.ok) throw new Error('cloud unavailable');
        return response.json() as Promise<{
          data?: {
            projects?: unknown[];
            propertyOwners?: unknown[];
          };
        }>;
      })
      .then((result) => {
        if (cancelled) return;

        if (Array.isArray(result.data?.projects) || Array.isArray(result.data?.propertyOwners)) {
          useAppStore.setState({
            projects: Array.isArray(result.data?.projects) ? result.data.projects as Project[] : [],
            propertyOwners: Array.isArray(result.data?.propertyOwners) ? result.data.propertyOwners as PropertyOwner[] : [],
          });
        }

        setCloudStatus('synced');
      })
      .catch(() => {
        if (!cancelled) setCloudStatus('local');
      })
      .finally(() => {
        if (!cancelled) setCloudReady(true);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!cloudReady || cloudStatus !== 'synced') return;

    const timeout = window.setTimeout(() => {
      fetch('/api/state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projects,
          propertyOwners: allPropertyOwners,
        }),
      }).catch(() => {
        setCloudStatus('local');
      });
    }, 600);

    return () => window.clearTimeout(timeout);
  }, [allPropertyOwners, cloudReady, cloudStatus, projects]);

  useEffect(() => {
    if (!activeProjectId && projects.length > 0) {
      setActiveProject(projects[0].id);
    }
  }, [activeProjectId, projects, setActiveProject]);

  const selectedProjectId = activeProjectId ?? projects[0]?.id ?? '';
  const activeProject = projects.find((project) => project.id === selectedProjectId);
  const projectOwners = useMemo(
    () => allPropertyOwners.filter((owner) => (owner.projectId ?? 'default') === selectedProjectId),
    [allPropertyOwners, selectedProjectId],
  );
  const propertyOwners = projectOwners;

  const scannedOwners = useMemo(
    () => propertyOwners.filter((owner) => owner.signatureNotes.includes('נספח')),
    [propertyOwners],
  );
  const signatureStats = useMemo(
    () => calculateSignatureStats(scannedOwners.length ? scannedOwners : propertyOwners),
    [propertyOwners, scannedOwners],
  );

  const createProject = () => {
    const name = newProjectName.trim();
    if (!name) return;

    const now = new Date().toISOString();
    const totalApartments = parseInt(newProjectApartments, 10);
    addProject({
      id: generateId(),
      name,
      block: '',
      plot: '',
      street: '',
      city: '',
      totalApartments: Number.isFinite(totalApartments) && totalApartments > 0 ? totalApartments : 0,
      amidarApartments: 0,
      privateApartments: 0,
      owners: [],
      createdAt: now,
      updatedAt: now,
    });
    setNewProjectName('');
    setNewProjectApartments('');
    resetUpload();
  };

  const selectFile = (selected: File) => {
    setFile(selected);
    setStatus('idle');
    setForms([]);
    setScanError('');
    setSaveNotice('');

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(selected.type.startsWith('image/') ? URL.createObjectURL(selected) : '');
  };

  const updateForm = (index: number, updates: Partial<ScanForm>) => {
    setForms((current) =>
      current.map((form, formIndex) =>
        formIndex === index ? { ...form, ...updates } : form,
      ),
    );
  };

  const scanDocument = async () => {
    if (!file) return;
    if (!projects.length || !selectedProjectId) {
      setScanError('יש ליצור פרויקט לפני הסריקה.');
      return;
    }

    setStatus('scanning');
    setScanError('');

    try {
      const body = new FormData();
      body.append('file', file);

      const response = await fetch('/api/ocr', { method: 'POST', body });
      const result = (await response.json()) as {
        data?: OcrResult;
        error?: string;
      };

      if (!response.ok || !result.data) {
        throw new Error(result.error || 'לא ניתן היה לקרוא את המסמך');
      }

      setForms(applyFullSignatureRule(buildFormsFromOcr(result.data)));
      setStatus('review');
    } catch (error) {
      setStatus('idle');
      setScanError(error instanceof Error ? error.message : 'שגיאה בקריאת המסמך');
    }
  };

  const saveScan = () => {
    if (!selectedProjectId) {
      setScanError('צריך לבחור או ליצור פרויקט לפני שמירה.');
      return;
    }

    const validForms = applyFullSignatureRule(forms.filter((form) => form.fullName.trim()));
    if (!validForms.length) return;

    const existingKeys = new Set(propertyOwners.map(duplicateKeyFromOwner));
    const seenKeys = new Set<string>();
    const duplicates = validForms.filter((form) => {
      const key = duplicateKeyFromForm(form, selectedProjectId);
      if (existingKeys.has(key) || seenKeys.has(key)) return true;
      seenKeys.add(key);
      return false;
    });

    if (duplicates.length) {
      setScanError(`נמצאה כפילות: ${duplicates.map((form) => form.fullName || form.idNumber).join(', ')}. לא נשמר כלום כדי לא לפגוע באחוזי החתימה.`);
      return;
    }

    addOwners(validForms.map((form) => makeOwner(form, file?.name, selectedProjectId)));
    setSaveNotice(`${validForms.length} כרטיסים נשמרו. דירה נספרת כחתימה מלאה רק אם כל בעלי הדירה חתמו.`);
    resetUpload();
  };

  const exportExcel = async () => {
    const owners = scannedOwners.length ? scannedOwners : propertyOwners;
    if (!owners.length) return;

    const pctMap = buildUnitSignatureMap(owners);
    const rows = owners.map((owner) => {
      const key = [owner.block ?? '', owner.plot ?? '', owner.serialNumber].join('|');
      return ownerToRow(owner, pctMap.get(key));
    });

    const workbook = new ExcelJS.Workbook();

    // ── גיליון 1: רשימת דיירים ──
    const worksheet = workbook.addWorksheet('דיירים', {
      views: [{ rightToLeft: true, state: 'frozen', ySplit: 6 }],
    });

    worksheet.mergeCells('A1:Y1');
    worksheet.getCell('A1').value = 'דוח דיירים - ליבן קובי ושות׳';
    worksheet.getCell('A1').font = { name: 'Arial', bold: true, size: 18, color: { argb: 'FF7F1D1D' } };
    worksheet.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };
    worksheet.getRow(1).height = 28;
    worksheet.getRow(2).height = 76;

    const logoBuffer = await (await fetch('/images/logo.png')).arrayBuffer();
    const logoId = workbook.addImage({ buffer: logoBuffer, extension: 'png' });
    worksheet.addImage(logoId, { tl: { col: 6.5, row: 1.15 }, ext: { width: 230, height: 82 } });

    const headers = Object.keys(rows[0]);
    const headerRow = worksheet.getRow(6);
    headerRow.values = headers;
    headerRow.height = 30;
    headerRow.eachCell((cell) => {
      cell.font = { name: 'Arial', bold: true, color: { argb: 'FF111827' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE5E7EB' } };
      cell.alignment = { horizontal: 'right', vertical: 'middle', wrapText: true };
    });

    rows.forEach((record, index) => {
      const pct = pctMap.get(
        [owners[index].block ?? '', owners[index].plot ?? '', owners[index].serialNumber].join('|')
      ) ?? 0;
      const row = worksheet.addRow(Object.values(record));
      row.eachCell({ includeEmpty: true }, (cell) => {
        cell.font = { name: 'Arial', size: 10 };
        cell.alignment = { horizontal: 'right', vertical: 'middle', wrapText: true };
        if (index % 2) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF9FAFB' } };
        }
      });
      // צביעת עמודת % לפי רמת חתימה
      const pctCell = row.getCell(4);
      pctCell.font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
      pctCell.fill = {
        type: 'pattern', pattern: 'solid',
        fgColor: { argb: pct === 100 ? 'FF16A34A' : pct > 0 ? 'FFF59E0B' : 'FFDC2626' },
      };
      pctCell.alignment = { horizontal: 'center', vertical: 'middle' };
    });

    [14, 12, 12, 14, 22, 14, 18, 18, 18, 16, 26, 16, 14, 9, 10, 14, 18, 18, 16, 28, 14, 18, 10, 30, 18]
      .forEach((width, index) => { worksheet.getColumn(index + 1).width = width; });

    worksheet.autoFilter = { from: 'A6', to: `Y${rows.length + 6}` };

    // ── גיליון 2: סיכום אחוזי חתימה לפי דירה ──
    const summary = workbook.addWorksheet('סיכום חתימות', {
      views: [{ rightToLeft: true }],
    });

    summary.mergeCells('A1:F1');
    summary.getCell('A1').value = 'סיכום אחוזי חתימה לפי דירה';
    summary.getCell('A1').font = { name: 'Arial', bold: true, size: 14, color: { argb: 'FF7F1D1D' } };
    summary.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };
    summary.getRow(1).height = 24;

    const summaryHeaders = ['מס"ד / תת חלקה', 'סה"כ בעלים', 'חתמו', 'לא חתמו', '% חתימה', 'סטטוס'];
    const summaryHeaderRow = summary.getRow(2);
    summaryHeaderRow.values = summaryHeaders;
    summaryHeaderRow.height = 22;
    summaryHeaderRow.eachCell((cell) => {
      cell.font = { name: 'Arial', bold: true, color: { argb: 'FF111827' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE5E7EB' } };
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
      cell.border = { bottom: { style: 'thin', color: { argb: 'FFD1D5DB' } } };
    });

    // בנה רשומה אחת לכל דירה
    const unitMap = new Map<string, { serialNumber: string; owners: PropertyOwner[] }>();
    owners.forEach((owner) => {
      const key = [owner.block ?? '', owner.plot ?? '', owner.serialNumber].join('|');
      if (!unitMap.has(key)) unitMap.set(key, { serialNumber: owner.serialNumber, owners: [] });
      unitMap.get(key)!.owners.push(owner);
    });

    let summaryRowIndex = 3;
    unitMap.forEach(({ serialNumber, owners: unitOwners }) => {
      const total = unitOwners.length;
      const signed = unitOwners.filter((o) => o.agreementSigned).length;
      const unsigned = total - signed;
      const pct = total ? Math.round((signed / total) * 100) : 0;
      const status = pct === 100 ? '✅ חתום מלא' : pct > 0 ? '⚠️ חתום חלקי' : '❌ לא חתום';

      const row = summary.addRow([serialNumber, total, signed, unsigned, `${pct}%`, status]);
      row.height = 20;
      row.eachCell((cell) => {
        cell.font = { name: 'Arial', size: 11 };
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
        if (summaryRowIndex % 2 === 0) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF9FAFB' } };
        }
      });
      // צביעת עמודת %
      const pctCell = row.getCell(5);
      pctCell.font = { name: 'Arial', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
      pctCell.fill = {
        type: 'pattern', pattern: 'solid',
        fgColor: { argb: pct === 100 ? 'FF16A34A' : pct > 0 ? 'FFF59E0B' : 'FFDC2626' },
      };
      summaryRowIndex++;
    });

    // שורת סיכום כוללת
    const totalOwners = owners.length;
    const totalSigned = owners.filter((o) => o.agreementSigned).length;
    const scannedUnits = unitMap.size;
    const signedUnitsCount = [...unitMap.values()].filter(
      ({ owners: uo }) => uo.every((o) => o.agreementSigned)
    ).length;
    const projectTotalApts = activeProject?.totalApartments ?? 0;
    const denominator = projectTotalApts > 0 ? projectTotalApts : scannedUnits;
    const totalPct = denominator > 0 ? parseFloat(((signedUnitsCount / denominator) * 100).toFixed(2)) : 0;
    const totalLabel = projectTotalApts > 0
      ? `סה"כ (${signedUnitsCount}/${projectTotalApts} דירות)`
      : 'סה"כ';
    const totalRow = summary.addRow([totalLabel, totalOwners, totalSigned, totalOwners - totalSigned, `${totalPct}%`, '']);
    totalRow.height = 22;
    totalRow.eachCell((cell) => {
      cell.font = { name: 'Arial', bold: true, size: 12 };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE5E7EB' } };
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
      cell.border = { top: { style: 'thin', color: { argb: 'FF9CA3AF' } } };
    });

    [20, 16, 12, 14, 14, 20].forEach((width, i) => { summary.getColumn(i + 1).width = width; });
    summary.autoFilter = { from: 'A2', to: `F${summaryRowIndex}` };

    const output = await workbook.xlsx.writeBuffer();
    const url = URL.createObjectURL(new Blob([output], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `דוח-דיירים-${new Date().toISOString().slice(0, 10)}.xlsx`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const resetUpload = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);

    setFile(null);
    setPreviewUrl('');
    setForms([]);
    setStatus('idle');
    setScanError('');

    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-[#fca5a5]">
            <ScanLine size={15} />
            קליטת נספח ב׳ - מצגי הבעלים
          </div>
          <h2 className="page-title">סריקת טפסים וקליטת דיירים</h2>
          <p className="page-subtitle">
            צילום מהטלפון או העלאת PDF, בדיקת הנתונים ושמירה בכרטיס לקוח מסודר
          </p>
        </div>

        <button
          onClick={exportExcel}
          disabled={!propertyOwners.length}
          className="btn-emerald disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Download size={16} />
          ייצוא Excel
        </button>
      </div>

      <section className="glass-card p-5">
        {!projects.length && (
          <div className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-200">
            יש ליצור פרויקט לפני הסריקה. מלא שם ומספר דירות ולחץ "פתח פרויקט".
          </div>
        )}

        <div className="grid gap-4 lg:grid-cols-[1fr_1fr_auto] lg:items-end">
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-[#94A3B8]">
              פרויקט פעיל
            </span>
            <select
              value={selectedProjectId}
              onChange={(event) => {
                setActiveProject(event.target.value);
                resetUpload();
              }}
              disabled={!projects.length}
              className="input-field disabled:opacity-50"
            >
              {!projects.length && <option value="">— אין פרויקטים —</option>}
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}{project.totalApartments ? ` (${project.totalApartments} דירות)` : ''}
                </option>
              ))}
            </select>
          </label>

          <div className="block">
            <span className="mb-1.5 block text-xs font-medium text-[#94A3B8]">
              פרויקט חדש <span className="text-[#fca5a5]">— חובה: שם + מספר דירות</span>
            </span>
            <div className="flex gap-2">
              <input
                value={newProjectName}
                onChange={(event) => setNewProjectName(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') createProject();
                }}
                className="input-field flex-1"
                placeholder="שם הפרויקט *"
              />
              <input
                type="number"
                min="1"
                value={newProjectApartments}
                onChange={(event) => setNewProjectApartments(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') createProject();
                }}
                className="input-field w-28"
                placeholder="מס׳ דירות *"
              />
            </div>
          </div>

          <button
            onClick={createProject}
            disabled={!newProjectName.trim() || !newProjectApartments.trim()}
            className="btn-secondary justify-center disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus size={16} />
            פתח פרויקט
          </button>
        </div>

        <p className="mt-3 text-xs text-[#64748B]">
          כל הנתונים, הכפילויות, אחוזי החתימה וה־Excel נשמרים בנפרד עבור הפרויקט הנבחר: {activeProject?.name ?? 'לא נבחר'}
        </p>
      </section>

      {(() => {
        const projectTotal = activeProject?.totalApartments ?? 0;
        const displayTotal = projectTotal > 0 ? projectTotal : signatureStats.totalUnits;
        const overallRate = displayTotal > 0
          ? Math.round((signatureStats.fullySignedUnits / displayTotal) * 100)
          : signatureStats.fullSignatureRate;
        return (
          <div className="grid gap-3 md:grid-cols-4">
            <div className="glass-card p-4">
              <p className="text-xs text-[#64748B]">סה״כ דירות בפרויקט</p>
              <p className="mt-1 text-2xl font-bold text-[#F1F5F9]">
                {displayTotal}
                {projectTotal > 0 && signatureStats.totalUnits !== projectTotal && (
                  <span className="mr-2 text-sm font-normal text-[#64748B]">
                    ({signatureStats.totalUnits} נסרקו)
                  </span>
                )}
              </p>
            </div>
            <div className="glass-card p-4">
              <p className="text-xs text-[#64748B]">דירות עם חתימה כלשהי</p>
              <p className="mt-1 text-2xl font-bold text-sky-200">{signatureStats.signedUnits}</p>
            </div>
            <div className="glass-card p-4">
              <p className="text-xs text-[#64748B]">חתימות מלאות לתשלום</p>
              <p className="mt-1 text-2xl font-bold text-emerald-300">{signatureStats.fullySignedUnits}</p>
            </div>
            <div className="glass-card p-4">
              <p className="text-xs text-[#64748B]">
                אחוז חתימות מלאות{projectTotal > 0 ? ` מתוך ${projectTotal}` : ''}
              </p>
              <p className="mt-1 text-2xl font-bold text-[#fca5a5]">{overallRate}%</p>
            </div>
          </div>
        );
      })()}

      {saveNotice && (
        <p className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm text-emerald-200">
          {saveNotice}
        </p>
      )}

      <div className="grid gap-5 xl:grid-cols-[380px_minmax(0,1fr)]">
        <section className="glass-card overflow-hidden">
          <div className="border-b border-white/5 p-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-[#F1F5F9]">1. העלאת המסמך</h3>
                <p className="mt-1 text-xs text-[#64748B]">PDF או JPG, PNG, WEBP</p>
              </div>
              <div className="icon-badge border-sky-500/20 bg-sky-500/10 text-sky-300">
                <Camera size={21} />
              </div>
            </div>
          </div>

          {!file ? (
            <button
              onClick={() => inputRef.current?.click()}
              onDrop={(event) => {
                event.preventDefault();
                const selected = event.dataTransfer.files[0];
                if (selected) selectFile(selected);
              }}
              onDragOver={(event) => event.preventDefault()}
              className="m-5 flex min-h-72 w-[calc(100%-2.5rem)] flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-8 text-center transition hover:border-[#8B1A1A]/50 hover:bg-[#8B1A1A]/5"
            >
              <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#8B1A1A]/10 text-[#fca5a5]">
                <Upload size={28} />
              </div>
              <strong className="text-sm text-[#F1F5F9]">
                לחץ לצילום או בחירת קובץ
              </strong>
              <span className="mt-2 max-w-52 text-xs leading-6 text-[#64748B]">
                בנייד אפשר לבחור מצלמה ולצלם את הטופס ישירות
              </span>
            </button>
          ) : (
            <div className="p-5">
              <div className="relative flex min-h-56 items-center justify-center overflow-hidden rounded-2xl border border-white/5 bg-black/30">
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt="תצוגה מקדימה"
                    className="max-h-72 w-full object-contain"
                  />
                ) : (
                  <div className="text-center">
                    <FileImage size={44} className="mx-auto mb-3 text-[#64748B]" />
                    <p className="text-sm text-[#CBD5E1]">{file.name}</p>
                  </div>
                )}
                <button
                  onClick={resetUpload}
                  className="absolute left-3 top-3 rounded-full bg-black/60 p-2 text-white hover:bg-black"
                >
                  <X size={15} />
                </button>
              </div>

              <div className="mt-4 flex items-center gap-3 rounded-xl bg-white/[0.03] p-3">
                <FileImage size={18} className="text-sky-300" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-[#E2E8F0]">{file.name}</p>
                  <p className="text-[11px] text-[#64748B]">
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
              </div>

              <button
                onClick={scanDocument}
                disabled={status === 'scanning' || !projects.length}
                className="btn-primary mt-4 w-full justify-center disabled:cursor-not-allowed disabled:opacity-50"
              >
                {status === 'scanning'
                  ? <LoaderCircle size={16} className="animate-spin" />
                  : <ScanLine size={16} />}
                {status === 'scanning' ? 'סורק ומחלץ נתונים...' : 'סרוק את הטופס'}
              </button>

              {scanError && (
                <p className="mt-3 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-300">
                  {scanError}
                </p>
              )}
            </div>
          )}

          <input
            ref={inputRef}
            type="file"
            accept="image/*,.pdf"
            capture="environment"
            className="hidden"
            onChange={(event) => event.target.files?.[0] && selectFile(event.target.files[0])}
          />
        </section>

        <section className="glass-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/5 p-5">
            <div>
              <h3 className="font-semibold text-[#F1F5F9]">2. כרטיסי לקוח</h3>
              <p className="mt-1 text-xs text-[#64748B]">
                אם יש בעל ואישה — יופיע כרטיס נפרד לכל אחד
              </p>
            </div>
            {status === 'review' && (
              <span className="status-badge status-signed">
                זוהו {forms.length} בעלים
              </span>
            )}
          </div>

          {status !== 'review' ? (
            <div className="flex min-h-[420px] flex-col items-center justify-center p-10 text-center">
              <ShieldCheck size={48} className="mb-4 text-[#334155]" />
              <p className="font-medium text-[#94A3B8]">
                הנתונים יופיעו כאן אחרי הסריקה
              </p>
              <p className="mt-2 max-w-sm text-xs leading-6 text-[#475569]">
                המערכת מחפשת את כל בעלי הדירה, תעודות זהות, טלפונים ותאריך חתימה.
              </p>
            </div>
          ) : (
            <div className="space-y-5 p-5">
              <div className="flex items-start gap-3 rounded-xl border border-emerald-500/15 bg-emerald-500/[0.06] p-4">
                <CheckCircle2 size={19} className="mt-0.5 shrink-0 text-emerald-400" />
                <div>
                  <p className="text-sm font-medium text-emerald-200">
                    המסמך נקרא בהצלחה
                  </p>
                  <p className="mt-1 text-xs text-emerald-300/60">
                    בדוק את הנתונים ולחץ “שמור כרטיסים לטבלה”
                  </p>
                </div>
              </div>

              {forms.map((form, index) => (
                <div
                  key={index}
                  className="rounded-2xl border border-white/8 bg-white/[0.025] p-4"
                >
                  <div className="mb-4 flex items-center justify-between">
                    <h4 className="font-semibold text-[#F1F5F9]">
                      בעלים {index + 1}
                    </h4>
                    <span className="rounded-full bg-sky-500/10 px-3 py-1 text-xs text-sky-200">
                      {form.fullName || 'שם חסר'}
                    </span>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {[
                      ['block', 'גוש'],
                      ['plot', 'חלקה'],
                      ['serialNumber', 'תת חלקה'],
                      ['street', 'רחוב'],
                      ['floor', 'קומה'],
                      ['area', 'שטח'],
                      ['sharedPropertyShare', 'חלק ברכוש המשותף'],
                      ['fullName', 'שם מלא'],
                      ['idNumber', 'ת.ז'],
                      ['propertyShareRatio', 'חלקו ברכוש המשותף'],
                      ['phone', 'מספר טלפון'],
                      ['email', 'Email'],
                      ['birthDate', 'תאריך לידה'],
                      ['relativeShare', 'החלק היחסי'],
                      ['deedNumber', 'מספר שטר'],
                      ['attachments', 'הצמדות'],
                      ['contactPerson', 'איש קשר'],
                      ['mortgage', 'משכנתה'],
                      ['registryNotes', 'הערות בנסח'],
                      ['ownershipType', 'סוג בעלות'],
                      ['signingDate', 'תאריך חתימה'],
                      ['signingAttorney', 'עו"ד מחתים'],
                    ].map(([key, label]) => (
                      <label key={key} className="block">
                        <span className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-[#64748B]">
                          <Pencil size={10} /> {label}
                        </span>
                        <input
                          type={key === 'signingDate' ? 'date' : 'text'}
                          value={String(form[key as keyof ScanForm])}
                          onChange={(event) =>
                            updateForm(index, { [key]: event.target.value })
                          }
                          className="input-field"
                        />
                      </label>
                    ))}

                    <label className="block sm:col-span-2 lg:col-span-3">
                      <span className="mb-1.5 block text-[11px] font-medium text-[#64748B]">
                        הערות לחתימה
                      </span>
                      <textarea
                        value={form.signatureNotes}
                        onChange={(event) =>
                          updateForm(index, { signatureNotes: event.target.value })
                        }
                        className="input-field"
                      />
                    </label>

                    <label className="flex items-center gap-2 text-sm text-[#CBD5E1]">
                      <input
                        type="checkbox"
                        checked={form.agreementSigned}
                        onChange={(event) =>
                          updateForm(index, { agreementSigned: event.target.checked })
                        }
                      />
                      הסכם חתום
                    </label>

                    <label className="flex items-center gap-2 text-sm text-[#CBD5E1]">
                      <input
                        type="checkbox"
                        checked={form.fullSignature}
                        onChange={(event) =>
                          updateForm(index, { fullSignature: event.target.checked })
                        }
                      />
                      חתימה מלאה
                    </label>

                    <label className="flex items-center gap-2 text-sm text-[#CBD5E1]">
                      <input
                        type="checkbox"
                        checked={form.livingInApartment}
                        onChange={(event) =>
                          updateForm(index, { livingInApartment: event.target.checked })
                        }
                      />
                      מתגוררים בדירה
                    </label>

                    <label className="flex items-center gap-2 text-sm text-[#CBD5E1]">
                      <input
                        type="checkbox"
                        checked={form.disability}
                        onChange={(event) =>
                          updateForm(index, { disability: event.target.checked })
                        }
                      />
                      קיימת נכות
                    </label>
                  </div>
                </div>
              ))}

              <button onClick={saveScan} className="btn-emerald">
                <CheckCircle2 size={16} />
                שמור {forms.length > 1 ? 'כרטיסים' : 'כרטיס'} לטבלה
              </button>
            </div>
          )}
        </section>
      </div>

      <section className="glass-card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-white/5 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-semibold text-[#F1F5F9]">לקוחות שנקלטו</h3>
            <p className="mt-1 text-xs text-[#64748B]">
              {scannedOwners.length} כרטיסי לקוח
            </p>
          </div>

          <button
            onClick={exportExcel}
            disabled={!propertyOwners.length}
            className="btn-secondary disabled:opacity-40"
          >
            <FileSpreadsheet size={16} />
            הורדת הטבלה כ־Excel
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="data-table min-w-[1150px]">
            <thead>
              <tr>
                {[
                  'מס"ד / תת חלקה',
                  'הסכם חתום',
                  'חתימה מלאה',
                  'שם מלא',
                  'ת.ז',
                  'חלק ברכוש',
                  'תאריך חתימה',
                  'טלפון',
                  'סוג בעלות',
                  'קומה',
                  'שטח',
                  'משכנתה',
                  'מתגורר',
                  'נכות',
                  'סטטוס',
                ].map((header) => (
                  <th key={header}>{header}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {scannedOwners.map((owner) => (
                <tr key={owner.id}>
                  <td>{owner.serialNumber}</td>
                  <td>{owner.agreementSigned ? 'כן' : 'לא'}</td>
                  <td>{owner.fullSignature ? 'כן' : 'לא'}</td>
                  <td className="font-medium !text-[#E2E8F0]">{owner.fullName}</td>
                  <td>{owner.idNumber}</td>
                  <td>{owner.sharedPropertyShare}</td>
                  <td>{owner.signingDate}</td>
                  <td>{owner.phone}</td>
                  <td>{owner.ownershipType}</td>
                  <td>{owner.floor}</td>
                  <td>{owner.area}</td>
                  <td>{owner.mortgage}</td>
                  <td>{owner.livingInApartment ? 'כן' : 'לא'}</td>
                  <td>{owner.disability ? 'כן' : 'לא'}</td>
                  <td><span className="status-badge status-signed">נשמר</span></td>
                </tr>
              ))}

              {!scannedOwners.length && (
                <tr>
                  <td colSpan={15}>
                    <div className="empty-state py-12">
                      <ScanLine size={32} />
                      <span>עדיין לא נקלטו טפסים סרוקים</span>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
