"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { formatList, formatNumber } from "../lib/format.ts";
import { Button } from "./button.tsx";
import { CheckboxMatrix, type CheckboxMatrixLabels, type CheckboxMatrixValue } from "./checkbox-matrix.tsx";
import { useLocale } from "./locale-provider.tsx";

export interface PermissionRole {
  id: string;
  label: string;
  description?: string;
  /** Has every permission and can't be edited (Owner). */
  locked?: boolean;
  /** Gets everything this other role has: "member". */
  inherits?: string;
}

export interface Permission {
  id: string;
  label: string;
  description?: React.ReactNode;
}

export interface PermissionGroup {
  /** The resource: "Orders", "Billing". */
  id: string;
  label: string;
  description?: React.ReactNode;
  permissions: readonly Permission[];
}

export interface PermissionChange {
  permission: string;
  role: string;
  granted: boolean;
}

export interface PermissionsMatrixProps extends Omit<React.ComponentProps<"div">, "defaultValue"> {
  roles: readonly PermissionRole[];
  groups: readonly PermissionGroup[];
  /** Roles granted per permission id: { "orders.export": ["admin"] }. */
  value?: CheckboxMatrixValue;
  defaultValue?: CheckboxMatrixValue;
  onValueChange?: (value: CheckboxMatrixValue) => void;
  /** The saved state the diff compares against. Default: the first value. */
  savedValue?: CheckboxMatrixValue;
  /** Save the changes. Shown in a review bar with the list of changes. */
  onSave?: (value: CheckboxMatrixValue, changes: readonly PermissionChange[]) => void | Promise<void>;
  onDiscard?: () => void;
  /** Every string, for translation; matrix goes to the CheckboxMatrix. Defaults in defaultPermissionsMatrixLabels. */
  labels?: Partial<PermissionsMatrixLabels>;
}

export interface PermissionsMatrixLabels {
  caption: string;
  corner: string;
  /** A permission named in the review: "Orders: Export". */
  permission: (group: string, permission: string) => string;
  locked: (role: string) => string;
  inherited: (from: string) => string;
  /** `count` arrives formatted in the locale. */
  toReview: (n: number, count: string) => string;
  discard: string;
  discarded: string;
  save: string;
  saved: string;
  /** Shown when onSave throws without a message. */
  error: string;
  /** One review line; `role` is styled, `permissions` a locale list. */
  change: (role: React.ReactNode, granted: boolean, permissions: string) => React.ReactNode;
  /** Passed to the CheckboxMatrix. */
  matrix?: Partial<CheckboxMatrixLabels>;
}

export const defaultPermissionsMatrixLabels: PermissionsMatrixLabels = {
  caption: "Role permissions",
  corner: "Permission",
  permission: (group, permission) => `${group}: ${permission}`,
  locked: (role) => `${role} always has every permission`,
  inherited: (from) => `Inherited from ${from}`,
  toReview: (n, count) => (n === 1 ? "1 change to review" : `${count} changes to review`),
  discard: "Discard",
  discarded: "Changes discarded.",
  save: "Save permissions",
  saved: "Permissions saved.",
  error: "Something went wrong. Try again.",
  change: (role, granted, permissions) => (
    <>
      {role} {granted ? "gains" : "loses"} {permissions}
    </>
  ),
};

/** Every permission a role gets, including what it inherits. */
function grantsOf(value: CheckboxMatrixValue, roles: readonly PermissionRole[], roleId: string, seen = new Set<string>()): Set<string> {
  const out = new Set<string>();
  if (seen.has(roleId)) return out;
  seen.add(roleId);
  for (const [perm, rs] of Object.entries(value)) if (rs.includes(roleId)) out.add(perm);
  const parent = roles.find((r) => r.id === roleId)?.inherits;
  if (parent) for (const p of grantsOf(value, roles, parent, seen)) out.add(p);
  return out;
}

export function diffPermissions(before: CheckboxMatrixValue, after: CheckboxMatrixValue): PermissionChange[] {
  const changes: PermissionChange[] = [];
  for (const permission of new Set([...Object.keys(before), ...Object.keys(after)])) {
    const a = new Set(before[permission] ?? []);
    const b = new Set(after[permission] ?? []);
    for (const role of b) if (!a.has(role)) changes.push({ permission, role, granted: true });
    for (const role of a) if (!b.has(role)) changes.push({ permission, role, granted: false });
  }
  return changes;
}

/**
 * Roles × permissions grouped by resource: locked roles (Owner), inherited
 * grants shown as such, select-all per resource and role, and a review of
 * exactly what changes before saving.
 */
export function PermissionsMatrix({
  roles,
  groups,
  value: valueProp,
  defaultValue = {},
  onValueChange,
  savedValue,
  onSave,
  onDiscard,
  labels: labelsProp,
  className,
  ...props
}: PermissionsMatrixProps) {
  const { locale } = useLocale();
  const l = { ...defaultPermissionsMatrixLabels, ...labelsProp };
  const permissionName = l.permission;
  const [internal, setInternal] = React.useState<CheckboxMatrixValue>(defaultValue);
  const value = valueProp ?? internal;
  const [baseline, setBaseline] = React.useState<CheckboxMatrixValue>(savedValue ?? value);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  // A new saved value from outside becomes the baseline.
  const [syncedSaved, setSyncedSaved] = React.useState(savedValue);
  if (savedValue !== syncedSaved) {
    setSyncedSaved(savedValue);
    if (savedValue) setBaseline(savedValue);
  }

  const permissionLabel = new Map(groups.flatMap((g) => g.permissions.map((p) => [p.id, permissionName(g.label, p.label)] as const)));
  const roleLabel = React.useMemo(() => new Map(roles.map((r) => [r.id, r.label] as const)), [roles]);
  const changes = diffPermissions(baseline, value).filter((c) => !roles.find((r) => r.id === c.role)?.locked);

  const commit = (next: CheckboxMatrixValue) => {
    if (valueProp === undefined) setInternal(next);
    onValueChange?.(next);
  };

  const inheritedFrom = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const role of roles) {
      if (!role.inherits) continue;
      const parentLabel = roleLabel.get(role.inherits) ?? role.inherits;
      for (const p of grantsOf(value, roles, role.inherits)) map.set(`${p}:${role.id}`, parentLabel);
    }
    return map;
  }, [value, roles, roleLabel]);

  return (
    <div data-slot="permissions-matrix" data-dirty={changes.length > 0 || undefined} className={cn("grid gap-4", className)} {...props}>
      <div className="overflow-x-auto">
        <CheckboxMatrix
          caption={l.caption}
          cornerLabel={l.corner}
          labels={l.matrix}
          columnToggles={false}
          columns={roles.map((r) => ({ id: r.id, label: r.label, description: r.description }))}
          groups={groups.map((g) => ({ id: g.id, label: g.label, description: g.description, rows: g.permissions.map((p) => ({ id: p.id, label: p.label, description: p.description })) }))}
          value={Object.fromEntries(
            groups.flatMap((g) => g.permissions).map((p) => [p.id, [...(value[p.id] ?? []), ...roles.filter((r) => r.locked).map((r) => r.id)]]),
          )}
          onValueChange={(next) => {
            const locked = new Set(roles.filter((r) => r.locked).map((r) => r.id));
            commit(Object.fromEntries(Object.entries(next).map(([k, rs]) => [k, rs.filter((r) => !locked.has(r))])));
          }}
          getCell={(perm, role) => {
            const r = roles.find((x) => x.id === role);
            if (r?.locked) return { locked: true, reason: l.locked(r.label) };
            const from = inheritedFrom.get(`${perm}:${role}`);
            if (from && !(value[perm] ?? []).includes(role)) return { inherited: from, reason: l.inherited(from) };
            return undefined;
          }}
        />
      </div>
      {onSave && changes.length > 0 ? (
        <div data-slot="permissions-matrix-review" className="grid animate-snap-in gap-3 rounded-2xl border border-border bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-label" aria-live="polite">
              {l.toReview(changes.length, formatNumber(changes.length, locale))}
            </p>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={saving}
                onClick={() => {
                  setError(null);
                  commit(baseline);
                  onDiscard?.();
                  announce(l.discarded);
                }}
              >
                {l.discard}
              </Button>
              <Button
                type="button"
                size="sm"
                pending={saving}
                onClick={async () => {
                  setSaving(true);
                  setError(null);
                  try {
                    await onSave(value, changes);
                    setBaseline(value);
                    announce(l.saved);
                  } catch (cause) {
                    // The changes stay to review and save again.
                    setError(cause instanceof Error && cause.message ? cause.message : l.error);
                  } finally {
                    setSaving(false);
                  }
                }}
              >
                {l.save}
              </Button>
            </div>
          </div>
          {error ? (
            <p role="alert" data-slot="permissions-matrix-error" className="text-body-sm text-destructive">
              {error}
            </p>
          ) : null}
          <ul className="grid gap-1 text-body-sm">
            {groupChanges(changes).map(({ role, granted, permissions }) => (
              <li key={`${role}-${granted}`} className="flex gap-2">
                <span aria-hidden="true" className={cn("mt-0.5 grid size-4 shrink-0 place-items-center rounded-full font-mono text-caption leading-none", granted ? "bg-success text-success-foreground" : "bg-destructive text-destructive-foreground")}>
                  {granted ? "+" : "−"}
                </span>
                <span className="text-pretty">
                  {l.change(<strong className="font-semibold">{roleLabel.get(role) ?? role}</strong>, granted, formatList(permissions.map((p) => permissionLabel.get(p) ?? p), locale))}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

function groupChanges(changes: readonly PermissionChange[]) {
  const map = new Map<string, { role: string; granted: boolean; permissions: string[] }>();
  for (const c of changes) {
    const key = `${c.role}:${c.granted}`;
    const entry = map.get(key) ?? { role: c.role, granted: c.granted, permissions: [] };
    entry.permissions.push(c.permission);
    map.set(key, entry);
  }
  return [...map.values()];
}
