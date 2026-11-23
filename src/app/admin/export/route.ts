import { NextResponse, type NextRequest } from "next/server";
import { assertAdmin } from "@/lib/admin/auth";
import { getAiReport, getPlanReport, getSeries, listAudit, listPayments, listSubscriptions, listUsers, type Metric } from "@/lib/admin/data";

/**
 * CSV exports for Admin → Analytics / Users / Logs. Admins only (checked here and again by the database).
 *   /admin/export?report=users|subscriptions|payments|plans|ai|growth|audit[&days=30]
 */
export const dynamic = "force-dynamic";

function csv(rows: Record<string, unknown>[]): string {
  if (!rows.length) return "no data\n";
  const headers = Object.keys(rows[0]);
  const cell = (value: unknown) => {
    let text = value === null || value === undefined ? "" : typeof value === "object" ? JSON.stringify(value) : String(value);
    // Stop spreadsheet formula injection (cells starting with = + - @).
    if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  return [headers.join(","), ...rows.map((row) => headers.map((h) => cell(row[h])).join(","))].join("\n") + "\n";
}

async function allPages<T>(load: (page: number) => Promise<{ rows: T[]; total: number }>, perPage: number, max = 10000): Promise<T[]> {
  const out: T[] = [];
  for (let page = 1; out.length < max; page += 1) {
    const { rows, total } = await load(page);
    out.push(...rows);
    if (!rows.length || out.length >= total || rows.length < perPage) break;
  }
  return out;
}

export async function GET(request: NextRequest) {
  const admin = await assertAdmin("support");
  if (!admin) return NextResponse.json({ error: "Not authorized" }, { status: 403 });

  const report = request.nextUrl.searchParams.get("report") ?? "";
  const days = Math.min(365, Math.max(7, Number(request.nextUrl.searchParams.get("days")) || 30));
  let rows: Record<string, unknown>[] = [];

  try {
    switch (report) {
      case "users":
        rows = (await allPages((page) => listUsers({ page }), 25)).map(({ total_count: _t, ...r }) => r);
        break;
      case "subscriptions":
        rows = (await allPages((page) => listSubscriptions("", "", page), 50)).map(({ total_count: _t, ...r }) => r);
        break;
      case "payments":
        rows = (await allPages((page) => listPayments("", page), 50)).map(({ total_count: _t, ...r }) => r);
        break;
      case "plans":
        rows = (await getPlanReport()).plans;
        break;
      case "ai": {
        const ai = await getAiReport(days);
        rows = ai.by_feature.map((f) => ({ period_days: days, ...f }));
        break;
      }
      case "growth": {
        const metrics: Metric[] = ["signups", "active", "resumes", "downloads", "ai", "revenue"];
        const series = await Promise.all(metrics.map((m) => getSeries(m, days)));
        rows = series[0].map((point, i) => Object.fromEntries([["day", point.day], ...metrics.map((m, j) => [m, series[j][i]?.value ?? 0])]));
        break;
      }
      case "audit":
        rows = (await allPages((page) => listAudit({ page }), 50, 5000)).map((r) => ({ ...r, details: JSON.stringify(r.details) }));
        break;
      default:
        return NextResponse.json({ error: "Unknown report" }, { status: 400 });
    }
  } catch {
    return NextResponse.json({ error: "Report failed" }, { status: 500 });
  }

  const name = `${report}-${new Date().toISOString().slice(0, 10)}.csv`;
  return new NextResponse(csv(rows), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${name}"`,
      "cache-control": "no-store",
    },
  });
}
