import { z } from "zod";

export const config = { runtime: "edge" };

declare const process: {
  env: Record<string, string | undefined>;
};

const OwnerSchema = z.object({
  subParcel: z.string().nullable(),
  agreementSigned: z.boolean().nullable(),
  fullSignature: z.boolean().nullable(),
  signatureConfidence: z.number().min(0).max(100).nullable(),
  signatureStatus: z.enum(["signed", "unsigned", "unclear"]).nullable(),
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

type OCRData = z.infer<typeof OCRSchema>;

type LegacyOCRData = {
  block: string | null;
  parcel: string | null;
  subParcel: string | null;
  street: string | null;
  floor: string | null;
  area: string | null;
  agreementSigned: boolean | null;
  fullSignature: boolean | null;
  fullName: string | null;
  idNumber: string | null;
  sharedPropertyShare: string | null;
  propertyShareRatio: string | null;
  phone: string | null;
  email: string | null;
  ownershipType: string | null;
  relativeShare: string | null;
  deedNumber: string | null;
  attachments: string | null;
  contactPerson: string | null;
  mortgage: string | null;
  registryNotes: string | null;
  birthDate: string | null;
  signingDate: string | null;
  signingAttorney: string | null;
  signatureNotes: string | null;
  livesInProperty: boolean | null;
  hasDisability: boolean | null;
  signatureConfidence?: number | null;
  signatureStatus?: string | null;
};

type OpenAIResponsePayload = {
  output_text?: string;
  output?: Array<{ content?: Array<{ type?: string; text?: string }> }>;
};

type AnthropicResponsePayload = {
  content?: Array<{ type?: string; text?: string }>;
};

const OCR_PROMPT = `Read this Hebrew urban-renewal owner form, especially “נספח ב' - מצגי הבעלים”.
Extract EVERY visible value that belongs to these project columns.
Extract the property details once, and extract EVERY apartment owner separately.

Target Excel columns, in this exact meaning:
1. מס”ד / תת חלקה = unit serial/sub parcel
2. הסכם חתום = whether agreement is signed
3. חתימה מלאה = whether all required owners signed
4. שם מלא
5. ת.ז
6. החלק ברכוש המשותף
7. תאריך חתימה על הסכם
8. חלקו ברכוש המשותף
9. מספר טלפון
10. Email
11. סוג בעלות
12. החלק היחסי
13. קומה
14. שטח
15. מספר שטר
16. הצמדות
17. איש קשר
18. משכנתה
19. הערות בנסח
20. תאריך לידה
21. מתגוררים בדירה?
22. נכות?
23. הערות לחתימה
24. עו”ד מחתים

SIGNATURE DETECTION - זיהוי חתימות (הכי קריטי):
- חפש סימני דיו, קווי עט, או חתימות ממשיות ליד שם כל בעלים בנפרד.
- בדוק כל בעלים בנפרד - אל תפספס חתימות גם אם הן מרוחקות מהשם.
- אם יש כמה בעלים (בעל ואישה, שניים, שלושה) - עבור על כל אחד בנפרד וחפש את החתימה שלו ספציפית.
- signatureStatus: “signed” = חתימת דיו גלויה, “unsigned” = אין חתימה/תיבת סימון בלבד, “unclear” = סימנים לא ברורים
- signatureConfidence: 0-100 ציון ביטחון לזיהוי החתימה
  * 90-100: חתימה ברורה בדיו
  * 70-89: סימני חתימה גלויים אך אולי דהויה או חלקית
  * 50-69: סימנים כלשהם שיכולים להיות חתימה
  * 0-49: אין חתימה ברורה
- agreementSigned: true רק אם signatureStatus הוא “signed” AND confidence >= 70
- agreementSigned: false אם signatureStatus הוא “unsigned” OR confidence < 70
- אל תנחש על סמך תיבת סימון בלבד - חפש סימני דיו ממשיים של חתימה.
- שם מודפס או ראשי תיבות ללא סימני חתימה = unsigned
- שורת חתימה ריקה ללא סימנים = unsigned
- חתימה יכולה להופיע מימין או משמאל לשם - בדוק את כל האזור שליד כל שם בעלים.

Important owner handling:
- If the form contains husband and wife, return TWO owners - each with their own signature check.
- If a field contains two names such as “חדד אליהו / חדד בת אל”, split them into two owners.
- fullName must be the visible Hebrew owner name when Hebrew is present.
- Never use an email username as fullName.
- If there are multiple ID numbers, match each ID to the closest owner name AND the nearest label.
- Never merge two people into one fullName.
- Do not guess by number shape alone. Use the Hebrew label and table column.
- idNumber: take ONLY from cells/labels ת.ז, תעודת זהות, מספר זהות, מס׳ זהות, זיהוי, ID.
- phone: take ONLY from cells/labels טלפון, נייד, סלולרי, פלאפון.
- If a phone-looking number appears near ת.ז, it is still idNumber.
- If an ID-looking number appears near טלפון, it is still phone.
- Do not move an ID to phone or phone to ID because it “looks like” the other type.
- Israeli ID numbers may be 8 or 9 digits. Normalize to 9 digits only after reading the ת.ז field.
- Phone numbers may appear without leading 0 due OCR. Keep them in phone only if the nearby label is phone/mobile.
- Use owner details only, not attorney, witness, developer or company details.
- Return dates as YYYY-MM-DD.
- Return null when a field is missing or unclear.
- Extract all available background fields: מתגוררים בדירה, נכות, משכנתה, הערות בנסח, סוג בעלות, תאריך לידה.
- Extract all available property fields: גוש, חלקה, מס”ד / תת חלקה, רחוב, קומה, שטח, החלק ברכוש המשותף, חלקו ברכוש המשותף, החלק היחסי, מספר שטר, הצמדות, איש קשר.
- Extract all available signing fields: הסכם חתום, חתימה מלאה, תאריך חתימה על הסכם, עו”ד מחתים, הערות לחתימה.

Signing business rules:
- agreementSigned must be true only for an owner whose personal signature ink is visible.
- If an owner is listed but did not sign, agreementSigned must be false.
- fullSignature for a unit is true only when every listed owner for that same unit signed.
- If even one listed owner did not sign, fullSignature must be false for every owner in that unit.
- Do not count a unit as fully signed just because one spouse/owner signed.

Return JSON only, no markdown:
{
  “block”: string|null,
  “parcel”: string|null,
  “subParcel”: string|null,
  “street”: string|null,
  “floor”: string|null,
  “area”: string|null,
  “owners”: [
    {
      “subParcel”: string|null,
      “agreementSigned”: boolean|null,
      “fullSignature”: boolean|null,
      “signatureStatus”: “signed”|”unsigned”|”unclear”|null,
      “signatureConfidence”: number (0-100)|null,
      “fullName”: string|null,
      “idNumber”: string|null,
      “sharedPropertyShare”: string|null,
      “signingDate”: string|null,
      “propertyShareRatio”: string|null,
      “phone”: string|null,
      “email”: string|null,
      “ownershipType”: string|null,
      “relativeShare”: string|null,
      “floor”: string|null,
      “area”: string|null,
      “deedNumber”: string|null,
      “attachments”: string|null,
      “contactPerson”: string|null,
      “mortgage”: string|null,
      “registryNotes”: string|null,
      “birthDate”: string|null,
      “livesInProperty”: boolean|null,
      “hasDisability”: boolean|null,
      “signingAttorney”: string|null,
      “signatureNotes”: string|null
    }
  ]
}`;

export default async function handler(request: Request) {
  if (request.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return Response.json({ error: "file is required" }, { status: 400 });
    }

    if (file.size === 0 || file.size > 15 * 1024 * 1024) {
      return Response.json(
        { error: "File must be smaller than 15 MB" },
        { status: 413 },
      );
    }

    const anthropicApiKey = process.env.ANTHROPIC_API_KEY ?? "";
    const openAIApiKey = process.env.OPENAI_API_KEY ?? process.env.liban ?? "";

    if (anthropicApiKey) {
      try {
        const extracted = await extractWithClaude(file, anthropicApiKey);
        return Response.json(toResponsePayload(extracted));
      } catch (error) {
        console.error("Claude OCR failed", error);

        if (!openAIApiKey) {
          return Response.json(
            { error: "Claude OCR failed. Check the Anthropic API key or billing." },
            { status: 502 },
          );
        }
      }
    }

    if (!openAIApiKey) {
      return Response.json(
        { error: "Missing OCR API key. Add ANTHROPIC_API_KEY or OPENAI_API_KEY." },
        { status: 500 },
      );
    }

    const extracted = await extractWithOpenAI(file, openAIApiKey);
    return Response.json(toResponsePayload(extracted));
  } catch (error) {
    console.error("OCR route failed", error);
    return Response.json({ error: "OCR service failed" }, { status: 502 });
  }
}

async function extractWithClaude(file: File, apiKey: string) {
  const base64 = arrayBufferToBase64(await file.arrayBuffer());
  const isPdf =
    file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");

  const documentBlock = buildClaudeDocumentBlock(base64, isPdf, file.type);

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "anthropic-beta": "pdfs-2024-09-25",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-6",
      max_tokens: 1800,
      temperature: 0,
      system:
        "You are a precise Hebrew OCR extraction engine. Return valid JSON only.",
      messages: [
        {
          role: "user",
          content: [
            documentBlock,
            {
              type: "text",
              text: OCR_PROMPT,
            },
          ],
        },
      ],
    }),
  });

  if (!response.ok) {
    const detail = await response.text();
    console.error("Anthropic OCR failed", response.status, detail);
    throw new Error("Anthropic OCR failed");
  }

  const payload = (await response.json()) as AnthropicResponsePayload;
  const outputText = payload.content?.find((item) => item.type === "text")?.text;

  if (!outputText) {
    throw new Error("Claude returned no text");
  }

  const firstPass = parseOcrOutput(outputText);

  // הרצת אימות ת.ז/טלפון ואימות חתימות במקביל - חוסכת ~50% זמן
  const [withIdentifiers, withSignatures] = await Promise.all([
    verifyIdentifiersWithClaude(firstPass, base64, isPdf, file.type, apiKey),
    verifySignaturesWithClaude(firstPass, buildFileFromBase64(base64, isPdf, file.type, file.name), apiKey),
  ]);

  return mergeParallelVerifications(firstPass, withIdentifiers, withSignatures);
}

function buildFileFromBase64(base64: string, isPdf: boolean, fileType: string, fileName: string): File {
  const mimeType = isPdf ? "application/pdf" : (fileType || "image/jpeg");
  const byteChars = atob(base64);
  const bytes = new Uint8Array(byteChars.length);
  for (let i = 0; i < byteChars.length; i++) bytes[i] = byteChars.charCodeAt(i);
  return new File([bytes], fileName, { type: mimeType });
}

function mergeParallelVerifications(
  _firstPass: OCRData,
  withIdentifiers: OCRData,
  withSignatures: OCRData,
): OCRData {
  // מזג: נתוני הזיהוי (ת.ז / טלפון) מהpass של ה-identifiers,
  // נתוני החתימות מהpass של ה-signatures
  return {
    ...withIdentifiers,
    owners: withIdentifiers.owners.map((owner, idx) => {
      const sigOwner = withSignatures.owners[idx];
      if (!sigOwner) return owner;
      return {
        ...owner,
        signatureStatus: sigOwner.signatureStatus,
        signatureConfidence: sigOwner.signatureConfidence,
        agreementSigned: sigOwner.agreementSigned,
        fullSignature: sigOwner.fullSignature,
        signatureNotes: sigOwner.signatureNotes,
        signingDate: sigOwner.signingDate ?? owner.signingDate,
        signingAttorney: sigOwner.signingAttorney ?? owner.signingAttorney,
      };
    }),
  };
}

function buildClaudeDocumentBlock(base64: string, isPdf: boolean, fileType: string) {
  return isPdf
    ? {
        type: "document",
        source: {
          type: "base64",
          media_type: "application/pdf",
          data: base64,
        },
      }
    : {
        type: "image",
        source: {
          type: "base64",
          media_type: fileType || "image/jpeg",
          data: base64,
        },
      };
}

async function verifySignaturesWithClaude(
  extracted: OCRData,
  file: File,
  apiKey: string,
) {
  try {
    const base64 = arrayBufferToBase64(await file.arrayBuffer());
    const isPdf =
      file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");

    const documentBlock = buildClaudeDocumentBlock(base64, isPdf, file.type);

    const ownersList = extracted.owners
      .map(
        (owner, idx) =>
          `${idx + 1}. ${owner.fullName || "(No name)"} - ID: ${owner.idNumber || "N/A"}`,
      )
      .join("\n");

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
        "anthropic-beta": "pdfs-2024-09-25",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "claude-opus-4-8",
        max_tokens: 2000,
        system:
          "You are a signature verification expert. Analyze document signatures with extreme precision. Return valid JSON only.",
        messages: [
          {
            role: "user",
            content: [
              documentBlock,
              {
                type: "text",
                text: `אמת חתימות לכל בעלים בנפרד. זה קריטי - עליך לזהות:
1. מי חתם בפועל (חפש חתימת דיו ממשית)
2. מי רשום אך לא חתם
3. רמת ביטחון לכל אחד (0-100)

רשימת הבעלים שחולצו:
${ownersList}

עבור כל בעלים ברשימה לעיל, בדוק את המסמך בנפרד:
- חפש את שמו של הבעלים במסמך
- בדוק את אזור החתימה שמימין ומשמאל לשמו
- האם יש סימני דיו/עט ממשיים? (לא רק שם מודפס, תיבת סימון, או שורה ריקה)
- חתימה ברורה = ביטחון 90-100
- חתימה דהויה/חלקית = ביטחון 70-89
- סימנים לא ברורים = ביטחון 50-69
- אין סימנים = ביטחון 0-49

חשוב: אל תפספס חתימות - גם אם הן מרוחקות מהשם, בדוק את כל שורת הבעלים.
אם יש בעל ואישה - בדוק כל אחד בנפרד, אל תסיק שהשני חתם רק כי הראשון חתם.

החזר JSON עם אימות חתימה לכל בעלים לפי אותו סדר:
{
  "owners": [
    {
      "fullName": string,
      "idNumber": string,
      "ownerIndex": number (0-based index matching the list above),
      "signatureStatus": "signed" | "unsigned" | "unclear",
      "signatureConfidence": number (0-100),
      "reason": string (הסבר קצר בעברית)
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
      console.error(
        "Signature verification failed",
        response.status,
        await response.text(),
      );
      return extracted;
    }

    const payload = (await response.json()) as AnthropicResponsePayload;
    const outputText = payload.content?.find((item) => item.type === "text")?.text;

    if (!outputText) return extracted;

    const verified = parseSignatureVerification(outputText);
    return mergeSignatureVerification(extracted, verified);
  } catch (error) {
    console.error("Signature verification error", error);
    return extracted;
  }
}

function parseSignatureVerification(text: string) {
  try {
    const json = JSON.parse(extractJson(text));
    return json.owners || [];
  } catch (error) {
    console.error("Failed to parse signature verification", error);
    return [];
  }
}

function mergeSignatureVerification(
  extracted: OCRData,
  verified: Array<{
    fullName?: string;
    idNumber?: string;
    ownerIndex?: number;
    signatureStatus?: string;
    signatureConfidence?: number;
    reason?: string;
  }>,
): OCRData {
  const owners = extracted.owners.map((owner, idx) => {
    // נסה למצוא התאמה לפי שם, ת.ז, או אינדקס (לפי סדר)
    const match =
      verified.find(
        (v) =>
          (v.fullName && owner.fullName && owner.fullName === v.fullName) ||
          (v.idNumber && owner.idNumber && owner.idNumber === v.idNumber),
      ) ??
      verified.find((v) => v.ownerIndex === idx) ??
      (verified.length === extracted.owners.length ? verified[idx] : undefined);

    if (!match) {
      return owner;
    }

    const status = match.signatureStatus as
      | "signed"
      | "unsigned"
      | "unclear"
      | null;
    const confidence = match.signatureConfidence ?? null;

    const agreed =
      status === "signed" && confidence !== null && confidence >= 70
        ? true
        : status === "unsigned" || confidence === null || confidence < 70
          ? false
          : owner.agreementSigned;

    // הוסף הערה בעברית בלבד - ללא טקסט אנגלי
    const hebrewNote = match.reason
      ? `[אומת: ${match.reason}]`
      : null;

    return {
      ...owner,
      signatureStatus: status,
      signatureConfidence: confidence,
      agreementSigned: agreed,
      signatureNotes: [owner.signatureNotes, hebrewNote]
        .filter(Boolean)
        .join(" "),
    };
  });

  return {
    ...extracted,
    owners,
  };
}

async function verifyIdentifiersWithClaude(
  extracted: OCRData,
  base64: string,
  isPdf: boolean,
  fileType: string,
  apiKey: string,
) {
  const documentBlock = buildClaudeDocumentBlock(base64, isPdf, fileType);
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "anthropic-beta": "pdfs-2024-09-25",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "claude-opus-4-8",
      max_tokens: 1800,
      system:
        "You verify Hebrew OCR table extraction. Return valid JSON only.",
      messages: [
        {
          role: "user",
          content: [
            documentBlock,
            {
              type: "text",
              text: `Verify and correct this extracted JSON against the original document.

Focus especially on columns:
- ת.ז
- מספר טלפון
- Read every digit carefully from the original image/PDF. Do not shorten mobile phone numbers.
- If a phone is a mobile number, it should usually have 10 digits and start with 05.
- If you see a 9-digit mobile-like value starting with 05, re-check the image because one digit may be missing.

The Excel/table column meanings are fixed:
- ת.ז is the Israeli ID column.
- מספר טלפון is the phone column.

Important RTL instruction:
Hebrew tables are right-to-left. Do not swap neighboring columns because of visual direction.
Read the value under the exact header. If the value appears under ת.ז, put it in idNumber. If the value appears under מספר טלפון, put it in phone.

Known common OCR error to avoid:
Do not move phone-looking values into idNumber unless they are visually under ת.ז.
Do not move ID-looking values into phone unless they are visually under מספר טלפון.

Keep all other extracted fields unless the document clearly corrects them.
Return the same JSON shape as provided, with owners array.

Current extracted JSON:
${JSON.stringify(extracted)}`,
            },
          ],
        },
      ],
    }),
  });

  if (!response.ok) {
    const detail = await response.text();
    console.error("Anthropic OCR verification failed", response.status, detail);
    return extracted;
  }

  const payload = (await response.json()) as AnthropicResponsePayload;
  const outputText = payload.content?.find((item) => item.type === "text")?.text;

  if (!outputText) return extracted;

  try {
    return parseOcrOutput(outputText);
  } catch (error) {
    console.error("Anthropic OCR verification parse failed", error);
    return extracted;
  }
}

async function extractWithOpenAI(file: File, apiKey: string) {
  let uploadedFileId: string | null = null;

  try {
    const isPdf =
      file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");

    const documentContent = isPdf
      ? await uploadPdfForOpenAI(file, apiKey).then((fileId) => {
          uploadedFileId = fileId;
          return { type: "input_file", file_id: fileId };
        })
      : await imageContentForOpenAI(file);

    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4.1-mini",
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
            name: "tenant_form_multi_owner",
            strict: true,
            schema: {
              type: "object",
              additionalProperties: false,
              properties: {
                block: nullableString(),
                parcel: nullableString(),
                subParcel: nullableString(),
                street: nullableString(),
                floor: nullableString(),
                area: nullableString(),
                owners: {
                  type: "array",
                  minItems: 1,
                  items: {
                    type: "object",
                    additionalProperties: false,
                    properties: {
                      subParcel: nullableString(),
                      agreementSigned: { type: ["boolean", "null"] },
                      fullSignature: { type: ["boolean", "null"] },
                      signatureStatus: { type: ["string", "null"], enum: ["signed", "unsigned", "unclear", null] },
                      signatureConfidence: { type: ["integer", "null"], minimum: 0, maximum: 100 },
                      fullName: nullableString(),
                      idNumber: nullableString(),
                      sharedPropertyShare: nullableString(),
                      signingDate: nullableString(),
                      propertyShareRatio: nullableString(),
                      phone: nullableString(),
                      email: nullableString(),
                      ownershipType: nullableString(),
                      relativeShare: nullableString(),
                      floor: nullableString(),
                      area: nullableString(),
                      deedNumber: nullableString(),
                      attachments: nullableString(),
                      contactPerson: nullableString(),
                      mortgage: nullableString(),
                      registryNotes: nullableString(),
                      birthDate: nullableString(),
                      livesInProperty: { type: ["boolean", "null"] },
                      hasDisability: { type: ["boolean", "null"] },
                      signatureNotes: nullableString(),
                      signingAttorney: nullableString(),
                    },
                    required: [
                      "subParcel",
                      "agreementSigned",
                      "fullSignature",
                      "signatureStatus",
                      "signatureConfidence",
                      "fullName",
                      "idNumber",
                      "sharedPropertyShare",
                      "signingDate",
                      "propertyShareRatio",
                      "phone",
                      "email",
                      "ownershipType",
                      "relativeShare",
                      "floor",
                      "area",
                      "deedNumber",
                      "attachments",
                      "contactPerson",
                      "mortgage",
                      "registryNotes",
                      "birthDate",
                      "livesInProperty",
                      "hasDisability",
                      "signatureNotes",
                      "signingAttorney",
                    ],
                  },
                },
              },
              required: [
                "block",
                "parcel",
                "subParcel",
                "street",
                "floor",
                "area",
                "owners",
              ],
            },
          },
        },
      }),
    });

    if (!response.ok) {
      const detail = await response.text();
      console.error("OpenAI OCR failed", response.status, detail);
      throw new Error("OpenAI OCR failed");
    }

    const payload = (await response.json()) as OpenAIResponsePayload;
    const outputText =
      payload.output_text ??
      payload.output
        ?.flatMap((item) => item.content ?? [])
        .find((item) => item.type === "output_text")?.text;

    if (!outputText) {
      throw new Error("OpenAI returned no text");
    }

    return parseOcrOutput(outputText);
  } finally {
    if (uploadedFileId) {
      void deleteOpenAIFile(uploadedFileId, apiKey);
    }
  }
}

function parseOcrOutput(text: string): OCRData {
  const parsed = JSON.parse(extractJson(text)) as OCRData | LegacyOCRData;

  if ("owners" in parsed) {
    return OCRSchema.parse(parsed);
  }

  const legacy = parsed as LegacyOCRData;
  return OCRSchema.parse({
    block: legacy.block,
    parcel: legacy.parcel,
    subParcel: legacy.subParcel,
    street: legacy.street,
    floor: legacy.floor,
    area: legacy.area,
    owners: [
      {
        subParcel: legacy.subParcel,
        agreementSigned: legacy.agreementSigned,
        fullSignature: legacy.fullSignature,
        signatureStatus: legacy.signatureStatus ?? null,
        signatureConfidence: legacy.signatureConfidence ?? null,
        fullName: legacy.fullName,
        idNumber: legacy.idNumber,
        sharedPropertyShare: legacy.sharedPropertyShare,
        signingDate: legacy.signingDate,
        propertyShareRatio: legacy.propertyShareRatio,
        phone: legacy.phone,
        email: legacy.email,
        ownershipType: legacy.ownershipType,
        relativeShare: legacy.relativeShare,
        floor: legacy.floor,
        area: legacy.area,
        deedNumber: legacy.deedNumber,
        attachments: legacy.attachments,
        contactPerson: legacy.contactPerson,
        mortgage: legacy.mortgage,
        registryNotes: legacy.registryNotes,
        birthDate: legacy.birthDate,
        livesInProperty: legacy.livesInProperty,
        hasDisability: legacy.hasDisability,
        signingAttorney: legacy.signingAttorney,
        signatureNotes: legacy.signatureNotes,
      },
    ],
  });
}

function toResponsePayload(extracted: OCRData) {
  const owners = extracted.owners.map((owner) => {
    const corrected = correctOwnerFromNotes(owner);
    const withIdentifierFix = fixSwappedIdAndPhone(corrected);

    return {
      ...withIdentifierFix,
      idNumber: normalizeId(withIdentifierFix.idNumber),
      phone: normalizePhone(withIdentifierFix.phone),
    };
  });

  const firstOwner = owners[0];

  return {
    data: {
      ...extracted,
      owners,
      fullName: firstOwner?.fullName ?? null,
      idNumber: firstOwner?.idNumber ?? null,
      phone: firstOwner?.phone ?? null,
      email: firstOwner?.email ?? null,
      signingDate: firstOwner?.signingDate ?? null,
      signingAttorney: firstOwner?.signingAttorney ?? null,
      signatureNotes: firstOwner?.signatureNotes ?? null,
      livesInProperty: firstOwner?.livesInProperty ?? null,
      hasDisability: firstOwner?.hasDisability ?? null,
    },
  };
}

function correctOwnerFromNotes(owner: z.infer<typeof OwnerSchema>) {
  const notes = owner.signatureNotes ?? "";
  const identityFromNotes = findNumberAfterLabel(notes, [
    "מספר זיהוי",
    "תעודת זהות",
    "ת.ז",
    "זהות",
  ]);
  const phoneFromNotes = findNumberAfterLabel(notes, [
    "טלפון",
    "נייד",
    "סלולרי",
    "פלאפון",
  ]);

  return {
    ...owner,
    idNumber: identityFromNotes ?? owner.idNumber,
    phone: phoneFromNotes ?? owner.phone,
  };
}

function fixSwappedIdAndPhone(owner: z.infer<typeof OwnerSchema>) {
  const idDigits = owner.idNumber?.replace(/\D/g, "") ?? "";
  const phoneDigits = owner.phone?.replace(/\D/g, "") ?? "";

  const idLooksLikeMobilePhone = /^05\d{7,8}$/.test(idDigits);
  const phoneLooksLikeIsraeliId =
    /^\d{9}$/.test(phoneDigits) && !/^05/.test(phoneDigits);

  if (idLooksLikeMobilePhone && phoneLooksLikeIsraeliId) {
    return {
      ...owner,
      idNumber: phoneDigits,
      phone: idDigits,
      signatureNotes: [owner.signatureNotes, "תוקן אוטומטית: ת.ז וטלפון הוחלפו לפי מבנה הטבלה"]
        .filter(Boolean)
        .join(" | "),
    };
  }

  return owner;
}

function findNumberAfterLabel(text: string, labels: string[]) {
  for (const label of labels) {
    const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const match = text.match(new RegExp(`${escaped}[^0-9]{0,20}(\\d[\\d\\s-]{6,14}\\d)`));
    const digits = match?.[1]?.replace(/\D/g, "");

    if (digits && digits.length >= 7 && digits.length <= 11) {
      return digits;
    }
  }

  return null;
}

function normalizeId(value: string | null) {
  const digits = value?.replace(/\D/g, "") ?? "";

  if (!digits) return null;
  if (digits.length > 9) return digits.slice(-9);

  return digits.padStart(9, "0");
}

function normalizePhone(value: string | null) {
  const digits = value?.replace(/\D/g, "") ?? "";

  if (!digits) return null;
  if (digits.length === 9 && /^[23489]/.test(digits)) return `0${digits}`;

  return digits;
}

function nullableString() {
  return { type: ["string", "null"] };
}

async function uploadPdfForOpenAI(file: File, apiKey: string) {
  const uploadFormData = new FormData();
  uploadFormData.append("purpose", "user_data");
  uploadFormData.append("file", file, safeFilename(file.name || "tenant-form.pdf"));

  const response = await fetch("https://api.openai.com/v1/files", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}` },
    body: uploadFormData,
  });

  if (!response.ok) {
    const detail = await response.text();
    console.error("OpenAI file upload failed", response.status, detail);
    throw new Error("OpenAI file upload failed");
  }

  const payload = (await response.json()) as { id?: string };
  if (!payload.id) {
    throw new Error("OpenAI file upload returned no file id");
  }

  return payload.id;
}

async function imageContentForOpenAI(file: File) {
  const base64 = arrayBufferToBase64(await file.arrayBuffer());
  const mimeType = file.type || "image/jpeg";

  return {
    type: "input_image",
    image_url: `data:${mimeType};base64,${base64}`,
    detail: "high",
  };
}

async function deleteOpenAIFile(fileId: string, apiKey: string) {
  try {
    await fetch(`https://api.openai.com/v1/files/${fileId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${apiKey}` },
    });
  } catch (error) {
    console.warn("OpenAI file cleanup failed", error);
  }
}

function extractJson(text: string) {
  const trimmed = text.trim();

  if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
    return trimmed;
  }

  const match = trimmed.match(/\{[\s\S]*\}/);
  if (!match) {
    throw new Error("No JSON object found in OCR response");
  }

  return match[0];
}

function safeFilename(filename: string) {
  return (
    filename
      .replace(/[^\p{L}\p{N}._ -]/gu, "")
      .trim()
      .slice(0, 120) || "tenant-form.pdf"
  );
}

function arrayBufferToBase64(buffer: ArrayBuffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";

  for (let index = 0; index < bytes.length; index += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
  }

  return btoa(binary);
}
