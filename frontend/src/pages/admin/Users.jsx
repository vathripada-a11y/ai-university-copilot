import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Search, UserRoundPlus, X } from 'lucide-react';
import DataTable from '../../components/DataTable';
import PageHeader from '../../components/PageHeader';
import StatusBadge from '../../components/StatusBadge';
import useDialogFocus from '../../hooks/useDialogFocus';
import { createAdminUser, getAllUsers, setAdminUserActive, updateAdminUserRole } from '../../api/users';
import { useAuth } from '../../context/AuthContext';

const ROLES = ['STUDENT', 'FACULTY', 'ADMIN'];
const initialForm = { name: '', email: '', role: 'STUDENT', password: '' };

export default function Users() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState('');
  const [toast, setToast] = useState('');
  const addDialogRef = useDialogFocus(showAdd, () => {
    if (!saving) setShowAdd(false);
  });

  const loadUsers = async () => {
    setError('');
    try {
      setUsers(await getAllUsers());
    } catch (err) {
      console.error('Failed to load users:', err);
      setError(err.message || 'Users could not be loaded. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timeout = window.setTimeout(() => setToast(''), 3500);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const visibleUsers = useMemo(() => {
    const query = search.trim().toLowerCase();
    return users.filter((item) => {
      const active = item.isActive !== false;
      return (!query || `${item.name} ${item.email}`.toLowerCase().includes(query))
        && (roleFilter === 'ALL' || item.role === roleFilter)
        && (statusFilter === 'ALL' || (statusFilter === 'ACTIVE' ? active : !active));
    });
  }, [users, search, roleFilter, statusFilter]);

  const openAddDialog = () => {
    setForm(initialForm);
    setFormError('');
    setShowAdd(true);
  };

  const handleCreate = async (event) => {
    event.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      await createAdminUser(form);
      await loadUsers();
      setShowAdd(false);
      setToast('User added successfully.');
    } catch (err) {
      setFormError(err.message || 'The user could not be added.');
    } finally {
      setSaving(false);
    }
  };

  const handleRoleChange = async (target, role) => {
    setActionError('');
    setUpdatingId(target.id);
    try {
      await updateAdminUserRole(target.id, role);
      setUsers((current) => current.map((item) => String(item.id) === String(target.id) ? { ...item, role } : item));
      setToast(`Role updated for ${target.name}.`);
    } catch (err) {
      setActionError(err.message || 'The user role could not be updated.');
    } finally {
      setUpdatingId('');
    }
  };

  const handleStatusChange = async (target) => {
    const nextActive = target.isActive === false;
    const action = nextActive ? 'activate' : 'deactivate';
    if (!window.confirm(`Are you sure you want to ${action} ${target.name}'s account?`)) return;
    setActionError('');
    setUpdatingId(target.id);
    try {
      await setAdminUserActive(target.id, nextActive);
      setUsers((current) => current.map((item) => (
        String(item.id) === String(target.id) ? { ...item, isActive: nextActive } : item
      )));
      setToast(`Account ${nextActive ? 'activated' : 'deactivated'}.`);
    } catch (err) {
      setActionError(err.message || 'The account status could not be updated.');
    } finally {
      setUpdatingId('');
    }
  };

  const columns = [
    {
      header: 'User',
      render: (item) => (
        <div className="min-w-40 whitespace-normal">
          <p className="font-semibold text-slate-900">{item.name}</p>
          <p className="text-xs text-slate-500">{item.email}</p>
        </div>
      )
    },
    {
      header: 'Role',
      render: (item) => (
        <select
          aria-label={`Role for ${item.name}`}
          value={item.role}
          disabled={String(updatingId) === String(item.id)}
          onChange={(event) => handleRoleChange(item, event.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-800 disabled:opacity-60"
        >
          {ROLES.map((role) => <option key={role} value={role}>{role[0] + role.slice(1).toLowerCase()}</option>)}
        </select>
      )
    },
    {
      header: 'Status',
      render: (item) => (
        <StatusBadge
          status={item.isActive === false ? 'WARNING' : 'GOOD'}
          label={item.isActive === false ? 'Deactivated' : 'Active'}
        />
      )
    },
    {
      header: 'Action',
      render: (item) => (
        <button
          type="button"
          disabled={String(updatingId) === String(item.id) || String(item.id) === String(currentUser?.id)}
          onClick={() => handleStatusChange(item)}
          title={String(item.id) === String(currentUser?.id) ? 'You cannot deactivate your own account' : undefined}
          className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
            item.isActive === false
              ? 'border-emerald-200 text-emerald-800 hover:bg-emerald-50'
              : 'border-rose-200 text-rose-700 hover:bg-rose-50'
          }`}
        >
          {item.isActive === false ? 'Activate' : 'Deactivate'}
        </button>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="User Management"
        description="Manage portal accounts, roles, and account access."
        action={
          <button type="button" onClick={openAddDialog} className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">
            <Plus className="h-4 w-4" /> Add User
          </button>
        }
      />

      {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
      {actionError && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{actionError}</div>}

      <section className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-3">
        <label className="relative block sm:col-span-1">
          <span className="sr-only">Search users by name or email</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name or email"
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-800"
          />
        </label>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <span>Role</span>
          <select value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)} className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-800">
            <option value="ALL">All roles</option>
            {ROLES.map((role) => <option key={role} value={role}>{role[0] + role.slice(1).toLowerCase()}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <span>Status</span>
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-800">
            <option value="ALL">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="DEACTIVATED">Deactivated</option>
          </select>
        </label>
      </section>

      {!error && (
        <DataTable
          columns={columns}
          data={visibleUsers}
          isLoading={loading}
          emptyMessage={users.length ? 'No users match these filters.' : 'No users have been added.'}
          keyExtractor={(item) => item.id}
        />
      )}

      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setShowAdd(false); }}>
          <section ref={addDialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="add-user-title" className="my-auto max-h-[calc(100vh-2rem)] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-5 shadow-xl sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="add-user-title" className="flex items-center gap-2 text-lg font-bold text-slate-900"><UserRoundPlus className="h-5 w-5 text-blue-900" /> Add user</h2>
                <p className="mt-1 text-sm text-slate-600">Create a new account for the campus portal.</p>
              </div>
              <button type="button" onClick={() => setShowAdd(false)} disabled={saving} aria-label="Close add user dialog" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleCreate} className="mt-5 space-y-4">
              <label className="block text-sm font-medium text-slate-700">Name
                <input data-dialog-autofocus required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-800" />
              </label>
              <label className="block text-sm font-medium text-slate-700">Email
                <input required type="email" value={form.email} onChange={(event) => { setForm({ ...form, email: event.target.value }); setFormError(''); }} className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-800" />
              </label>
              <label className="block text-sm font-medium text-slate-700">Role
                <select required value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })} className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-800">
                  {ROLES.map((role) => <option key={role} value={role}>{role[0] + role.slice(1).toLowerCase()}</option>)}
                </select>
              </label>
              <label className="block text-sm font-medium text-slate-700">Password
                <input required type="password" autoComplete="new-password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-800" />
              </label>
              {formError && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{formError}</p>}
              <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
                <button type="button" onClick={() => setShowAdd(false)} disabled={saving} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Cancel</button>
                <button type="submit" disabled={saving} className="rounded-lg bg-blue-900 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60">{saving ? 'Adding...' : 'Add user'}</button>
              </div>
            </form>
          </section>
        </div>
      )}

      {toast && <div role="status" className="fixed bottom-5 right-5 z-[60] max-w-[calc(100vw-2.5rem)] rounded-lg bg-emerald-700 px-4 py-3 text-sm font-medium text-white shadow-lg">{toast}</div>}
    </div>
  );
}
