"use client";

import { Lock, Mail, Moon, Sun } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Checkbox, Field, Input, Select, Switch, Textarea } from "@/components/ui/Input";
import { cn } from "@/lib/utils";

/** Same components rendered in a light or dark theme scope — the dark theme foundation in action. */
export function ThemePlayground() {
  const [dark, setDark] = useState(false);
  const [notify, setNotify] = useState(true);
  const [loading, setLoading] = useState(false);

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-ink-soft">Theme preview</p>
        <div className="inline-flex rounded-full bg-white p-1 shadow-card ring-1 ring-ink/8">
          {[
            { key: false, label: "Light", icon: Sun },
            { key: true, label: "Dark", icon: Moon },
          ].map(({ key, label, icon: Icon }) => (
            <button
              key={label}
              type="button"
              aria-pressed={dark === key}
              onClick={() => setDark(key)}
              className={cn("flex min-h-10 items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition", dark === key ? "bg-ink text-white" : "text-ink-soft")}
            >
              <Icon className="size-4" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
      </div>

      <div data-theme={dark ? "dark" : "light"} className={cn("rounded-4xl p-4 transition-colors duration-500 sm:p-6", dark ? "bg-night" : "bg-mist")}>
        <Card padding="lg" className="mx-auto max-w-xl">
          <h3 className="type-h3 text-fg">Account settings</h3>
          <p className="type-body mt-1 text-fg-muted">Form controls from the design system.</p>
          <div className="mt-6 space-y-4">
            <Field id="ds-email" label="Email" hint="We never share your email.">
              <Input id="ds-email" type="email" placeholder="you@example.com" icon={<Mail className="size-5" />} />
            </Field>
            <Field id="ds-password" label="Password" error="Use at least 8 characters.">
              <Input id="ds-password" type="password" defaultValue="short" invalid icon={<Lock className="size-5" />} />
            </Field>
            <Field id="ds-role" label="Target role">
              <Select id="ds-role" defaultValue="design">
                <option value="design">Product Designer</option>
                <option value="engineering">Software Engineer</option>
                <option value="marketing">Marketing Manager</option>
              </Select>
            </Field>
            <Field id="ds-bio" label="Short bio">
              <Textarea id="ds-bio" rows={3} defaultValue="Designer who loves clear, accessible products." />
            </Field>
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-fg">Email notifications</span>
              <Switch checked={notify} onChange={setNotify} label="Email notifications" />
            </div>
            <Checkbox label="Remember me on this device" defaultChecked />
            <div className="flex flex-col gap-2 pt-2 sm:flex-row">
              <Button
                loading={loading}
                onClick={() => {
                  setLoading(true);
                  window.setTimeout(() => setLoading(false), 1200);
                }}
              >
                {loading ? "Saving…" : "Save changes"}
              </Button>
              <Button variant={dark ? "outline-light" : "outline"}>Cancel</Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
