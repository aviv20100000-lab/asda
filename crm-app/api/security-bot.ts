import { buildDemoTargets, SecurityBotOrchestrator } from "./security-bot-lib";

export const config = {
  runtime: "nodejs",
};

function isAuthorized(req: { headers: Record<string, string | string[] | undefined> }): boolean {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) {
    return true;
  }

  const authHeader = req.headers.authorization;
  return authHeader === `Bearer ${cronSecret}`;
}

export default async function handler(
  req: {
    method?: string;
    headers: Record<string, string | string[] | undefined>;
  },
  res: {
    status: (code: number) => { json: (body: unknown) => unknown };
  },
) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  if (!isAuthorized(req)) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const orchestrator = new SecurityBotOrchestrator();
  const report = orchestrator.run(buildDemoTargets());

  console.log("security-bot-report", JSON.stringify(report));

  return res.status(200).json({
    ok: true,
    message: "Security bot executed successfully.",
    report,
  });
}
