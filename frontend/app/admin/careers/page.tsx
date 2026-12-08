'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

const API_URL = process.env.NEXT_PUBLIC_API_URL || '';

interface CareerRole {
  id: string;
  title: string;
  meta: string;
  description: string;
  applyUrl: string;
  isActive: boolean;
  order: number;
}

interface CareerPerk {
  id: string;
  title: string;
  description: string;
}

interface CareersContent {
  hero: {
    eyebrow: string;
    title: string;
    ctaText: string;
    ctaUrl: string;
  };
  perks: CareerPerk[];
  roles: CareerRole[];
  ojt: {
    eyebrow: string;
    title: string;
    body: string;
    bullets: string[];
  };
}

type Tab = 'roles' | 'perks' | 'sections';

const emptyRole = (nextOrder: number): CareerRole => ({
  id: '',
  title: '',
  meta: 'Full-time · Thrissur, Kerala',
  description: '',
  applyUrl: '/contact',
  isActive: true,
  order: nextOrder,
});

const emptyPerk = (): CareerPerk => ({
  id: '',
  title: '',
  description: '',
});

export default function AdminCareersPage() {
  const [content, setContent] = useState<CareersContent | null>(null);
  const [tab, setTab] = useState<Tab>('roles');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [editingRole, setEditingRole] = useState<CareerRole | null>(null);
  const [editingPerk, setEditingPerk] = useState<CareerPerk | null>(null);
  const [bulletsText, setBulletsText] = useState('');

  const getHeaders = () => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('inker_admin_token') : '';
    return { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
  };

  useEffect(() => {
    fetch(`${API_URL}/api/cms/careers`, { headers: getHeaders() })
      .then((r) => r.json())
      .then((d) => {
        if (d.success && d.data) {
          setContent(d.data);
          setBulletsText((d.data.ojt?.bullets ?? []).join('\n'));
        } else {
          setErrorMsg(d.message || 'Could not load careers content.');
        }
      })
      .catch(() => setErrorMsg('Could not reach backend API.'))
      .finally(() => setLoading(false));
  }, []);

  const persist = async (next: CareersContent, notice = 'Saved to website!') => {
    setSaving(true);
    setErrorMsg('');
    setSavedMsg('');
    try {
      const res = await fetch(`${API_URL}/api/cms/careers`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(next),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to save changes.');
      }
      setContent(data.data);
      setBulletsText((data.data.ojt?.bullets ?? []).join('\n'));
      setSavedMsg(notice);
      setTimeout(() => setSavedMsg(''), 3000);
      return true;
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save changes.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleSaveRole = async () => {
    if (!content || !editingRole) return;
    if (!editingRole.title.trim() || !editingRole.meta.trim() || !editingRole.description.trim()) {
      setErrorMsg('Please fill in Role Title, Type / Location, and Description.');
      return;
    }
    const isNew = !editingRole.id;
    const roleToSave: CareerRole = {
      ...editingRole,
      id: isNew ? `role-${Date.now()}` : editingRole.id,
      title: editingRole.title.trim(),
      meta: editingRole.meta.trim(),
      description: editingRole.description.trim(),
      applyUrl: editingRole.applyUrl.trim() || '/contact',
      order: Number(editingRole.order ?? 0),
    };
    const nextRoles = isNew
      ? [...content.roles, roleToSave]
      : content.roles.map((r) => (r.id === roleToSave.id ? roleToSave : r));

    const ok = await persist({ ...content, roles: nextRoles }, isNew ? 'Role added!' : 'Role updated!');
    if (ok) setEditingRole(null);
  };

  const handleToggleRole = async (role: CareerRole) => {
    if (!content) return;
    const nextRoles = content.roles.map((r) => (r.id === role.id ? { ...r, isActive: !r.isActive } : r));
    await persist({ ...content, roles: nextRoles }, role.isActive ? 'Role hidden from site.' : 'Role is now live!');
  };

  const handleDeleteRole = async (id: string) => {
    if (!content || !confirm('Delete this open role?')) return;
    const nextRoles = content.roles.filter((r) => r.id !== id);
    await persist({ ...content, roles: nextRoles }, 'Role deleted.');
  };

  const handleSavePerk = async () => {
    if (!content || !editingPerk) return;
    if (!editingPerk.title.trim() || !editingPerk.description.trim()) {
      setErrorMsg('Please fill in both Perk Title and Description.');
      return;
    }
    const isNew = !editingPerk.id;
    const perkToSave: CareerPerk = {
      id: isNew ? `perk-${Date.now()}` : editingPerk.id,
      title: editingPerk.title.trim(),
      description: editingPerk.description.trim(),
    };
    const nextPerks = isNew
      ? [...content.perks, perkToSave]
      : content.perks.map((p) => (p.id === perkToSave.id ? perkToSave : p));

    const ok = await persist({ ...content, perks: nextPerks }, isNew ? 'Perk added!' : 'Perk updated!');
    if (ok) setEditingPerk(null);
  };

  const handleDeletePerk = async (id: string) => {
    if (!content || !confirm('Delete this item?')) return;
    const nextPerks = content.perks.filter((p) => p.id !== id);
    await persist({ ...content, perks: nextPerks }, 'Perk deleted.');
  };

  const handleSaveSections = async () => {
    if (!content) return;
    const bullets = bulletsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    await persist(
      {
        ...content,
        ojt: { ...content.ojt, bullets: bullets.length ? bullets : ['Live project exposure from week one'] },
      },
      'Hero & OJT section updated!'
    );
  };

  if (loading) {
    return <div style={{ padding: '48px', color: 'rgba(255,255,255,0.55)' }}>Loading careers content…</div>;
  }

  if (!content) {
    return <div style={{ padding: '48px', color: '#ff6b6b' }}>{errorMsg || 'Unable to load careers content.'}</div>;
  }

  const activeRolesCount = content.roles.filter((r) => r.isActive).length;

  return (
    <div style={{ padding: '40px 48px', maxWidth: '1240px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px', marginBottom: '28px' }}>
        <div>
          <div style={{ fontSize: '11px', letterSpacing: '0.18em', color: '#eb670e', fontWeight: 700, textTransform: 'uppercase', marginBottom: '6px' }}>
            Hiring &amp; Talent
          </div>
          <h1 style={{ fontSize: '28px', fontWeight: 800, color: '#FFFFFF', margin: '0 0 6px', letterSpacing: '-0.02em' }}>
            Careers Section
          </h1>
          <p style={{ color: 'rgba(255,255,255,0.55)', fontSize: '14px', margin: 0 }}>
            Add, edit, hide, or remove open roles and update the Careers page copy live.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Link href="/careers" target="_blank" style={{ ...btnGhost, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            View /careers ↗
          </Link>
          {tab === 'roles' && (
            <button type="button" onClick={() => setEditingRole(emptyRole(content.roles.length))} style={btnPrimary}>
              + Add Open Role
            </button>
          )}
          {tab === 'perks' && (
            <button type="button" onClick={() => setEditingPerk(emptyPerk())} style={btnPrimary}>
              + Add Perk
            </button>
          )}
          {tab === 'sections' && (
            <button type="button" onClick={handleSaveSections} disabled={saving} style={btnPrimary}>
              {saving ? 'Saving…' : 'Save Section Copy'}
            </button>
          )}
        </div>
      </div>

      {/* Feedback banners */}
      {savedMsg && (
        <div style={{ marginBottom: '20px', padding: '12px 16px', borderRadius: '8px', background: 'rgba(47, 212, 160, 0.14)', border: '1px solid rgba(47, 212, 160, 0.35)', color: '#2FD4A0', fontSize: '13.5px', fontWeight: 600 }}>
          ✓ {savedMsg}
        </div>
      )}
      {errorMsg && (
        <div style={{ marginBottom: '20px', padding: '12px 16px', borderRadius: '8px', background: 'rgba(255, 77, 79, 0.14)', border: '1px solid rgba(255, 77, 79, 0.35)', color: '#ff6b6b', fontSize: '13.5px', fontWeight: 600 }}>
          {errorMsg}
        </div>
      )}

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '24px', flexWrap: 'wrap' }}>
        {([
          ['roles', `Open Roles (${activeRolesCount} live / ${content.roles.length} total)`],
          ['perks', `Why Build Here (${content.perks.length})`],
          ['sections', 'Hero & OJT Program'],
        ] as [Tab, string][]).map(([key, label]) => {
          const active = tab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              style={{
                padding: '9px 18px',
                borderRadius: '6px',
                border: active ? '1px solid #eb670e' : '1px solid rgba(255,255,255,0.10)',
                fontSize: '13px',
                fontWeight: active ? 700 : 500,
                cursor: 'pointer',
                background: active ? 'linear-gradient(135deg, #eb670e 0%, #ff7315 100%)' : 'rgba(255,255,255,0.04)',
                color: active ? '#FFFFFF' : 'rgba(255,255,255,0.68)',
                boxShadow: active ? '0 4px 14px rgba(235, 103, 14, 0.30)' : 'none',
              }}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: OPEN ROLES */}
      {tab === 'roles' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '20px' }}>
          {content.roles.map((role) => (
            <div key={role.id} style={card}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <span
                  style={
                    role.isActive
                      ? { background: 'rgba(47, 212, 160, 0.15)', color: '#2FD4A0', border: '1px solid rgba(47, 212, 160, 0.35)', padding: '3px 9px', borderRadius: '4px', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase' }
                      : { background: 'rgba(255, 255, 255, 0.06)', color: 'rgba(255,255,255,0.45)', border: '1px solid rgba(255,255,255,0.12)', padding: '3px 9px', borderRadius: '4px', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase' }
                  }
                >
                  {role.isActive ? '● Live on Site' : 'Hidden'}
                </span>
                <span style={{ fontSize: '11.5px', color: 'rgba(255,255,255,0.40)' }}>Order: {role.order}</span>
              </div>

              <h3 style={{ margin: '0 0 6px', fontSize: '18px', fontWeight: 700, color: '#FFFFFF' }}>{role.title}</h3>
              <div style={{ fontSize: '12.5px', color: '#eb670e', fontWeight: 600, marginBottom: '12px' }}>{role.meta}</div>
              <p style={{ fontSize: '13.5px', color: 'rgba(255,255,255,0.65)', lineHeight: 1.55, margin: '0 0 18px' }}>
                {role.description}
              </p>

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', paddingTop: '14px', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                <button type="button" onClick={() => setEditingRole(role)} style={btnSm}>Edit</button>
                <button type="button" onClick={() => handleToggleRole(role)} disabled={saving} style={btnSm}>
                  {role.isActive ? 'Hide' : 'Publish'}
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteRole(role.id)}
                  disabled={saving}
                  style={{ ...btnSm, color: '#ff4d4f', borderColor: 'rgba(255,77,79,0.35)' }}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
          {content.roles.length === 0 && (
            <div style={{ ...card, gridColumn: '1/-1', textAlign: 'center', padding: '48px', color: 'rgba(255,255,255,0.50)' }}>
              No roles configured yet. Click <strong>+ Add Open Role</strong> to publish a job opening.
            </div>
          )}
        </div>
      )}

      {/* TAB 2: WHY BUILD HERE (PERKS) */}
      {tab === 'perks' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '20px' }}>
          {content.perks.map((perk) => (
            <div key={perk.id} style={card}>
              <h3 style={{ margin: '0 0 10px', fontSize: '16.5px', fontWeight: 700, color: '#FFFFFF' }}>{perk.title}</h3>
              <p style={{ fontSize: '13.5px', color: 'rgba(255,255,255,0.65)', lineHeight: 1.55, margin: '0 0 18px' }}>
                {perk.description}
              </p>
              <div style={{ display: 'flex', gap: '8px', paddingTop: '14px', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                <button type="button" onClick={() => setEditingPerk(perk)} style={btnSm}>Edit</button>
                <button
                  type="button"
                  onClick={() => handleDeletePerk(perk.id)}
                  disabled={saving}
                  style={{ ...btnSm, color: '#ff4d4f', borderColor: 'rgba(255,77,79,0.35)' }}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: HERO & OJT PROGRAM */}
      {tab === 'sections' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '24px' }}>
          <div style={card}>
            <h3 style={{ margin: '0 0 18px', fontSize: '17px', fontWeight: 700, color: '#FFFFFF' }}>Hero Banner</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={lbl}>Eyebrow Label</label>
                <input
                  value={content.hero.eyebrow}
                  onChange={(e) => setContent({ ...content, hero: { ...content.hero, eyebrow: e.target.value } })}
                  style={inp}
                />
              </div>
              <div>
                <label style={lbl}>Main Headline</label>
                <input
                  value={content.hero.title}
                  onChange={(e) => setContent({ ...content, hero: { ...content.hero, title: e.target.value } })}
                  style={inp}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={lbl}>CTA Button Text</label>
                  <input
                    value={content.hero.ctaText}
                    onChange={(e) => setContent({ ...content, hero: { ...content.hero, ctaText: e.target.value } })}
                    style={inp}
                  />
                </div>
                <div>
                  <label style={lbl}>CTA Link</label>
                  <input
                    value={content.hero.ctaUrl}
                    onChange={(e) => setContent({ ...content, hero: { ...content.hero, ctaUrl: e.target.value } })}
                    style={inp}
                  />
                </div>
              </div>
            </div>
          </div>

          <div style={card}>
            <h3 style={{ margin: '0 0 18px', fontSize: '17px', fontWeight: 700, color: '#FFFFFF' }}>
              On-The-Job Trainee (OJT) Program
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={lbl}>Eyebrow Label</label>
                <input
                  value={content.ojt.eyebrow}
                  onChange={(e) => setContent({ ...content, ojt: { ...content.ojt, eyebrow: e.target.value } })}
                  style={inp}
                />
              </div>
              <div>
                <label style={lbl}>Section Title</label>
                <input
                  value={content.ojt.title}
                  onChange={(e) => setContent({ ...content, ojt: { ...content.ojt, title: e.target.value } })}
                  style={inp}
                />
              </div>
              <div>
                <label style={lbl}>Description</label>
                <textarea
                  rows={4}
                  value={content.ojt.body}
                  onChange={(e) => setContent({ ...content, ojt: { ...content.ojt, body: e.target.value } })}
                  style={{ ...inp, resize: 'vertical' }}
                />
              </div>
              <div>
                <label style={lbl}>Bullet Points (one per line)</label>
                <textarea
                  rows={4}
                  value={bulletsText}
                  onChange={(e) => setBulletsText(e.target.value)}
                  style={{ ...inp, resize: 'vertical' }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ADD / EDIT ROLE */}
      {editingRole && (
        <div style={overlay}>
          <div style={modal}>
            <h2 style={{ margin: '0 0 22px', fontSize: '20px', fontWeight: 800, color: '#FFFFFF' }}>
              {editingRole.id ? 'Edit Open Role' : 'Add Open Role'}
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={lbl}>Role Title *</label>
                <input
                  value={editingRole.title}
                  onChange={(e) => setEditingRole({ ...editingRole, title: e.target.value })}
                  placeholder="e.g. Embedded Systems Engineer"
                  style={inp}
                />
              </div>
              <div>
                <label style={lbl}>Type &amp; Location *</label>
                <input
                  value={editingRole.meta}
                  onChange={(e) => setEditingRole({ ...editingRole, meta: e.target.value })}
                  placeholder="e.g. Full-time · Thrissur, Kerala"
                  style={inp}
                />
              </div>
              <div>
                <label style={lbl}>Role Description *</label>
                <textarea
                  rows={4}
                  value={editingRole.description}
                  onChange={(e) => setEditingRole({ ...editingRole, description: e.target.value })}
                  placeholder="Briefly describe what this role builds and owns."
                  style={{ ...inp, resize: 'vertical' }}
                />
              </div>
              <div>
                <label style={lbl}>Apply Button URL</label>
                <input
                  value={editingRole.applyUrl}
                  onChange={(e) => setEditingRole({ ...editingRole, applyUrl: e.target.value })}
                  placeholder="/contact"
                  style={inp}
                />
              </div>
              <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                <div style={{ flex: 1 }}>
                  <label style={lbl}>Display Order</label>
                  <input
                    type="number"
                    value={editingRole.order}
                    onChange={(e) => setEditingRole({ ...editingRole, order: Number(e.target.value) })}
                    style={inp}
                  />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingTop: '18px' }}>
                  <input
                    type="checkbox"
                    id="roleIsActive"
                    checked={Boolean(editingRole.isActive)}
                    onChange={(e) => setEditingRole({ ...editingRole, isActive: e.target.checked })}
                    style={{ accentColor: '#eb670e' }}
                  />
                  <label htmlFor="roleIsActive" style={{ fontSize: '14px', color: '#FFFFFF', cursor: 'pointer', fontWeight: 500 }}>
                    Show on website
                  </label>
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '10px', marginTop: '26px' }}>
              <button type="button" onClick={handleSaveRole} disabled={saving} style={btnPrimary}>
                {saving ? 'Saving…' : 'Save Role'}
              </button>
              <button type="button" onClick={() => setEditingRole(null)} style={btnGhost}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ADD / EDIT PERK */}
      {editingPerk && (
        <div style={overlay}>
          <div style={modal}>
            <h2 style={{ margin: '0 0 22px', fontSize: '20px', fontWeight: 800, color: '#FFFFFF' }}>
              {editingPerk.id ? 'Edit Perk' : 'Add Perk'}
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={lbl}>Title *</label>
                <input
                  value={editingPerk.title}
                  onChange={(e) => setEditingPerk({ ...editingPerk, title: e.target.value })}
                  placeholder="e.g. Robotics & AI projects"
                  style={inp}
                />
              </div>
              <div>
                <label style={lbl}>Description *</label>
                <textarea
                  rows={4}
                  value={editingPerk.description}
                  onChange={(e) => setEditingPerk({ ...editingPerk, description: e.target.value })}
                  style={{ ...inp, resize: 'vertical' }}
                />
              </div>
            </div>
            <div style={{ display: 'flex', gap: '10px', marginTop: '26px' }}>
              <button type="button" onClick={handleSavePerk} disabled={saving} style={btnPrimary}>
                {saving ? 'Saving…' : 'Save Perk'}
              </button>
              <button type="button" onClick={() => setEditingPerk(null)} style={btnGhost}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const lbl: React.CSSProperties = { display: 'block', fontSize: '11px', color: 'rgba(255,255,255,0.65)', letterSpacing: '0.08em', fontWeight: 700, marginBottom: '6px', textTransform: 'uppercase' };
const inp: React.CSSProperties = { width: '100%', padding: '10px 14px', border: '1px solid rgba(255,255,255,0.14)', borderRadius: '6px', fontSize: '14px', color: '#FFFFFF', boxSizing: 'border-box', background: 'rgba(255,255,255,0.04)', outline: 'none' };
const card: React.CSSProperties = { background: 'rgba(15, 18, 28, 0.70)', backdropFilter: 'blur(10px)', borderRadius: '10px', padding: '24px', border: '1px solid rgba(255, 255, 255, 0.08)', boxShadow: '0 4px 20px rgba(0,0,0,0.3)' };
const btnPrimary: React.CSSProperties = { background: 'linear-gradient(135deg, #eb670e 0%, #ff7315 100%)', color: '#FFFFFF', border: 'none', borderRadius: '6px', padding: '11px 22px', fontSize: '13.5px', fontWeight: 700, cursor: 'pointer', boxShadow: '0 4px 14px rgba(235, 103, 14, 0.35)' };
const btnGhost: React.CSSProperties = { background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.78)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '6px', padding: '11px 20px', fontSize: '13.5px', cursor: 'pointer', fontWeight: 600 };
const btnSm: React.CSSProperties = { background: 'rgba(255,255,255,0.04)', color: '#FFFFFF', border: '1px solid rgba(255,255,255,0.14)', borderRadius: '5px', padding: '6px 14px', fontSize: '12px', cursor: 'pointer', fontWeight: 600 };
const overlay: React.CSSProperties = { position: 'fixed', inset: 0, background: 'rgba(2, 3, 6, 0.80)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '20px' };
const modal: React.CSSProperties = { background: '#0D101C', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '12px', padding: '36px', width: '100%', maxWidth: '560px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 50px rgba(0,0,0,0.7), 0 0 30px rgba(235,103,14,0.1)' };
