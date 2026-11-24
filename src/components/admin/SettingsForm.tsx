"use client";

import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useState, useTransition, type ReactNode } from "react";
import { saveSettingsAction } from "@/app/admin/actions";
import { Panel, adminInput, adminPrimary } from "@/components/admin/ui";
import { toast } from "@/components/ui/Toaster";
import { cn } from "@/lib/utils";
import type { PlatformSettings } from "@/types/platform";

function Toggle({ label, hint, checked, onChange, disabled, danger }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean; danger?: boolean }) {
  return (
    <label className={cn("flex items-start justify-between gap-4 rounded-2xl bg-white/[0.04] p-3", disabled && "opacity-60")}>
      <span>
        <span className="block text-sm font-semibold text-white">{label}</span>
        {hint ? <span className="block text-xs text-white/50">{hint}</span> : null}
      </span>
      <input type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className={cn("mt-1 size-5 shrink-0", danger ? "accent-red-500" : "accent-violet-500")} />
    </label>
  );
}

const F = ({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) => (
  <label className="block">
    <span className="mb-1 block text-xs font-medium text-white/60">{label}</span>
    {children}
    {hint ? <span className="mt-1 block text-xs text-white/40">{hint}</span> : null}
  </label>
);

/** Platform settings. Super admins edit; other admins see them read-only. Every save is audited with what changed. */
export function SettingsForm({ settings, canEdit, aiProvider, payments }: { settings: PlatformSettings; canEdit: boolean; aiProvider: string | null; payments?: { mode: string; stripe: boolean; safepay: boolean; ready: boolean } }) {
  const router = useRouter();
  const [s, setS] = useState(settings);
  const [pending, start] = useTransition();
  const [section, setSection] = useState<string | null>(null);
  const set = <K extends keyof PlatformSettings>(key: K, value: PlatformSettings[K]) => setS((v) => ({ ...v, [key]: value }));

  const save = (name: string, keys: (keyof PlatformSettings)[]) => {
    setSection(name);
    start(async () => {
      const result = await saveSettingsAction(Object.fromEntries(keys.map((k) => [k, s[k]])) as Partial<PlatformSettings>);
      setSection(null);
      if (result.ok) {
        toast.success(result.message ?? "Saved.");
        router.refresh();
      } else toast.error(result.message ?? "Couldn't save.");
    });
  };
  const SaveButton = ({ name, keys }: { name: string; keys: (keyof PlatformSettings)[] }) =>
    canEdit ? (
      <button type="button" onClick={() => save(name, keys)} disabled={pending} className={`${adminPrimary} mt-4`}>
        {pending && section === name ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
        Save {name}
      </button>
    ) : null;

  return (
    <div className="grid gap-6 xl:grid-cols-2">
      {!canEdit ? <p className="xl:col-span-2 rounded-2xl bg-white/[0.04] p-3 text-sm text-white/60">Read-only: only super admins can change platform settings.</p> : null}

      <Panel title="Branding" description="Your app's name, tagline, support email and logo across the whole site." id="branding">
        <fieldset disabled={!canEdit} className="grid gap-3 sm:grid-cols-2">
          <F label="App name">
            <input value={s.app_name} onChange={(e) => set("app_name", e.target.value)} maxLength={60} className={adminInput} />
          </F>
          <F label="Short name">
            <input value={s.short_name} onChange={(e) => set("short_name", e.target.value)} maxLength={30} className={adminInput} />
          </F>
          <div className="sm:col-span-2">
            <F label="Tagline">
              <input value={s.tagline} onChange={(e) => set("tagline", e.target.value)} maxLength={120} className={adminInput} />
            </F>
          </div>
          <F label="Support email">
            <input type="email" value={s.support_email} onChange={(e) => set("support_email", e.target.value)} className={adminInput} />
          </F>
          <F label="Logo image (optional)" hint="An https:// link or a file in /public, e.g. /logo.svg">
            <input value={s.logo_url ?? ""} onChange={(e) => set("logo_url", e.target.value)} placeholder="/logo.svg" className={adminInput} />
          </F>
        </fieldset>
        <SaveButton name="Branding" keys={["app_name", "short_name", "tagline", "support_email", "logo_url"]} />
      </Panel>

      <Panel title="Maintenance mode" description="Shows a maintenance page to everyone except admins. Use it during big updates." id="maintenance">
        <fieldset disabled={!canEdit} className="space-y-3">
          <Toggle label="Maintenance mode" hint={s.maintenance_mode ? "ON — visitors see the maintenance page" : "Off"} checked={s.maintenance_mode} onChange={(v) => set("maintenance_mode", v)} danger />
          <F label="Message for visitors">
            <textarea value={s.maintenance_message} onChange={(e) => set("maintenance_message", e.target.value)} rows={3} maxLength={300} className={`${adminInput} h-auto py-2`} />
          </F>
        </fieldset>
        <SaveButton name="Maintenance" keys={["maintenance_mode", "maintenance_message"]} />
      </Panel>

      <Panel title="Platform notification" description="A banner shown across the site (users can close it)." id="announcement">
        <fieldset disabled={!canEdit} className="space-y-3">
          <Toggle label="Show the banner" checked={s.announcement_active} onChange={(v) => set("announcement_active", v)} />
          <F label="Message">
            <input value={s.announcement_text} onChange={(e) => set("announcement_text", e.target.value)} maxLength={200} placeholder="e.g. 6 new templates just landed!" className={adminInput} />
          </F>
          <div className="grid gap-3 sm:grid-cols-2">
            <F label="Style">
              <select value={s.announcement_tone} onChange={(e) => set("announcement_tone", e.target.value as PlatformSettings["announcement_tone"])} className={adminInput}>
                <option value="info">Info</option>
                <option value="success">Good news</option>
                <option value="warning">Warning</option>
              </select>
            </F>
            <F label="Link (optional)">
              <input value={s.announcement_link} onChange={(e) => set("announcement_link", e.target.value)} placeholder="/templates" className={adminInput} />
            </F>
          </div>
        </fieldset>
        <SaveButton name="Notification" keys={["announcement_active", "announcement_text", "announcement_tone", "announcement_link"]} />
      </Panel>

      <Panel title="AI configuration" description="The API key stays in the server's environment variables — it is never stored in the database or shown here." id="ai-config">
        <fieldset disabled={!canEdit} className="space-y-3">
          <p className="rounded-2xl bg-white/[0.04] p-3 text-sm text-white/65">Provider: {aiProvider ?? "not configured (set AI_PROVIDER and AI_API_KEY on the server)"}</p>
          <Toggle label="AI tools on" hint="Turn off to stop all AI requests immediately (e.g. if costs spike)." checked={s.ai_enabled} onChange={(v) => set("ai_enabled", v)} />
          <F label="Model override (optional)" hint="Leave empty to use AI_MODEL or the provider's default.">
            <input value={s.ai_model_override} onChange={(e) => set("ai_model_override", e.target.value)} maxLength={80} placeholder="e.g. claude-haiku-5-5" className={adminInput} />
          </F>
          <div className="grid gap-3 sm:grid-cols-2">
            <F label="Input price per 1M tokens (USD)" hint="From your provider's pricing page">
              <input type="number" min={0} step="0.0001" value={s.ai_input_cost_per_million} onChange={(e) => set("ai_input_cost_per_million", Number(e.target.value))} className={adminInput} />
            </F>
            <F label="Output price per 1M tokens (USD)">
              <input type="number" min={0} step="0.0001" value={s.ai_output_cost_per_million} onChange={(e) => set("ai_output_cost_per_million", Number(e.target.value))} className={adminInput} />
            </F>
          </div>
          <F label="Flag unusual usage at (AI requests per user per 24 hours)">
            <input type="number" min={1} value={s.ai_alert_daily_requests} onChange={(e) => set("ai_alert_daily_requests", Number(e.target.value))} className={adminInput} />
          </F>
          <p className="text-xs text-white/45">Plans (which AI tools each plan gets, CVs, downloads and prices) are edited in Subscriptions → Plans. There are no AI credits or daily limits.</p>
        </fieldset>
        <SaveButton name="AI Settings" keys={["ai_enabled", "ai_model_override", "ai_input_cost_per_million", "ai_output_cost_per_million", "ai_alert_daily_requests"]} />
      </Panel>
      <Panel title="Payments & invoices" description="Gateway keys stay in the server's environment variables. These details are printed on every invoice." id="billing">
        {payments ? (
          <ul className="mb-3 space-y-1 rounded-2xl bg-white/[0.04] p-3 text-sm text-white/70">
            <li>Mode: <span className="font-semibold text-white">{payments.mode === "live" ? "Live (real payments)" : "Test (sandbox, no real money)"}</span></li>
            <li>Stripe (USD): {payments.stripe ? "connected" : "not connected — set STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET"}</li>
            <li>Safepay (PKR): {payments.safepay ? "connected" : "not connected — set SAFEPAY_API_KEY, SAFEPAY_SECRET_KEY and SAFEPAY_WEBHOOK_SECRET"}</li>
            {!payments.ready ? <li className="text-amber-300">SUPABASE_SERVICE_ROLE_KEY is missing — payments can't be recorded.</li> : null}
          </ul>
        ) : null}
        <fieldset disabled={!canEdit} className="grid gap-3 sm:grid-cols-2">
          <F label="Business name (on invoices)">
            <input value={s.business_name} onChange={(e) => set("business_name", e.target.value)} maxLength={120} className={adminInput} />
          </F>
          <F label="Tax / NTN number (optional)">
            <input value={s.business_tax_id} onChange={(e) => set("business_tax_id", e.target.value)} maxLength={60} className={adminInput} />
          </F>
          <div className="sm:col-span-2">
            <F label="Business address (optional)">
              <textarea value={s.business_address} onChange={(e) => set("business_address", e.target.value)} rows={2} maxLength={300} className={`${adminInput} h-auto py-2`} />
            </F>
          </div>
          <div className="sm:col-span-2">
            <F label="Invoice footer">
              <input value={s.invoice_footer} onChange={(e) => set("invoice_footer", e.target.value)} maxLength={300} className={adminInput} />
            </F>
          </div>
          <F label="PKR per 1 USD (revenue reports only)" hint="Customers always pay the plan's own PKR price.">
            <input type="number" min={1} step="0.01" value={s.usd_pkr_rate} onChange={(e) => set("usd_pkr_rate", Number(e.target.value))} className={adminInput} />
          </F>
          <F label="Remind before a plan ends (days)" hint="Shown to Safepay customers, who renew by paying again.">
            <input type="number" min={0} max={60} value={s.renewal_reminder_days} onChange={(e) => set("renewal_reminder_days", Number(e.target.value))} className={adminInput} />
          </F>
          <F label="Grace period after a failed card renewal (days)" hint="The plan stays on while Stripe retries the card.">
            <input type="number" min={0} max={30} value={s.past_due_grace_days} onChange={(e) => set("past_due_grace_days", Number(e.target.value))} className={adminInput} />
          </F>
        </fieldset>
        <SaveButton name="Billing" keys={["business_name", "business_address", "business_tax_id", "invoice_footer", "usd_pkr_rate", "renewal_reminder_days", "past_due_grace_days"]} />
      </Panel>

      <Panel title="Manual payments (JazzCash / Easypaisa / bank)" description="Shown on the checkout page. The customer pays you directly and sends the screenshot on WhatsApp. Then open Admin → Users, find them and change their plan." id="manual-payments">
        <fieldset disabled={!canEdit} className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Toggle label="Accept manual payments" hint={s.manual_payments_enabled ? "ON — customers see your account details at checkout" : "Off"} checked={s.manual_payments_enabled} onChange={(v) => set("manual_payments_enabled", v)} />
          </div>
          <F label="Method name" hint="e.g. JazzCash, Easypaisa or Bank transfer">
            <input value={s.manual_method} onChange={(e) => set("manual_method", e.target.value)} maxLength={40} className={adminInput} />
          </F>
          <F label="Account number" hint="Shown publicly to customers">
            <input value={s.manual_account_number} onChange={(e) => set("manual_account_number", e.target.value)} maxLength={40} inputMode="tel" className={adminInput} />
          </F>
          <F label="Account name">
            <input value={s.manual_account_name} onChange={(e) => set("manual_account_name", e.target.value)} maxLength={80} className={adminInput} />
          </F>
          <F label="WhatsApp number for screenshots" hint="e.g. 03001234567">
            <input value={s.manual_whatsapp} onChange={(e) => set("manual_whatsapp", e.target.value)} maxLength={20} inputMode="tel" className={adminInput} />
          </F>
          <div className="sm:col-span-2">
            <F label="Extra instructions (optional)">
              <textarea value={s.manual_instructions} onChange={(e) => set("manual_instructions", e.target.value)} rows={2} maxLength={400} placeholder="e.g. Your plan is switched on within a few hours." className={`${adminInput} h-auto py-2`} />
            </F>
          </div>
        </fieldset>
        <SaveButton name="Manual payments" keys={["manual_payments_enabled", "manual_method", "manual_account_number", "manual_account_name", "manual_whatsapp", "manual_instructions"]} />
      </Panel>
    </div>
  );
}
