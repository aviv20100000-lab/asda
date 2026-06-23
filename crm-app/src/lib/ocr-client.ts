// Client-side OCR processing using Claude API directly
import { z } from 'zod';

const OwnerSchema = z.object({
  subParcel: z.string().nullable(),
  agreementSigned: z.boolean().nullable(),
  fullSignature: z.boolean().nullable(),
  signatureConfidence: z.number().min(0).max(100).nullable(),
  signatureStatus: z.enum(['signed', 'unsigned', 'unclear']).nullable(),
  fullName: z.string().nullable(),
  idNumber: z.string().nullable(),
  sharedPropertyShare: z.string().nullable(),
  signingDate: z.string().nullable(),
  propertyShareRatio: z.string().nullable(),
  phone: z.string().nullable(),
  email: z.string().nullable(),
  ownershipType: z.string().nullable(),
  relativeShare: z.string().nullable(),
  floor: z.string().nullable(),
  area: z.string().nullable(),
  deedNumber: z.string().nullable(),
  attachments: z.string().nullable(),
  contactPerson: z.string().nullable(),
  mortgage: z.string().nullable(),
  registryNotes: z.string().nullable(),
  birthDate: z.string().nullable(),
  livesInProperty: z.boolean().nullable(),
  hasDisability: z.boolean().nullable(),
  signatureNotes: z.string().nullable(),
  signingAttorney: z.string().nullable(),
});

const OCRSchema = z.object({
  block: z.string().nullable(),
  parcel: z.string().nullable(),
  subParcel: z.string().nullable(),
  street: z.string().nullable(),
  floor: z.string().nullable(),
  area: z.string().nullable(),
  owners: z.array(OwnerSchema).min(1),
});

export type OCRData = z.infer<typeof OCRSchema>;

const OCR_PROMPT = `Read this Hebrew urban-renewal owner form, especially "נספח ב' - מצגי הבעלים".
Extract EVERY visible value that belongs to these project columns...`;

export async function extractOCRData(file: File): Promise<{ data: OCRData } | { error: string }> {
  try {
    const apiKey = import.meta.env.VITE_ANTHROPIC_API_KEY;
    if (!apiKey) {
      return { error: 'ANTHROPIC_API_KEY not configured' };
    }

    const base64 = await fileToBase64(file);
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');

    // First pass: Extract
    const documentBlock = buildDocumentBlock(base64, isPdf, file.type);
    const extractedData = await extractWithClaude(documentBlock, apiKey);

    // Second pass: Verify signatures
    const withSignatures = await verifySignaturesWithClaude(extractedData, documentBlock, apiKey);

    return { data: withSignatures };
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Unknown error' };
  }
}

async function extractWithClaude(documentBlock: unknown, apiKey: string): Promise<OCRData> {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-beta': 'pdfs-2024-09-25',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'claude-opus-4-8',
      max_tokens: 2000,
      temperature: 0,
      system: 'You are a precise Hebrew OCR extraction engine. Return valid JSON only.',
      messages: [
        {
          role: 'user',
          content: [
            documentBlock,
            {
              type: 'text',
              text: OCR_PROMPT,
            },
          ],
        },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`Claude API error: ${response.statusText}`);
  }

  const data = await response.json() as { content?: Array<{ type?: string; text?: string }> };
  const text = data.content?.find(c => c.type === 'text')?.text;

  if (!text) {
    throw new Error('No text in response');
  }

  const json = extractJson(text);
  return OCRSchema.parse(JSON.parse(json));
}

async function verifySignaturesWithClaude(
  extracted: OCRData,
  documentBlock: unknown,
  apiKey: string,
): Promise<OCRData> {
  try {
    const ownersList = extracted.owners
      .map((owner, idx) => `${idx + 1}. ${owner.fullName || '(No name)'} - ID: ${owner.idNumber || 'N/A'}`)
      .join('\n');

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-beta': 'pdfs-2024-09-25',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'claude-opus-4-8',
        max_tokens: 2000,
        system: 'You are a signature verification expert. Return valid JSON only.',
        messages: [
          {
            role: 'user',
            content: [
              documentBlock,
              {
                type: 'text',
                text: `Verify signatures for each owner:

Listed owners:
${ownersList}

Return JSON:
{
  "owners": [
    {
      "fullName": string,
      "signatureStatus": "signed" | "unsigned" | "unclear",
      "signatureConfidence": number (0-100),
      "reason": string
    }
  ]
}`,
              },
            ],
          },
        ],
      }),
    });

    if (!response.ok) {
      return extracted;
    }

    const data = await response.json() as { content?: Array<{ type?: string; text?: string }> };
    const text = data.content?.find(c => c.type === 'text')?.text;

    if (!text) {
      return extracted;
    }

    const json = extractJson(text);
    const verified = JSON.parse(json).owners || [];

    return {
      ...extracted,
      owners: extracted.owners.map((owner) => {
        const match = verified.find(
          (v: any) =>
            (v.fullName && owner.fullName === v.fullName) ||
            (v.idNumber && owner.idNumber === v.idNumber),
        );

        if (!match) {
          return owner;
        }

        const status = match.signatureStatus as 'signed' | 'unsigned' | 'unclear' | null;
        const confidence = match.signatureConfidence ?? null;

        return {
          ...owner,
          signatureStatus: status,
          signatureConfidence: confidence,
          agreementSigned:
            status === 'signed' && confidence !== null && confidence >= 70
              ? true
              : status === 'unsigned' || confidence === null || confidence < 70
                ? false
                : owner.agreementSigned,
          signatureNotes: [
            owner.signatureNotes,
            match.reason ? `[Verified: ${match.reason}]` : null,
          ]
            .filter(Boolean)
            .join(' '),
        };
      }),
    };
  } catch (error) {
    console.error('Signature verification error:', error);
    return extracted;
  }
}

function buildDocumentBlock(base64: string, isPdf: boolean, fileType: string) {
  return isPdf
    ? {
        type: 'document',
        source: {
          type: 'base64',
          media_type: 'application/pdf',
          data: base64,
        },
      }
    : {
        type: 'image',
        source: {
          type: 'base64',
          media_type: fileType || 'image/jpeg',
          data: base64,
        },
      };
}

async function fileToBase64(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function extractJson(text: string): string {
  const trimmed = text.trim();

  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    return trimmed;
  }

  const match = trimmed.match(/\{[\s\S]*\}/);
  if (!match) {
    throw new Error('No JSON object found in response');
  }

  return match[0];
}
