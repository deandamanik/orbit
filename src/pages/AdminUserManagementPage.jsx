import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Search, UserPlus, X } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  Input,
  PageHeader,
  Select,
} from '../components/ui';
import { useAuth } from '../context/useAuth';
import { useAnalysis } from '../context/useAnalysis';
import {
  deleteManagedUser,
  readManagedUsers,
  saveManagedUser,
} from '../lib/auth';

export default function AdminUserManagementPage() {
  const { user: currentUser } = useAuth();
  const { showToast } = useAnalysis();
  const [users, setUsers] = useState(readManagedUsers);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');

  // Add / Edit modal state
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formRole, setFormRole] = useState('analyst');
  const [formActive, setFormActive] = useState('true');
  const [formError, setFormError] = useState('');

  // Delete confirmation modal state
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    if (!formModalOpen && !deleteTarget) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setFormModalOpen(false);
        setDeleteTarget(null);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [formModalOpen, deleteTarget]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (
        q &&
        !(
          u.fullName.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q)
        )
      ) {
        return false;
      }
      if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
      return true;
    });
  }, [users, searchQuery, roleFilter]);

  const openAddModal = () => {
    setEditingUser(null);
    setFormName('');
    setFormEmail('');
    setFormRole('analyst');
    setFormActive('true');
    setFormError('');
    setFormModalOpen(true);
  };

  const openEditModal = (target) => {
    setEditingUser(target);
    setFormName(target.fullName);
    setFormEmail(target.email);
    setFormRole(target.role);
    setFormActive(target.isActive ? 'true' : 'false');
    setFormError('');
    setFormModalOpen(true);
  };

  const isEditingSelf =
    Boolean(editingUser) &&
    currentUser?.email?.toLowerCase() === editingUser.email.toLowerCase();

  const handleSaveUser = (event) => {
    event.preventDefault();
    setFormError('');
    try {
      const nextUsers = saveManagedUser({
        id: editingUser?.id || null,
        fullName: formName,
        email: formEmail,
        role: formRole,
        isActive: formActive === 'true',
        currentUserId: currentUser?.id,
      });
      setUsers(nextUsers);
      setFormModalOpen(false);
      showToast(
        editingUser
          ? `Perubahan akun ${formEmail.trim().toLowerCase()} berhasil disimpan.`
          : `Pengguna baru ${formEmail.trim().toLowerCase()} berhasil ditambahkan.`
      );
    } catch (err) {
      setFormError(err.message || 'Gagal menyimpan pengguna.');
    }
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    const nextUsers = deleteManagedUser(deleteTarget.id);
    setUsers(nextUsers);
    showToast(`Akun ${deleteTarget.email} telah dihapus.`);
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-6 page-animate">
      <PageHeader
        title="User Management"
        description="Kelola akun pengguna dan penetapan peran Admin atau Analyst."
        actions={
          <Button
            variant="primary"
            pill
            size="md"
            icon={UserPlus}
            onClick={openAddModal}
            className="text-[13px] px-4 py-2 h-auto"
          >
            Tambah Pengguna
          </Button>
        }
      />

      <Card padding="p-0">
        {/* Search & Role Filter */}
        <div className="p-4 border-b border-line flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-64">
            <Search
              className="w-3.5 h-3.5 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama atau email..."
              aria-label="Cari nama atau email pengguna"
              className="w-full text-[13px] border border-line rounded-full pl-9 pr-4 py-1.5 bg-surface text-ink focus:outline-none"
            />
          </div>

          <Select
            size="sm"
            pill
            wrapperClassName="w-auto"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            aria-label="Filter peran pengguna"
            options={[
              { value: 'ALL', label: 'Semua Peran' },
              { value: 'admin', label: 'Admin' },
              { value: 'analyst', label: 'Analyst' },
            ]}
          />
        </div>

        {/* User Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[13.5px]">
            <thead>
              <tr className="border-b border-line text-[12px] text-ink-muted">
                <th scope="col" className="py-3 px-5 font-medium">
                  Nama Lengkap
                </th>
                <th scope="col" className="py-3 px-4 font-medium">
                  Email
                </th>
                <th scope="col" className="py-3 px-4 font-medium">
                  Peran
                </th>
                <th scope="col" className="py-3 px-4 font-medium">
                  Status Akun
                </th>
                <th scope="col" className="py-3 px-4 font-medium">
                  Dibuat
                </th>
                <th scope="col" className="py-3 px-5 font-medium text-right">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-8 px-5 text-center text-ink-muted"
                  >
                    Tidak ada pengguna yang cocok.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => {
                  const isSelf =
                    currentUser?.email?.toLowerCase() === u.email.toLowerCase();

                  return (
                    <tr
                      key={u.id}
                      className="hover:bg-canvas/60 transition-colors"
                    >
                      <td className="py-3 px-5 font-medium text-ink">
                        {u.fullName}
                      </td>
                      <td className="py-3 px-4 text-ink-muted">{u.email}</td>
                      <td className="py-3 px-4">
                        <Badge
                          variant={u.role === 'admin' ? 'cobalt' : 'neutral'}
                          size="sm"
                        >
                          {u.role}
                        </Badge>
                      </td>
                      <td
                        className={`py-3 px-4 text-[12px] font-medium ${
                          u.isActive ? 'text-teal-700' : 'text-ink-muted'
                        }`}
                      >
                        {u.isActive ? 'Aktif' : 'Nonaktif'}
                      </td>
                      <td className="py-3 px-4 text-ink-muted tabular">
                        {u.createdAt}
                      </td>
                      <td className="py-3 px-5 text-right space-x-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditModal(u)}
                          className="text-[13px] text-cobalt hover:underline cursor-pointer"
                        >
                          Ubah
                        </button>
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() => setDeleteTarget(u)}
                          className={`text-[13px] text-red-600 hover:underline ${
                            isSelf
                              ? 'opacity-40 cursor-not-allowed'
                              : 'cursor-pointer'
                          }`}
                        >
                          Hapus
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Add / Edit User Modal */}
      {formModalOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label={editingUser ? 'Ubah Akun Pengguna' : 'Tambah Pengguna Baru'}
          >
            <div
              className="fixed inset-0"
              onClick={() => setFormModalOpen(false)}
              aria-hidden="true"
            />
            <div className="relative z-10 bg-surface border border-line rounded-2xl w-full max-w-md p-6 shadow-dropdown">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-[18px] font-bold text-ink">
                  {editingUser ? 'Ubah Akun Pengguna' : 'Tambah Pengguna Baru'}
                </h2>
                <button
                  type="button"
                  onClick={() => setFormModalOpen(false)}
                  aria-label="Tutup modal"
                  className="p-1 rounded text-ink-muted hover:text-ink hover:bg-canvas cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <form onSubmit={handleSaveUser} className="mt-4 space-y-3.5" noValidate>
                {formError && (
                  <div
                    role="alert"
                    className="text-[12.5px] text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2"
                  >
                    {formError}
                  </div>
                )}

                <Input
                  id="admin-user-name"
                  label="Nama Lengkap"
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Contoh: Putu Mahendra"
                  required
                />

                <Input
                  id="admin-user-email"
                  label="Email"
                  type="email"
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  placeholder="nama@orbit.id"
                  disabled={Boolean(editingUser)}
                  helperText={editingUser ? 'Email tidak dapat diubah.' : undefined}
                  required
                />

                <div className="grid grid-cols-2 gap-3">
                  <Select
                    id="admin-user-role"
                    label="Peran"
                    value={formRole}
                    onChange={(e) => setFormRole(e.target.value)}
                    disabled={isEditingSelf}
                    options={[
                      { value: 'analyst', label: 'analyst' },
                      { value: 'admin', label: 'admin' },
                    ]}
                  />

                  <Select
                    id="admin-user-status"
                    label="Status"
                    value={formActive}
                    onChange={(e) => setFormActive(e.target.value)}
                    disabled={isEditingSelf}
                    options={[
                      { value: 'true', label: 'Aktif' },
                      { value: 'false', label: 'Nonaktif' },
                    ]}
                  />
                </div>

                <div className="pt-3 flex justify-end gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setFormModalOpen(false)}
                  >
                    Batal
                  </Button>
                  <Button type="submit" variant="primary" size="sm">
                    Simpan
                  </Button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* Delete Confirmation Modal */}
      {deleteTarget &&
        createPortal(
          <div
            className="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Konfirmasi Hapus Pengguna"
          >
            <div
              className="fixed inset-0"
              onClick={() => setDeleteTarget(null)}
              aria-hidden="true"
            />
            <div className="relative z-10 bg-surface border border-line rounded-2xl w-full max-w-md p-6 shadow-dropdown">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-[18px] font-bold text-ink">
                  Konfirmasi Hapus Pengguna
                </h2>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  aria-label="Tutup modal"
                  className="p-1 rounded text-ink-muted hover:text-ink hover:bg-canvas cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <p className="text-[13.5px] text-ink-muted mt-2 leading-relaxed">
                Apakah Anda yakin ingin menghapus akun{' '}
                <strong className="text-ink">{deleteTarget.fullName}</strong> (
                {deleteTarget.email})?
              </p>

              <div className="mt-5 flex justify-end gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setDeleteTarget(null)}
                >
                  Batal
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={handleConfirmDelete}
                >
                  Hapus Akun
                </Button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
