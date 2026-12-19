import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Search, UserRoundPlus, X } from 'lucide-react';
import DataTable from '../../components/DataTable';
import PageHeader from '../../components/PageHeader';
import StatusBadge from '../../components/StatusBadge';
import useDialogFocus from '../../hooks/useDialogFocus';
import { createAdminUser, getAllUsers, setAdminUserActive, updateAdminUserRole } from '../../api/users';
import { useAuth } from '../../context/AuthContext';
import Button from '../../components/Button';
import Card from '../../components/Card';
import Input from '../../components/Input';
import Modal from '../../components/Modal';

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
        <Input
          as="select"
          aria-label={`Role for ${item.name}`}
          value={item.role}
          disabled={String(updatingId) === String(item.id)}
          onChange={(event) => handleRoleChange(item, event.target.value)}
          variant="form"
          inputClassName="px-2.5 py-1.5 disabled:opacity-60"
        >
          {ROLES.map((role) => <option key={role} value={role}>{role[0] + role.slice(1).toLowerCase()}</option>)}
        </Input>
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
        <Button
          type="button"
          disabled={String(updatingId) === String(item.id) || String(item.id) === String(currentUser?.id)}
          onClick={() => handleStatusChange(item)}
          title={String(item.id) === String(currentUser?.id) ? 'You cannot deactivate your own account' : undefined}
          variant="ghost"
          size="sm"
          className={`rounded-[12px] border disabled:cursor-not-allowed disabled:opacity-50 ${
            item.isActive === false
              ? 'border-emerald-200 text-emerald-800 hover:bg-emerald-50'
              : 'border-rose-200 text-rose-700 hover:bg-rose-50'
          }`}
        >
          {item.isActive === false ? 'Activate' : 'Deactivate'}
        </Button>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="User Management"
        description="Manage portal accounts, roles, and account access."
        action={
          <Button type="button" onClick={openAddDialog}>
            <Plus className="h-4 w-4" /> Add User
          </Button>
        }
      />

      {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
      {actionError && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{actionError}</div>}

      <Card padding="sm" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="relative block sm:col-span-1">
          <span className="sr-only">Search users by name or email</span>
          <Input
            type="search"
            icon={Search}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name or email"
            variant="form"
            inputClassName="pl-9"
          />
        </label>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <span>Role</span>
          <Input as="select" variant="form" value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)} inputClassName="min-w-0 flex-1">
            <option value="ALL">All roles</option>
            {ROLES.map((role) => <option key={role} value={role}>{role[0] + role.slice(1).toLowerCase()}</option>)}
          </Input>
        </label>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <span>Status</span>
          <Input as="select" variant="form" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} inputClassName="min-w-0 flex-1">
            <option value="ALL">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="DEACTIVATED">Deactivated</option>
          </Input>
        </label>
      </Card>

      {!error && (
        <DataTable
          columns={columns}
          data={visibleUsers}
          isLoading={loading}
          emptyMessage={users.length ? 'No users match these filters.' : 'No users have been added.'}
          keyExtractor={(item) => item.id}
        />
      )}

      <Modal
        open={showAdd}
        onClose={() => setShowAdd(false)}
        dialogRef={addDialogRef}
        labelledBy="add-user-title"
        closeDisabled={saving}
      >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="add-user-title" className="flex items-center gap-2 text-lg font-bold text-slate-900"><UserRoundPlus className="h-5 w-5 text-blue-900" /> Add user</h2>
                <p className="mt-1 text-sm text-slate-600">Create a new account for the campus portal.</p>
              </div>
              <Button type="button" onClick={() => setShowAdd(false)} disabled={saving} aria-label="Close add user dialog" variant="ghost" size="sm" className="h-auto w-auto rounded-[12px] p-2 text-[var(--text-muted)]"><X className="h-5 w-5" /></Button>
            </div>
            <form onSubmit={handleCreate} className="mt-5 space-y-4">
              <label className="block text-sm font-medium text-slate-700">Name
                <Input data-dialog-autofocus required variant="form" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} inputClassName="mt-1.5" />
              </label>
              <label className="block text-sm font-medium text-slate-700">Email
                <Input required type="email" variant="form" value={form.email} onChange={(event) => { setForm({ ...form, email: event.target.value }); setFormError(''); }} inputClassName="mt-1.5" />
              </label>
              <label className="block text-sm font-medium text-slate-700">Role
                <Input as="select" required variant="form" value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })} inputClassName="mt-1.5">
                  {ROLES.map((role) => <option key={role} value={role}>{role[0] + role.slice(1).toLowerCase()}</option>)}
                </Input>
              </label>
              <label className="block text-sm font-medium text-slate-700">Password
                <Input required type="password" autoComplete="new-password" variant="form" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} inputClassName="mt-1.5" />
              </label>
              {formError && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{formError}</p>}
              <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
                <Button type="button" onClick={() => setShowAdd(false)} disabled={saving} variant="ghost" className="border border-slate-300 bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--bg)]">Cancel</Button>
                <Button type="submit" disabled={saving}>{saving ? 'Adding...' : 'Add user'}</Button>
              </div>
            </form>
      </Modal>

      {toast && <div role="status" className="fixed bottom-5 right-5 z-[60] max-w-[calc(100vw-2.5rem)] rounded-lg bg-emerald-700 px-4 py-3 text-sm font-medium text-white shadow-lg">{toast}</div>}
    </div>
  );
}
