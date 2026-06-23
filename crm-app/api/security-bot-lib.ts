type Severity = "none" | "low" | "medium" | "high" | "critical";

type Finding = {
  findingId: string;
  source: string;
  category: "credential_exposure" | "pii_exposure";
  secretType: "api_key" | "password" | "pii_email";
  lineNumber: number;
  lineText: string;
  matchText: string;
  confidence: number;
};

type ThreatAssessment = {
  finding: Finding;
  severity: Severity;
  confidence: number;
  rationale: string;
  approved: boolean;
  falsePositiveReason?: string;
};

type PatchProposal = {
  attempt: number;
  targetKey: string;
  fixedContent: string;
  summary: string;
  remediationKind: "content_redaction";
  patchMetadata: Record<string, unknown>;
};

type ReviewResult = {
  approved: boolean;
  feedback: string[];
  qualityScore: number;
};

type DeploymentResult = {
  deployed: boolean;
  rolledBack: boolean;
  healthcheckPassed: boolean;
  healthcheckDetails: string;
};

type ScanTarget = {
  key: string;
  content: string;
};

type WorkflowResult = {
  findingId: string;
  status: "deployed" | "rolled_back" | "blocked_by_qa";
  severity: Severity;
  attempts: Array<{
    attempt: number;
    proposalSummary: string;
    patchMetadata: Record<string, unknown>;
    reviewApproved: boolean;
    reviewFeedback: string[];
    qualityScore: number;
  }>;
  deployment: null | {
    deployed: boolean;
    rolledBack: boolean;
    healthcheckPassed: boolean;
    healthcheckDetails: string;
  };
};

export type SecurityBotReport = {
  startedAt: string;
  completedAt: string;
  scanTargets: string[];
  findings: Array<Record<string, unknown>>;
  assessments: Array<Record<string, unknown>>;
  workflows: WorkflowResult[];
  remediatedArtifacts: Record<string, string>;
};

const API_KEY_PATTERN = /(sk_live_[A-Za-z0-9]{12,})/g;
const PASSWORD_PATTERN = /(password\s*[=:]\s*['"]?[^\s'",]+)/gi;
const EMAIL_PATTERN = /([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})/g;

function nowIso(): string {
  return new Date().toISOString();
}

class SecurityScannerAgent {
  readonly role = "Security Scanner Agent";
  readonly goal = "Scans website artifacts and detects live sensitive leaks in near real time.";

  scan(targets: ScanTarget[]): Finding[] {
    const findings: Finding[] = [];
    let findingIndex = 1;

    for (const target of targets) {
      const lines = target.content.split(/\r?\n/);
      lines.forEach((line, lineIndex) => {
        const patterns = [
          { regex: new RegExp(API_KEY_PATTERN), secretType: "api_key", category: "credential_exposure", confidence: 0.99 },
          { regex: new RegExp(PASSWORD_PATTERN), secretType: "password", category: "credential_exposure", confidence: 0.88 },
          { regex: new RegExp(EMAIL_PATTERN), secretType: "pii_email", category: "pii_exposure", confidence: 0.8 },
        ] as const;

        for (const pattern of patterns) {
          const matches = line.matchAll(pattern.regex);
          for (const match of matches) {
            findings.push({
              findingId: `F-${String(findingIndex).padStart(4, "0")}`,
              source: target.key,
              category: pattern.category,
              secretType: pattern.secretType,
              lineNumber: lineIndex + 1,
              lineText: line,
              matchText: match[1] ?? match[0],
              confidence: pattern.confidence,
            });
            findingIndex += 1;
          }
        }
      });
    }

    return findings;
  }
}

class ThreatAnalystAgent {
  readonly role = "Threat Analyst Agent";
  readonly goal = "Validates scanner hits, suppresses false positives, and ranks severity.";

  validate(findings: Finding[]): ThreatAssessment[] {
    return findings.map((finding) => {
      const lower = finding.lineText.toLowerCase();
      if (lower.includes("example") || lower.includes("placeholder")) {
        return {
          finding,
          severity: "none",
          confidence: 0.2,
          rationale: "Matched an example-like string rather than a likely production leak.",
          approved: false,
          falsePositiveReason: "Example or placeholder content.",
        };
      }

      return {
        finding,
        severity: finding.secretType === "api_key" ? "critical" : "high",
        confidence: Math.max(finding.confidence, 0.9),
        rationale:
          finding.secretType === "api_key"
            ? "Live-style API credential appears in a public-facing artifact."
            : "Sensitive user or credential data appears in a public-facing artifact.",
        approved: true,
      };
    });
  }
}

class RemediationCodeAgent {
  readonly role = "Remediation Code Agent";
  readonly goal = "Creates targeted remediations quickly and adapts based on QA feedback.";

  createPatch(
    assessment: ThreatAssessment,
    currentContent: string,
    feedback: string[],
    attempt: number,
  ): PatchProposal {
    const lines = currentContent.split(/\r?\n/);
    const lineIndex = Math.max(0, assessment.finding.lineNumber - 1);
    const line = lines[lineIndex] ?? "";

    if (attempt === 1) {
      const brokenLine = line.replace(assessment.finding.matchText, "[REDACTED");
      lines[lineIndex] = brokenLine;
      return {
        attempt,
        targetKey: assessment.finding.source,
        fixedContent: lines.join("\n"),
        summary: "Redacted the exposed value in the public artifact.",
        remediationKind: "content_redaction",
        patchMetadata: {
          feedbackAddressed: feedback,
          deliberateFlaw: "unbalanced bracket to exercise QA veto",
        },
      };
    }

    const replacement =
      assessment.finding.secretType === "api_key" ? "[REDACTED_API_KEY]" : "[REDACTED_SENSITIVE_VALUE]";
    lines[lineIndex] = line.replace(assessment.finding.matchText, replacement);

    return {
      attempt,
      targetKey: assessment.finding.source,
      fixedContent: lines.join("\n"),
      summary: "Redacted the leaked value and preserved artifact structure.",
      remediationKind: "content_redaction",
      patchMetadata: {
        feedbackAddressed: feedback,
      },
    };
  }
}

class CodeReviewQAAgent {
  readonly role = "Code Review & QA Agent";
  readonly goal = "Blocks flawed remediations and only permits safe deployable changes.";

  review(proposal: PatchProposal): ReviewResult {
    const feedback: string[] = [];
    let qualityScore = 100;

    if ((proposal.fixedContent.match(/\[/g) ?? []).length !== (proposal.fixedContent.match(/\]/g) ?? []).length) {
      feedback.push("Patch leaves unbalanced brackets and can break parsers or downstream tooling.");
      qualityScore -= 50;
    }

    if (new RegExp(API_KEY_PATTERN).test(proposal.fixedContent)) {
      feedback.push("Live API key is still present after the proposed remediation.");
      qualityScore -= 40;
    }

    if (!proposal.fixedContent.includes("REDACTED")) {
      feedback.push("Patch does not replace the leaked value with a traceable safe marker.");
      qualityScore -= 15;
    }

    return {
      approved: feedback.length === 0,
      feedback: feedback.length === 0 ? ["Patch passed security and regression review."] : feedback,
      qualityScore: Math.max(0, qualityScore),
    };
  }
}

class DeploymentRollbackAgent {
  readonly role = "Deployment & Rollback Agent";
  readonly goal = "Deploys approved fixes safely, validates health, and rolls back on failure.";

  deploy(proposal: PatchProposal, artifacts: Record<string, string>): DeploymentResult {
    const previous = artifacts[proposal.targetKey];
    artifacts[proposal.targetKey] = proposal.fixedContent;

    const healthcheck = this.healthCheck(artifacts[proposal.targetKey] ?? "");
    if (!healthcheck.ok) {
      artifacts[proposal.targetKey] = previous;
      return {
        deployed: false,
        rolledBack: true,
        healthcheckPassed: false,
        healthcheckDetails: healthcheck.message,
      };
    }

    return {
      deployed: true,
      rolledBack: false,
      healthcheckPassed: true,
      healthcheckDetails: healthcheck.message,
    };
  }

  private healthCheck(content: string): { ok: boolean; message: string } {
    if (new RegExp(API_KEY_PATTERN).test(content)) {
      return { ok: false, message: "Health check failed: leaked API key still exists after deployment." };
    }
    if ((content.match(/\[/g) ?? []).length !== (content.match(/\]/g) ?? []).length) {
      return { ok: false, message: "Health check failed: artifact structure looks malformed after remediation." };
    }
    if (!content.includes("[REDACTED_API_KEY]") && !content.includes("[REDACTED_SENSITIVE_VALUE]")) {
      return { ok: false, message: "Health check failed: expected remediation marker is missing." };
    }
    return { ok: true, message: "Health check passed: secret removed and structure remains stable." };
  }
}

export class SecurityBotOrchestrator {
  private readonly scanner = new SecurityScannerAgent();
  private readonly analyst = new ThreatAnalystAgent();
  private readonly fixer = new RemediationCodeAgent();
  private readonly reviewer = new CodeReviewQAAgent();
  private readonly deployer = new DeploymentRollbackAgent();

  run(targets: ScanTarget[]): SecurityBotReport {
    const artifacts = Object.fromEntries(targets.map((target) => [target.key, target.content]));
    const findings = this.scanner.scan(targets);
    const assessments = this.analyst.validate(findings);
    const workflows: WorkflowResult[] = [];

    for (const assessment of assessments) {
      if (!assessment.approved) {
        continue;
      }
      workflows.push(this.processAssessment(assessment, artifacts));
    }

    return {
      startedAt: nowIso(),
      completedAt: nowIso(),
      scanTargets: targets.map((target) => target.key),
      findings: findings.map((finding) => ({ ...finding })),
      assessments: assessments.map((assessment) => ({
        findingId: assessment.finding.findingId,
        approved: assessment.approved,
        severity: assessment.severity,
        confidence: assessment.confidence,
        rationale: assessment.rationale,
        falsePositiveReason: assessment.falsePositiveReason,
      })),
      workflows,
      remediatedArtifacts: artifacts,
    };
  }

  private processAssessment(
    assessment: ThreatAssessment,
    artifacts: Record<string, string>,
  ): WorkflowResult {
    const attempts: WorkflowResult["attempts"] = [];
    let feedback: string[] = [];

    for (let attempt = 1; attempt <= 3; attempt += 1) {
      const currentContent = artifacts[assessment.finding.source] ?? "";
      const proposal = this.fixer.createPatch(assessment, currentContent, feedback, attempt);
      const review = this.reviewer.review(proposal);

      attempts.push({
        attempt,
        proposalSummary: proposal.summary,
        patchMetadata: proposal.patchMetadata,
        reviewApproved: review.approved,
        reviewFeedback: review.feedback,
        qualityScore: review.qualityScore,
      });

      if (!review.approved) {
        feedback = review.feedback;
        continue;
      }

      const deployment = this.deployer.deploy(proposal, artifacts);
      return {
        findingId: assessment.finding.findingId,
        status: deployment.deployed ? "deployed" : "rolled_back",
        severity: assessment.severity,
        attempts,
        deployment: {
          deployed: deployment.deployed,
          rolledBack: deployment.rolledBack,
          healthcheckPassed: deployment.healthcheckPassed,
          healthcheckDetails: deployment.healthcheckDetails,
        },
      };
    }

    return {
      findingId: assessment.finding.findingId,
      status: "blocked_by_qa",
      severity: assessment.severity,
      attempts,
      deployment: null,
    };
  }
}

export function buildDemoTargets(): ScanTarget[] {
  return [
    {
      key: "public_logs/app.log",
      content:
        "{'timestamp':'2026-06-24T09:00:00Z','level':'INFO','event':'payment webhook debug','provider_key':'sk_live_1234567890ABCD','message':'temporary diagnostics enabled'}",
    },
    {
      key: "api/health.txt",
      content: "ok",
    },
  ];
}

