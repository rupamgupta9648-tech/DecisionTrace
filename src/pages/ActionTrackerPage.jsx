import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, CheckSquare, ArrowUpRight, Pencil, Check, X } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { useToast } from '../context/ToastContext';
import { Button } from '../components/ui/Button';
import { StatusBadge } from '../components/ui/StatusBadge';
import { EmptyState } from '../components/ui/EmptyState';
import { formatShortDate } from '../utils/formatters';

export function ActionTrackerPage() {
  const { actions, decisions, meetings, updateAction, addAction } = useWorkspace();
  const { toast } = useToast();

  const [statusFilter, setStatusFilter] = useState('all');
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState({ title: '', owner: '', dueDate: '' });

  const [showAdd, setShowAdd] = useState(false);
  const [creating, setCreating] = useState(false);
  const [taskRequestKey, setTaskRequestKey] = useState(() => crypto.randomUUID());
  const [formError, setFormError] = useState('');
  const [newTask, setNewTask] = useState({
    title: '',
    owner: '',
    dueDate: new Date().toISOString().slice(0, 10),
    decisionId: '',
  });

  const filtered = useMemo(() => {
    return actions.filter((a) => statusFilter === 'all' || a.status === statusFilter);
  }, [actions, statusFilter]);

  const startEdit = (action) => {
    setEditingId(action.id);
    setEditDraft({
      title: action.title,
      owner: action.owner,
      dueDate: action.dueDate,
    });
  };

  const saveEdit = async (id) => {
    if (!editDraft.title.trim()) return;
    try {
      await updateAction(id, {
        title: editDraft.title.trim(),
        owner: editDraft.owner.trim() || 'Unassigned',
        dueDate: editDraft.dueDate,
      });
      setEditingId(null);
      toast({ title: 'Action item updated' });
    } catch (error) {
      toast({ title: 'Task update failed', description: error.message, variant: 'error' });
    }
  };

  const handleStatusChange = async (id, status) => {
    try {
      await updateAction(id, { status });
      toast({ title: 'Status updated', description: `Task marked as ${status}.`, variant: 'info' });
    } catch (error) {
      toast({ title: 'Status update failed', description: error.message, variant: 'error' });
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newTask.title.trim()) {
      setFormError('Enter a task name.');
      return;
    }
    const dec = decisions.find((d) => d.id === newTask.decisionId);
    const mtg = dec ? meetings.find((m) => m.id === dec.meetingId) : null;

    setCreating(true);
    try {
      await addAction({
        title: newTask.title,
        owner: newTask.owner || 'Unassigned',
        dueDate: newTask.dueDate,
        decisionId: dec?.id || null,
        meetingId: mtg?.id || null,
        meetingTitle: mtg?.title || 'Manual entry',
        status: 'To do',
        idempotencyKey: taskRequestKey,
      });

      setNewTask({
        title: '',
        owner: '',
        dueDate: new Date().toISOString().slice(0, 10),
        decisionId: '',
      });
      setShowAdd(false);
      setFormError('');
      setTaskRequestKey(crypto.randomUUID());
      toast({ title: 'Action item added' });
    } catch (error) {
      setFormError(error.message);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-[-0.025em] text-ink">Action Tracker</h2>
        </div>
        <Button
          onClick={() => {
            setShowAdd((p) => !p);
            setFormError('');
          }}
        >
          <Plus className="h-4 w-4" />
          New task
        </Button>
      </div>

      {/* Add task inline drawer */}
      {showAdd && (
        <form
          onSubmit={handleCreate}
          className="grid gap-3 border border-line bg-surface p-4 sm:grid-cols-12 sm:items-end"
        >
          {formError && (
            <p id="new-action-error" role="alert" className="text-xs text-danger sm:col-span-12">
              {formError}
            </p>
          )}
          <div className="sm:col-span-5">
            <label htmlFor="new-action-title" className="mb-1 block text-xs font-medium text-ink-secondary">Task</label>
            <input
              id="new-action-title"
              type="text"
              value={newTask.title}
              onChange={(e) => {
                setNewTask((p) => ({ ...p, title: e.target.value }));
                setFormError('');
              }}
              placeholder="Describe the follow-up..."
              aria-invalid={Boolean(formError)}
              aria-describedby={formError ? 'new-action-error' : undefined}
              className="h-9 w-full rounded-md border border-line bg-canvas/50 px-3 text-sm text-ink focus:border-accent focus:bg-surface focus:outline-none"
            />
          </div>
          <div className="sm:col-span-3">
            <label htmlFor="new-action-owner" className="mb-1 block text-xs font-medium text-ink-secondary">Assigned to</label>
            <input
              id="new-action-owner"
              type="text"
              value={newTask.owner}
              onChange={(e) => setNewTask((p) => ({ ...p, owner: e.target.value }))}
              placeholder="Owner name"
              className="h-9 w-full rounded-md border border-line bg-canvas/50 px-3 text-sm text-ink focus:border-accent focus:bg-surface focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="new-action-date" className="mb-1 block text-xs font-medium text-ink-secondary">Due date</label>
            <input
              id="new-action-date"
              type="date"
              value={newTask.dueDate}
              onChange={(e) => setNewTask((p) => ({ ...p, dueDate: e.target.value }))}
              className="h-9 w-full rounded-md border border-line bg-canvas/50 px-2 text-xs text-ink focus:border-accent focus:bg-surface focus:outline-none"
            />
          </div>
          <div className="flex gap-2 sm:col-span-2">
            <Button type="submit" size="sm" className="h-9 flex-1" loading={creating}>
              Add
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="h-9 px-2.5"
              onClick={() => setShowAdd(false)}
              aria-label="Cancel new task"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          {decisions.length > 0 && (
            <div className="sm:col-span-6">
              <label className="mb-1 block text-xs font-medium text-ink-secondary">
                Link to decision (optional)
              </label>
              <select
                value={newTask.decisionId}
                onChange={(e) => setNewTask((p) => ({ ...p, decisionId: e.target.value }))}
                className="h-9 w-full rounded-lg border border-line bg-canvas/50 px-3 text-xs text-ink focus:border-accent focus:bg-surface focus:outline-none"
              >
                <option value="">None</option>
                {decisions.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.title}
                  </option>
                ))}
              </select>
            </div>
          )}
        </form>
      )}

      {/* Filter tabs */}
      <div className="flex flex-wrap items-center gap-1.5">
        {['all', 'To do', 'In progress', 'Completed'].map((st) => {
          const active = statusFilter === st;
          const count =
            st === 'all' ? actions.length : actions.filter((a) => a.status === st).length;
          return (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? 'bg-accent-soft text-accent'
                  : 'text-ink-secondary hover:bg-surface-hover hover:text-ink'
              }`}
            >
              <span>{st === 'all' ? 'All tasks' : st}</span>
              <span className="tabular-nums text-[11px] opacity-75">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Table on desktop, readable stacked list on mobile */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="No tasks in this view"
          description="Try switching the status filter or add a new follow-up task."
        />
      ) : (
        <div className="overflow-hidden border-y border-line bg-surface">
          {/* Desktop header */}
          <div className="hidden grid-cols-12 gap-4 border-b border-line bg-surface-subtle/60 px-5 py-2.5 text-[11px] font-medium uppercase tracking-[0.05em] text-ink-muted md:grid">
            <span className="col-span-4">Task</span>
            <span className="col-span-2">Assigned to</span>
            <span className="col-span-3">Related meeting</span>
            <span className="col-span-1">Due</span>
            <span className="col-span-2 text-right">Status</span>
          </div>

          <div className="divide-y divide-line">
            {filtered.map((a) => {
              const isEditing = editingId === a.id;
              return (
                <div
                  key={a.id}
                  className="px-4 py-3.5 transition-colors hover:bg-surface-hover/40 md:grid md:grid-cols-12 md:items-center md:gap-4 md:px-5"
                >
                  {isEditing ? (
                    <div className="flex flex-col gap-3 md:col-span-12 md:flex-row md:items-center">
                      <input
                        type="text"
                        value={editDraft.title}
                        onChange={(e) => setEditDraft((p) => ({ ...p, title: e.target.value }))}
                        className="h-9 flex-1 rounded-lg border border-line bg-canvas px-3 text-sm text-ink focus:border-accent focus:outline-none"
                      />
                      <input
                        type="text"
                        value={editDraft.owner}
                        onChange={(e) => setEditDraft((p) => ({ ...p, owner: e.target.value }))}
                        placeholder="Owner"
                        className="h-9 w-full rounded-lg border border-line bg-canvas px-3 text-xs text-ink focus:border-accent focus:outline-none md:w-40"
                      />
                      <input
                        type="date"
                        value={editDraft.dueDate}
                        onChange={(e) => setEditDraft((p) => ({ ...p, dueDate: e.target.value }))}
                        className="h-9 w-full rounded-lg border border-line bg-canvas px-2 text-xs text-ink focus:border-accent focus:outline-none md:w-36"
                      />
                      <div className="flex items-center gap-1.5">
                        <Button size="sm" onClick={() => saveEdit(a.id)}>
                          <Check className="h-3.5 w-3.5" />
                          Save
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}>
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <>
                      {/* Task */}
                      <div className="space-y-1 md:col-span-4">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-medium text-ink">{a.title}</p>
                          <button
                            type="button"
                            onClick={() => startEdit(a)}
                            aria-label={`Edit ${a.title}`}
                            className="shrink-0 rounded p-1 text-ink-muted hover:bg-surface-hover hover:text-ink md:hidden"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        {a.decisionId && (
                          <Link
                            to={`/app/decisions/${a.decisionId}`}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-accent hover:underline underline-offset-2"
                          >
                            View related decision
                            <ArrowUpRight className="h-3 w-3" />
                          </Link>
                        )}
                      </div>

                      {/* Mobile meta */}
                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3 md:contents">
                        <div className="text-xs text-ink-secondary md:col-span-2 md:text-sm">
                          <span className="md:hidden text-ink-muted">Owner: </span>
                          {a.owner}
                        </div>

                        <div className="hidden truncate text-xs text-ink-secondary md:col-span-3 md:block">
                          {a.meetingTitle || '—'}
                        </div>

                        <div className="text-xs tabular-nums text-ink-muted md:col-span-1">
                          {formatShortDate(a.dueDate)}
                        </div>

                        <div className="flex items-center justify-end gap-1.5 md:col-span-2">
                          <StatusSelect
                            value={a.status}
                            onChange={(next) => handleStatusChange(a.id, next)}
                            label={`Status for ${a.title}`}
                          />
                          <button
                            type="button"
                            onClick={() => startEdit(a)}
                            aria-label={`Edit ${a.title}`}
                            className="hidden rounded p-1.5 text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink md:inline-flex"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function StatusSelect({ value, onChange, label }) {
  return (
    <div className="relative inline-flex items-center">
      <StatusBadge status={value} className="pointer-events-none" />
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
        className="absolute inset-0 cursor-pointer opacity-0"
      >
        <option value="To do">To do</option>
        <option value="In progress">In progress</option>
        <option value="Completed">Completed</option>
      </select>
    </div>
  );
}
