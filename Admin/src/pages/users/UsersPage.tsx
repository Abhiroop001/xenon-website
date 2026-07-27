import { useEffect, useState } from 'react';
import { usersApi } from '../../api/admin.api';
import { Plus, Pencil, Trash2, X } from 'lucide-react';
import toast from 'react-hot-toast';

export default function UsersPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<any | null>(null);
  const [formData, setFormData] = useState({
    fullName: '', email: '', phone: '', age: '', address: '', plainPassword: ''
  });
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    fetchUsers();
  }, []);

  async function fetchUsers() {
    try {
      const res = await usersApi.getAll();
      setUsers(res.data.data ?? []);
    } catch (err) {
      toast.error('Failed to load users');
    } finally {
      setIsLoading(false);
    }
  }

  function openCreateModal() {
    setEditingUser(null);
    setFormData({ fullName: '', email: '', phone: '', age: '', address: '', plainPassword: '' });
    setIsModalOpen(true);
  }

  function openEditModal(u: any) {
    setEditingUser(u);
    setFormData({
      fullName: u.fullName || '',
      email: u.email || '',
      phone: u.phone || '',
      age: u.age ? String(u.age) : '',
      address: u.address || '',
      plainPassword: ''
    });
    setIsModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsSaving(true);
    try {
      const payload = {
        fullName: formData.fullName,
        email: formData.email,
        phone: formData.phone,
        age: formData.age ? Number(formData.age) : undefined,
        address: formData.address,
        plainPassword: formData.plainPassword || undefined
      };

      if (editingUser) {
        await usersApi.update(editingUser._id, payload);
        toast.success('User updated');
      } else {
        await usersApi.create(payload);
        toast.success('User created');
      }
      setIsModalOpen(false);
      fetchUsers();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to save user');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm('Are you sure you want to permanently delete this user?')) return;
    try {
      await usersApi.remove(id);
      toast.success('User deleted');
      fetchUsers();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to delete user');
    }
  }

  if (isLoading) return <div className="page-loader"><div className="spinner" /></div>;

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <div>
          <h1 className="admin-page__title">Users Management</h1>
          <p className="admin-page__subtitle">Manage registered participants</p>
        </div>
        <button className="btn btn--primary" onClick={openCreateModal}>
          <Plus size={18} /> Add User
        </button>
      </header>

      <section className="admin-section">
        <h2 className="admin-section__title">Registered Users ({users.length})</h2>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Age</th>
                <th>Provider</th>
                <th>Joined</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u._id}>
                  <td style={{ fontWeight: 500 }}>{u.fullName}</td>
                  <td className="text-muted">{u.email}</td>
                  <td className="text-muted">{u.phone || '-'}</td>
                  <td className="text-muted">{u.age || '-'}</td>
                  <td>
                    <span className={`badge ${u.authProvider === 'google' ? 'badge--primary' : 'badge--active'}`}>
                      {u.authProvider}
                    </span>
                  </td>
                  <td className="text-muted">{new Date(u.createdAt).toLocaleDateString()}</td>
                  <td>
                    <div className="table-actions" style={{ justifyContent: 'flex-end' }}>
                      <button className="table-btn" title="Edit" onClick={() => openEditModal(u)}>
                        <Pencil size={16} />
                      </button>
                      <button className="table-btn table-btn--danger" title="Delete" onClick={() => handleDelete(u._id)}>
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr><td colSpan={7} className="table-empty">No users found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* CREATE / EDIT MODAL */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal">
            <header className="modal__header">
              <div className="modal__title-group">
                <div>
                  <h3 className="modal__title">{editingUser ? 'Edit User' : 'Add New User'}</h3>
                  <p className="modal__subtitle">
                    {editingUser ? 'Update participant details' : 'Create a local user account'}
                  </p>
                </div>
              </div>
              <button className="modal__close" onClick={() => setIsModalOpen(false)}>
                <X size={20} />
              </button>
            </header>

            <form onSubmit={handleSubmit} className="modal__body">
              <div className="admin-form__row">
                <label className="admin-field">
                  <span className="admin-field__label">Full Name *</span>
                  <input
                    type="text"
                    required
                    className="admin-field__input"
                    value={formData.fullName}
                    onChange={e => setFormData({ ...formData, fullName: e.target.value })}
                  />
                </label>
                <label className="admin-field">
                  <span className="admin-field__label">Email *</span>
                  <input
                    type="email"
                    required
                    className="admin-field__input"
                    value={formData.email}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                  />
                </label>
              </div>
              <div className="admin-form__row">
                <label className="admin-field">
                  <span className="admin-field__label">Phone</span>
                  <input
                    type="text"
                    className="admin-field__input"
                    value={formData.phone}
                    onChange={e => setFormData({ ...formData, phone: e.target.value })}
                  />
                </label>
                <label className="admin-field">
                  <span className="admin-field__label">Age</span>
                  <input
                    type="number"
                    className="admin-field__input"
                    value={formData.age}
                    onChange={e => setFormData({ ...formData, age: e.target.value })}
                  />
                </label>
              </div>
              <label className="admin-field">
                <span className="admin-field__label">Address</span>
                <input
                  type="text"
                  className="admin-field__input"
                  value={formData.address}
                  onChange={e => setFormData({ ...formData, address: e.target.value })}
                />
              </label>
              <label className="admin-field">
                <span className="admin-field__label">{editingUser ? 'New Password (Optional)' : 'Password *'}</span>
                <input
                  type="password"
                  required={!editingUser}
                  className="admin-field__input"
                  value={formData.plainPassword}
                  onChange={e => setFormData({ ...formData, plainPassword: e.target.value })}
                  placeholder={editingUser ? 'Leave blank to keep unchanged' : ''}
                />
              </label>

              <footer className="modal__footer" style={{ marginTop: 'var(--space-md)' }}>
                <button type="button" className="btn btn--ghost" onClick={() => setIsModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn--primary" disabled={isSaving}>
                  {isSaving ? <span className="btn__spinner" /> : 'Save User'}
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
