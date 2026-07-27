// Programs, Events, Analytics pages — full implementations

// ─── Programs Page ────────────────────────────────────────────────────────────
import { useEffect, useState } from 'react';
import { programsApi } from '../../api/admin.api';
import type { Program } from '../../types';
import { Plus, Pencil, Trash2, Check, X } from 'lucide-react';
import toast from 'react-hot-toast';

const getImageUrl = (url?: string) => {
  if (!url) return '';
  if (url.includes('drive.google.com/file/d/')) {
    const fileId = url.split('/file/d/')[1]?.split('/')[0];
    return `https://drive.google.com/thumbnail?id=${fileId}&sz=w1200`;
  }
  return url;
};

export default function ProgramsPage() {
  const [programs, setPrograms]   = useState<Program[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm]   = useState(false);
  const [editId, setEditId]       = useState<string | null>(null);
  const [form, setForm]           = useState({ name: '', description: '' });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [saving, setSaving]       = useState(false);
  const [error, setError]         = useState('');

  function load() {
    setIsLoading(true);
    programsApi.getAll().then((r) => setPrograms(r.data.data ?? [])).catch(console.error).finally(() => setIsLoading(false));
  }

  useEffect(() => { load(); }, []);

  function startCreate() { setEditId(null); setForm({ name: '', description: '' }); setImageFile(null); setShowForm(true); setError(''); }
  function startEdit(p: Program) { setEditId(p._id); setForm({ name: p.name, description: p.description }); setShowForm(true); setError(''); }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault(); setError(''); setSaving(true);
    try {
      if (editId) {
        await programsApi.update(editId, form);
      } else {
        const fd = new FormData();
        fd.append('name', form.name); fd.append('description', form.description);
        if (imageFile) fd.append('image', imageFile);
        await programsApi.create(fd);
      }
      setShowForm(false);
      load();
      toast.success(editId ? 'Program updated' : 'Program created');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } }).response?.data?.error ?? 'Failed.';
      setError(msg);
      toast.error(msg);
    } finally { setSaving(false); }
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this program and all its events?')) return;
    try {
      await programsApi.remove(id);
      toast.success('Program deleted');
      load();
    } catch (err) {
      toast.error('Failed to delete program');
    }
  }

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <div><h1 className="admin-page__title">Programs</h1><p className="admin-page__subtitle">{programs.length} program(s)</p></div>
        <button id="add-program-btn" className="btn btn--primary" onClick={startCreate}><Plus size={16} /> Add Program</button>
      </header>

      {showForm && (
        <form className="admin-form" onSubmit={handleSave}>
          <h2 className="admin-form__title">{editId ? 'Edit Program' : 'New Program'}</h2>
          {error && <div className="alert alert--error">{error}</div>}
          <div className="admin-field"><label htmlFor="prog-name" className="admin-field__label">Name</label><input id="prog-name" type="text" className="admin-field__input" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required /></div>
          <div className="admin-field"><label htmlFor="prog-desc" className="admin-field__label">Description</label><textarea id="prog-desc" className="admin-field__textarea" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} rows={3} required /></div>
          {!editId && (
            <div className="admin-field"><label htmlFor="prog-img" className="admin-field__label">Cover Image (optional)</label><input id="prog-img" type="file" accept="image/*" className="admin-field__file" onChange={(e) => setImageFile(e.target.files?.[0] ?? null)} /></div>
          )}
          <div className="admin-form__actions">
            <button type="button" className="btn btn--ghost" onClick={() => setShowForm(false)}><X size={16} /> Cancel</button>
            <button id="save-program-btn" type="submit" className="btn btn--primary" disabled={saving}>{saving ? <span className="btn__spinner" /> : <><Check size={16} /> Save</>}</button>
          </div>
        </form>
      )}

      {isLoading ? <div className="page-loader"><div className="spinner" /></div> : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Image</th><th>Name</th><th>Description</th><th>Events</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {programs.map((p) => (
                <tr key={p._id}>
                  <td>
                    <div className="program-card__img-wrap">
                      {p.imageUrl ? (
                        <img src={getImageUrl(p.imageUrl)} alt={p.name} className="program-card__img" />
                      ) : (
                        <div className="program-card__img-placeholder" />
                      )}
                    </div>
                  </td>
                  <td><strong>{p.name}</strong></td>
                  <td className="text-muted text-clamp">{p.description}</td>
                  <td>{p.events.length}</td>
                  <td><span className={`badge ${p.isActive ? 'badge--active' : 'badge--inactive'}`}>{p.isActive ? 'Active' : 'Inactive'}</span></td>
                  <td>
                    <div className="table-actions">
                      <button className="table-btn" onClick={() => startEdit(p)} aria-label={`Edit ${p.name}`} title="Edit"><Pencil size={14} /></button>
                      <button className="table-btn table-btn--danger" onClick={() => handleDelete(p._id)} aria-label={`Delete ${p.name}`} title="Delete"><Trash2 size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {programs.length === 0 && <tr><td colSpan={6} className="table-empty">No programs yet.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
