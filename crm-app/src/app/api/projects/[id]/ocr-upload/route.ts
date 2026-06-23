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
const MIN_CONFIDENCE = 0.95;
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
type RouteContext = { params: Promise<{ id: string }> };

const OCR_PROMPT = `
You extract structured data from a Hebrew urban-renewal document titled
"נספח ב' - מצגי הבעלים".

Extract only the owner's:
1. Full legal name.
2. Israeli ID number (תעודת זהות / ת.ז).
3. Date on which the owner signed this annex.

Document-specific rules:
- Prefer values in the owner declaration, owner details, or signature section.
- Do not use an attorney, representative, witness, spouse, or developer's details.
- Do not confuse birth date, document date, print date, or agreement date with
  the owner's signature date.
- Normalize the ID by removing spaces and punctuation. Return exactly 9 digits
  when the document supports it.
- Return the signing date as YYYY-MM-DD.
- Never guess. Return null for unreadable, missing, or ambiguous values.
- Confidence must describe visible evidence in this document only.
`.trim();

export async function POST(request: Request, context: RouteContext) {
  let documentId: string | undefined;

  try {
    const { id: projectId } = await context.params;

    if (!isUuid(projectId)) {
      return jsonError("Invalid project id", 400);
    }

    if (!process.env.OPENAI_API_KEY) {
      return jsonError("OPENAI_API_KEY is not configured", 500);
    }

    const projectExists = await prisma.project.findUnique({
      where: { id: projectId },
      select: { id: true },
    });

    if (!projectExists) {
      return jsonError("Project not found", 404);
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const actorUserId = optionalString(formData.get("actorUserId"));

    if (!(file instanceof File)) {
      return jsonError("file is required", 400);
    }

    if (actorUserId && !isUuid(actorUserId)) {
      return jsonError("Invalid actorUserId", 400);
    }

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return jsonError("Only JPEG, PNG, WEBP and PDF files are supported", 415);
    }

    if (file.size === 0 || file.size > MAX_FILE_SIZE) {
      return jsonError("File must be between 1 byte and 15 MB", 413);
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    const fileHash = createHash("sha256").update(bytes).digest("hex");
    const duplicate = await prisma.signingDocument.findUnique({
      where: { fileHash },
      select: { id: true, ocrStatus: true },
    });

    if (duplicate) {
      return NextResponse.json(
        {
          status: "duplicate",
          documentId: duplicate.id,
          ocrStatus: duplicate.ocrStatus,
        },
        { status: 409 },
      );
    }

    // Replace this key-only mock with a private S3/GCS upload.
    const storageKey =
      `signing-documents/${projectId}/${randomUUID()}-` +
      sanitizeFileName(file.name);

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

    const extracted = await extractOwnerRepresentation(file, bytes);
    const idNumber = normalizeIsraeliId(extracted.idNumber);
    const signingDate = parseDateOnly(extracted.signingDate);
    const confidence = Math.min(
      extracted.confidence.fullName,
      extracted.confidence.idNumber,
      extracted.confidence.signingDate,
    );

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

    const reviewReasons = [
      confidence < MIN_CONFIDENCE ? "LOW_CONFIDENCE" : null,
      !idNumber || !isValidIsraeliId(idNumber) ? "INVALID_ID_NUMBER" : null,
      !signingDate ? "INVALID_SIGNING_DATE" : null,
      matches.length === 0 ? "NO_MATCH" : null,
      matches.length > 1 ? "MULTIPLE_MATCHES" : null,
    ].filter((reason): reason is string => Boolean(reason));

    if (reviewReasons.length > 0) {
      await markForReview({
        documentId,
        extracted,
        idNumber,
        signingDate,
        confidence,
      });

      return NextResponse.json(
        {
          status: "review_required",
          documentId,
          reasons: reviewReasons,
          extracted: { ...extracted, idNumber },
        },
        { status: 202 },
      );
    }

    const match = matches[0];

    if (
      match.agreementSigned &&
      match.signedAt &&
      match.signedAt.getTime() !== signingDate!.getTime()
    ) {
      await markForReview({
        documentId,
        extracted,
        idNumber,
        signingDate,
        confidence,
      });

      return NextResponse.json(
        {
          status: "review_required",
          documentId,
          reasons: ["EXISTING_SIGNING_DATE_CONFLICT"],
        },
        { status: 202 },
      );
    }

    await prisma.$transaction(
      async (tx) => {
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
            rawOcrResult: asJson(extracted),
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
            beforeData: asJson({
              agreementSigned: current.agreementSigned,
              signedAt: formatDate(current.signedAt),
            }),
            afterData: asJson({
              agreementSigned: true,
              signedAt: extracted.signingDate,
            }),
            metadata: asJson({
              documentId,
              documentType: "OWNER_REPRESENTATIONS_ANNEX_B",
              provider: "openai",
              model: process.env.OPENAI_OCR_MODEL ?? "gpt-4.1-mini",
              confidence,
            }),
          },
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );

    return NextResponse.json({
      status: "matched",
      documentId,
      tenantPropertyId: match.id,
      tenantName: match.tenant.fullName,
      signingDate: extracted.signingDate,
    });
  } catch (error) {
    console.error("Owner representations OCR failed", error);

    if (documentId) {
      await prisma.signingDocument
        .update({
          where: { id: documentId },
          data: { ocrStatus: "FAILED" },
        })
        .catch(() => undefined);
    }

    if (error instanceof z.ZodError || error instanceof SyntaxError) {
      return jsonError("Vision API returned invalid structured data", 502);
    }

    return jsonError("Unable to process the document", 500);
  }
}

async function extractOwnerRepresentation(
  file: File,
  bytes: Buffer,
): Promise<OCRResult> {
  const dataUrl = `data:${file.type};base64,${bytes.toString("base64")}`;
  const documentContent =
    file.type === "application/pdf"
      ? {
          type: "input_file",
          filename: file.name,
          file_data: dataUrl,
        }
      : {
          type: "input_image",
          image_url: dataUrl,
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
          content: [
            { type: "input_text", text: OCR_PROMPT },
            documentContent,
          ],
        },
      ],
      text: {
        format: {
          type: "json_schema",
          name: "owner_representations_annex_b",
          strict: true,
          schema: {
            type: "object",
            additionalProperties: false,
            properties: {
              fullName: { type: ["string", "null"] },
              idNumber: { type: ["string", "null"] },
              signingDate: {
                type: ["string", "null"],
                description: "Date formatted as YYYY-MM-DD",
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
    throw new Error(
      `OpenAI request failed (${response.status}): ${await response.text()}`,
    );
  }

  const payload = (await response.json()) as {
    output_text?: string;
    output?: Array<{ content?: Array<{ type?: string; text?: string }> }>;
  };
  const outputText =
    payload.output_text ??
    payload.output
      ?.flatMap((item) => item.content ?? [])
      .find((item) => item.type === "output_text")?.text;

  if (!outputText) {
    throw new Error("Vision API response contained no structured output");
  }

  return OCRResultSchema.parse(JSON.parse(outputText));
}

async function markForReview(input: {
  documentId: string;
  extracted: OCRResult;
  idNumber: string | null;
  signingDate: Date | null;
  confidence: number;
}) {
  await prisma.signingDocument.update({
    where: { id: input.documentId },
    data: {
      extractedName: input.extracted.fullName,
      extractedIdNumber: input.idNumber,
      extractedDate: input.signingDate,
      confidence: new Prisma.Decimal(input.confidence),
      rawOcrResult: asJson(input.extracted),
      ocrStatus: "REVIEW_REQUIRED",
    },
  });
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

function formatDate(date: Date | null): string | null {
  return date?.toISOString().slice(0, 10) ?? null;
}

function optionalString(value: FormDataEntryValue | null): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function sanitizeFileName(fileName: string): string {
  return fileName.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-120) || "document";
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}

function asJson(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}
