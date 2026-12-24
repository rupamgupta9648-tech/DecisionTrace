import React, { useState } from 'react';
import { Sun, Moon, Monitor, RotateCcw, Trash2 } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { useToast } from '../context/ToastContext';
import { Button } from '../components/ui/Button';

export function SettingsPage() {
  const { preference, setPreference } = useTheme();
  const { user, updateProfile } = useAuth();
  const {
    workspaceName,
    preferences,
    hasSampleData,
    updateWorkspaceName,
    updatePreferences,
    clearSampleData,
    loadSampleData,
  } = useWorkspace();
  const { toast } = useToast();

  const [name, setName] = useState(user?.name || '');
  const [role, setRole] = useState(user?.role || '');
  const [wsName, setWsName] = useState(workspaceName);

  const handleSaveProfile = (e) => {
    e.preventDefault();
    updateProfile({ name, role });
    toast({ title: 'Profile updated' });
  };

  const handleSaveWorkspace = (e) => {
    e.preventDefault();
    updateWorkspaceName(wsName);
    toast({ title: 'Workspace settings saved' });
  };

  const themeOptions = [
    { value: 'light', label: 'Light', icon: Sun, desc: 'Warm editorial alabaster surface' },
    { value: 'dark', label: 'Dark', icon: Moon, desc: 'Muted charcoal with soft lavender accent' },
    { value: 'system', label: 'System', icon: Monitor, desc: 'Matches your operating system' },
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div>
        <h2 className="text-2xl font-semibold tracking-[-0.025em] text-ink">Settings</h2>
        <p className="mt-1 text-sm text-ink-secondary">
          Manage your profile, workspace, appearance, and review preferences.
        </p>
      </div>

      {/* Appearance */}
      <section className="space-y-4 rounded-xl border border-line bg-surface p-5 sm:p-6">
        <div>
          <h3 className="text-sm font-semibold text-ink">Appearance</h3>
          <p className="mt-0.5 text-xs text-ink-secondary">
            Your theme preference is saved and persists across page refreshes.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {themeOptions.map(({ value, label, icon: Icon, desc }) => {
            const selected = preference === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => {
                  setPreference(value);
                  toast({ title: `Theme set to ${label}`, variant: 'info', duration: 2200 });
                }}
                className={`flex flex-col items-start rounded-lg border p-3.5 text-left transition-colors ${
                  selected
                    ? 'border-accent bg-accent-soft/60'
                    : 'border-line bg-canvas/50 hover:border-line-strong hover:bg-surface-hover/60'
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${selected ? 'text-accent' : 'text-ink-secondary'}`}
                  strokeWidth={1.75}
                />
                <span className="mt-2.5 text-sm font-medium text-ink">{label}</span>
                <span className="mt-0.5 text-[11px] leading-snug text-ink-muted">{desc}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Profile */}
      <section className="space-y-4 rounded-xl border border-line bg-surface p-5 sm:p-6">
        <div>
          <h3 className="text-sm font-semibold text-ink">Profile</h3>
          <p className="mt-0.5 text-xs text-ink-secondary">
            Update how your name and role appear across decisions and activity logs.
          </p>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="set-name" className="mb-1.5 block text-xs font-medium text-ink-secondary">
                Full name
              </label>
              <input
                id="set-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-9 w-full rounded-lg border border-line bg-canvas/50 px-3 text-sm text-ink focus:border-accent focus:bg-surface focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="set-role" className="mb-1.5 block text-xs font-medium text-ink-secondary">
                Role
              </label>
              <input
                id="set-role"
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="h-9 w-full rounded-lg border border-line bg-canvas/50 px-3 text-sm text-ink focus:border-accent focus:bg-surface focus:outline-none"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <Button type="submit" size="sm">
              Save profile
            </Button>
          </div>
        </form>
      </section>

      {/* Workspace */}
      <section className="space-y-4 rounded-xl border border-line bg-surface p-5 sm:p-6">
        <div>
          <h3 className="text-sm font-semibold text-ink">Workspace</h3>
          <p className="mt-0.5 text-xs text-ink-secondary">
            Local preview data is stored directly in your browser.
          </p>
        </div>

        <form onSubmit={handleSaveWorkspace} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label htmlFor="set-ws" className="mb-1.5 block text-xs font-medium text-ink-secondary">
              Workspace name
            </label>
            <input
              id="set-ws"
              type="text"
              value={wsName}
              onChange={(e) => setWsName(e.target.value)}
              className="h-9 w-full rounded-lg border border-line bg-canvas/50 px-3 text-sm text-ink focus:border-accent focus:bg-surface focus:outline-none"
            />
          </div>
          <Button type="submit" size="sm" className="h-9">
            Update name
          </Button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <div>
            <p className="text-xs font-medium text-ink">Sample data</p>
            <p className="text-xs text-ink-muted">
              {hasSampleData
                ? 'Demo meetings and decisions are currently loaded.'
                : 'Sample data has been removed from this workspace.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {hasSampleData ? (
              <Button
                variant="danger"
                size="sm"
                onClick={() => {
                  clearSampleData();
                  toast({ title: 'Sample data cleared', variant: 'info' });
                }}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear sample data
              </Button>
            ) : (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  loadSampleData();
                  toast({ title: 'Sample data restored', variant: 'info' });
                }}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Restore sample data
              </Button>
            )}
          </div>
        </div>
      </section>

      {/* Preferences */}
      <section className="space-y-4 rounded-xl border border-line bg-surface p-5 sm:p-6">
        <h3 className="text-sm font-semibold text-ink">Preferences</h3>

        <div className="divide-y divide-line">
          <label className="flex cursor-pointer items-center justify-between gap-4 py-3 first:pt-0">
            <div>
              <p className="text-sm font-medium text-ink">Require review before saving</p>
              <p className="text-xs text-ink-secondary">
                Always open AI-extracted drafts for human editing before publishing.
              </p>
            </div>
            <input
              type="checkbox"
              checked={Boolean(preferences?.requireReviewBeforeSave)}
              onChange={(e) =>
                updatePreferences({ requireReviewBeforeSave: e.target.checked })
              }
              className="h-4 w-4 accent-[var(--accent)]"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between gap-4 py-3 last:pb-0">
            <div>
              <p className="text-sm font-medium text-ink">Show source confidence labels</p>
              <p className="text-xs text-ink-secondary">
                Display Explicitly stated / AI inference tags on decision detail headers.
              </p>
            </div>
            <input
              type="checkbox"
              checked={Boolean(preferences?.showConfidenceLabels)}
              onChange={(e) =>
                updatePreferences({ showConfidenceLabels: e.target.checked })
              }
              className="h-4 w-4 accent-[var(--accent)]"
            />
          </label>
        </div>
      </section>
    </div>
  );
}
