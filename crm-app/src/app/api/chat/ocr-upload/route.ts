import { createHash, randomUUID } from "node:crypto";
import { Prisma, PrismaClient } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";

export const runtime = "nodejs";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

const MAX_FILE_SIZE = 15 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);

const OCRResultSchema = z.object({
  fullName: z.string().trim().min(2).nullable(),
  idNumber: z.string().nullable(),
  signingDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  confidence: z.object({
    fullName: z.number().min(0).max(1),
    idNumber: z.number().min(0).max(1),
    signingDate: z.number().min(0).max(1),
  }),
});

type OCRResult = z.infer<typeof OCRResultSchema>;

const OCR_PROMPT = `
Extract structured data from this signed Hebrew urban-renewal agreement.

Extract only:
1. Tenant full name
2. Israeli ID number (ת.ז)
3. Agreement signing date

Rules:
- Do not infer missing or unreadable values; return null.
- Remove separators from the ID and return exactly 9 digits when possible.
- Return the signing date as YYYY-MM-DD.
- Ignore birth dates, print dates, document-version dates and unrelated dates.
- Confidence values must reflect what is visibly present in the document.
`.trim();

export async function POST(request: Request) {
  let documentId: string | undefined;

  try {
    if (!process.env.OPENAI_API_KEY) {
      return errorResponse("OPENAI_API_KEY is not configured", 500);
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const projectId = readRequiredString(formData, "projectId");
    const actorUserId = readOptionalString(formData, "actorUserId");

    if (!(file instanceof File)) {
      return errorResponse("file is required", 400);
    }

    if (!isUuid(projectId)) {
      return errorResponse("projectId must be a valid UUID", 400);
    }

    if (actorUserId && !isUuid(actorUserId)) {
      return errorResponse("actorUserId must be a valid UUID", 400);
    }

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return errorResponse("Unsupported file type", 415);
    }

    if (file.size === 0 || file.size > MAX_FILE_SIZE) {
      return errorResponse("File must be between 1 byte and 15 MB", 413);
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    const fileHash = createHash("sha256").update(bytes).digest("hex");
    const existingDocument = await prisma.signingDocument.findUnique({
      where: { fileHash },
      select: { id: true, ocrStatus: true },
    });

    if (existingDocument) {
      return NextResponse.json(
        {
          status: "duplicate",
          documentId: existingDocument.id,
          ocrStatus: existingDocument.ocrStatus,
        },
        { status: 409 },
      );
    }

    // Replace with S3/GCS upload. Keep the object private and store only its key.
    const storageKey = `signing-documents/${projectId}/${randomUUID()}-${sanitizeFileName(file.name)}`;

    const document = await prisma.signingDocument.create({
      data: {
        storageKey,
        originalFileName: file.name,
        mimeType: file.type,
        fileHash,
        ocrStatus: "PENDING",
      },
      select: { id: true },
    });
    documentId = document.id;

    const extracted = await extractSigningData(file, bytes);
    const idNumber = normalizeIsraeliId(extracted.idNumber);
    const signingDate = parseDateOnly(extracted.signingDate);
    const confidence = Math.min(
      extracted.confidence.idNumber,
      extracted.confidence.signingDate,
    );

    const requiresLowConfidenceReview =
      !idNumber ||
      !isValidIsraeliId(idNumber) ||
      !signingDate ||
      extracted.confidence.idNumber < 0.95 ||
      extracted.confidence.signingDate < 0.95;

    const matches = idNumber
      ? await prisma.tenantProperty.findMany({
          where: {
            tenant: { idNumber },
            property: { projectId },
          },
          select: {
            id: true,
            agreementSigned: true,
            signedAt: true,
            tenant: { select: { fullName: true } },
          },
          take: 2,
        })
      : [];

    if (requiresLowConfidenceReview || matches.length !== 1) {
      const reasons = [
        requiresLowConfidenceReview ? "LOW_CONFIDENCE_OR_INVALID_DATA" : null,
        matches.length === 0 ? "NO_MATCH" : null,
        matches.length > 1 ? "MULTIPLE_MATCHES" : null,
      ].filter(Boolean);

      await prisma.signingDocument.update({
        where: { id: documentId },
        data: {
          extractedName: extracted.fullName,
          extractedIdNumber: idNumber,
          extractedDate: signingDate,
          confidence: new Prisma.Decimal(confidence),
          rawOcrResult: toJson(extracted),
          ocrStatus: "REVIEW_REQUIRED",
        },
      });

      return NextResponse.json(
        { status: "review_required", documentId, reasons, extracted },
        { status: 202 },
      );
    }

    const match = matches[0];

    if (
      match.agreementSigned &&
      match.signedAt &&
      match.signedAt.getTime() !== signingDate!.getTime()
    ) {
      await prisma.signingDocument.update({
        where: { id: documentId },
        data: {
          extractedName: extracted.fullName,
          extractedIdNumber: idNumber,
          extractedDate: signingDate,
          confidence: new Prisma.Decimal(confidence),
          rawOcrResult: toJson(extracted),
          ocrStatus: "REVIEW_REQUIRED",
        },
      });

      return NextResponse.json(
        {
          status: "review_required",
          documentId,
          reasons: ["EXISTING_SIGNING_DATE_CONFLICT"],
          extracted,
        },
        { status: 202 },
      );
    }

    await prisma.$transaction(async (tx) => {
      const current = await tx.tenantProperty.findUniqueOrThrow({
        where: { id: match.id },
        select: { agreementSigned: true, signedAt: true },
      });

      await tx.tenantProperty.update({
        where: { id: match.id },
        data: {
          agreementSigned: true,
          signedAt: signingDate,
        },
      });

      await tx.signingDocument.update({
        where: { id: documentId },
        data: {
          tenantPropertyId: match.id,
          extractedName: extracted.fullName,
          extractedIdNumber: idNumber,
          extractedDate: signingDate,
          confidence: new Prisma.Decimal(confidence),
          rawOcrResult: toJson(extracted),
          ocrStatus: "MATCHED",
        },
      });

      await tx.auditLog.create({
        data: {
          projectId,
          actorUserId,
          action: "SIGNING_CONFIRMED_BY_OCR",
          entityType: "TenantProperty",
          entityId: match.id,
          beforeData: toJson({
            agreementSigned: current.agreementSigned,
            signedAt: current.signedAt?.toISOString().slice(0, 10) ?? null,
          }),
          afterData: toJson({
            agreementSigned: true,
            signedAt: extracted.signingDate,
          }),
          metadata: toJson({
            documentId,
            provider: "openai",
            model: process.env.OPENAI_OCR_MODEL ?? "gpt-4.1-mini",
            confidence,
          }),
        },
      });
    });

    return NextResponse.json({
      status: "matched",
      documentId,
      tenantPropertyId: match.id,
      tenantName: match.tenant.fullName,
      signingDate: extracted.signingDate,
    });
  } catch (error) {
    console.error("OCR upload failed", error);

    if (error instanceof RequestValidationError) {
      return errorResponse(error.message, 400);
    }

    if (documentId) {
      await prisma.signingDocument
        .update({
          where: { id: documentId },
          data: { ocrStatus: "FAILED" },
        })
        .catch(() => undefined);
    }

    if (error instanceof z.ZodError) {
      return errorResponse("OCR provider returned invalid structured data", 502);
    }

    return errorResponse("Unable to process the document", 500);
  }
}

async function extractSigningData(file: File, bytes: Buffer): Promise<OCRResult> {
  const base64 = bytes.toString("base64");
  const fileContent =
    file.type === "application/pdf"
      ? {
          type: "input_file",
          filename: file.name,
          file_data: `data:${file.type};base64,${base64}`,
        }
      : {
          type: "input_image",
          image_url: `data:${file.type};base64,${base64}`,
          detail: "high",
        };

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.OPENAI_OCR_MODEL ?? "gpt-4.1-mini",
      input: [
        {
          role: "user",
          content: [{ type: "input_text", text: OCR_PROMPT }, fileContent],
        },
      ],
      text: {
        format: {
          type: "json_schema",
          name: "tenant_signing_extraction",
          strict: true,
          schema: {
            type: "object",
            additionalProperties: false,
            properties: {
              fullName: { type: ["string", "null"] },
              idNumber: { type: ["string", "null"] },
              signingDate: {
                type: ["string", "null"],
                description: "YYYY-MM-DD",
              },
              confidence: {
                type: "object",
                additionalProperties: false,
                properties: {
                  fullName: { type: "number", minimum: 0, maximum: 1 },
                  idNumber: { type: "number", minimum: 0, maximum: 1 },
                  signingDate: { type: "number", minimum: 0, maximum: 1 },
                },
                required: ["fullName", "idNumber", "signingDate"],
              },
            },
            required: ["fullName", "idNumber", "signingDate", "confidence"],
          },
        },
      },
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`OpenAI OCR request failed (${response.status}): ${body}`);
  }

  const payload = (await response.json()) as {
    output_text?: string;
    output?: Array<{
      content?: Array<{ type?: string; text?: string; refusal?: string }>;
    }>;
  };

  const outputText =
    payload.output_text ??
    payload.output
      ?.flatMap((item) => item.content ?? [])
      .find((item) => item.type === "output_text")?.text;

  if (!outputText) {
    throw new Error("OpenAI OCR response did not contain output_text");
  }

  return OCRResultSchema.parse(JSON.parse(outputText));
}

function readRequiredString(formData: FormData, key: string): string {
  const value = formData.get(key);
  if (typeof value !== "string" || !value.trim()) {
    throw new RequestValidationError(`${key} is required`);
  }
  return value.trim();
}

function readOptionalString(formData: FormData, key: string): string | undefined {
  const value = formData.get(key);
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function normalizeIsraeliId(value: string | null): string | null {
  if (!value) return null;
  const digits = value.replace(/\D/g, "");
  if (!digits || digits.length > 9) return null;
  return digits.padStart(9, "0");
}

function isValidIsraeliId(idNumber: string): boolean {
  if (!/^\d{9}$/.test(idNumber)) return false;
  const sum = [...idNumber].reduce((total, digit, index) => {
    const product = Number(digit) * ((index % 2) + 1);
    return total + (product > 9 ? product - 9 : product);
  }, 0);
  return sum % 10 === 0;
}

function parseDateOnly(value: string | null): Date | null {
  if (!value) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
    ? null
    : date;
}

function sanitizeFileName(fileName: string): string {
  return fileName.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-120) || "document";
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}

function toJson(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

class RequestValidationError extends Error {}
