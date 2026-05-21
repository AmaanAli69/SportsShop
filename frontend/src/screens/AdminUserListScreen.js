import React, { useEffect, useState, useContext, useCallback, useMemo } from 'react';
import axios from 'axios';
import { Store } from '../Store';
import { Helmet } from 'react-helmet-async';
import AdminPanelHeader from '../components/AdminPanelHeader';

export default function AdminUserListScreen() {
  const { state } = useContext(Store);
  const { userInfo } = state;

  const [users,    setUsers]    = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState('');
  const [success,  setSuccess]  = useState('');
  const [deleteId, setDeleteId] = useState(null);
  const [search,   setSearch]   = useState('');

  const authHeader = useMemo(
    () => ({ headers: { Authorization: `Bearer ${userInfo?.token}` } }),
    [userInfo?.token]
  );

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await axios.get('/api/users', authHeader);
      setUsers(data);
    } catch (err) {
      setError('Failed to load users.');
    } finally { setLoading(false); }
  }, [authHeader]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const toggleAdmin = async (user) => {
    if (user._id === userInfo._id) {
      setError("You can't change your own admin status.");
      setTimeout(() => setError(''), 3000);
      return;
    }
    try {
      await axios.put(`/api/users/${user._id}`, { isAdmin: !user.isAdmin }, authHeader);
      setUsers(users.map(u => u._id === user._id ? { ...u, isAdmin: !u.isAdmin } : u));
      setSuccess(`${user.name} is now ${!user.isAdmin ? 'an Admin' : 'a regular User'}.`);
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError('Failed to update user.');
    }
  };

  const confirmDelete = async () => {
    try {
      await axios.delete(`/api/users/${deleteId}`, authHeader);
      setUsers(users.filter(u => u._id !== deleteId));
      setSuccess('User deleted successfully.');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete user.');
    } finally { setDeleteId(null); }
  };

  const filtered = users.filter(u =>
    u.name.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase())
  );

  const adminCount = users.filter(u => u.isAdmin).length;

  return (
    <>
      <Helmet>
        <title>Admin — Users — SportsShop</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <AdminPanelHeader active="users" />

      {/* Stats */}
      <div className="admin-stats-row">
        <div className="admin-stat-card">
          <div className="admin-stat-num">{users.length}</div>
          <div className="admin-stat-label">Total Users</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-num">{adminCount}</div>
          <div className="admin-stat-label">Admins</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-num">{users.length - adminCount}</div>
          <div className="admin-stat-label">Regular Users</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-num">
            {users.filter(u => {
              const d = new Date(u.createdAt);
              const now = new Date();
              return now - d < 7 * 24 * 60 * 60 * 1000;
            }).length}
          </div>
          <div className="admin-stat-label">New This Week</div>
        </div>
      </div>

      {/* Header + search */}
      <div className="admin-section-header">
        <h1 className="admin-section-title">Users</h1>
        <input
          type="text"
          placeholder="🔍 Search by name or email…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            padding: '8px 14px', borderRadius: 10,
            border: '2px solid var(--border)', fontSize: '0.88rem',
            outline: 'none', width: 260,
          }}
        />
      </div>

      {error   && <div className="alert alert-danger mb-3"  style={{ borderRadius: 10 }}>⚠️ {error}</div>}
      {success && <div className="alert alert-success mb-3" style={{ borderRadius: 10 }}>✅ {success}</div>}

      {loading ? (
        <div className="loading-spinner"><div className="spinner-ring"></div><span>Loading users…</span></div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
          {search ? 'No users match your search.' : 'No users found.'}
        </div>
      ) : (
        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Email</th>
                <th>Joined</th>
                <th>Role</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((user) => (
                <tr key={user._id}>
                  <td>
                    <div className="admin-product-cell">
                      {/* Avatar circle with initials */}
                      <div style={{
                        width: 40, height: 40, borderRadius: '50%',
                        background: user.isAdmin ? 'var(--primary)' : 'var(--navy)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        color: '#fff', fontWeight: 700, fontSize: '1rem',
                        flexShrink: 0,
                      }}>
                        {user.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="admin-product-name">
                          {user.name}
                          {user._id === userInfo._id && (
                            <span style={{ marginLeft: 6, fontSize: '0.7rem', background: '#dbeafe', color: '#1d4ed8', borderRadius: 6, padding: '1px 6px', fontWeight: 700 }}>
                              You
                            </span>
                          )}
                        </div>
                        <div className="admin-product-id">#{user._id.slice(-8)}</div>
                      </div>
                    </div>
                  </td>
                  <td style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>{user.email}</td>
                  <td style={{ fontSize: '0.85rem' }}>
                    {new Date(user.createdAt).toLocaleDateString()}
                  </td>
                  <td>
                    <span style={{
                      display: 'inline-block',
                      padding: '4px 12px', borderRadius: 20,
                      fontSize: '0.78rem', fontWeight: 700,
                      background: user.isAdmin ? '#fef3c7' : '#f1f5f9',
                      color: user.isAdmin ? '#d97706' : 'var(--text-muted)',
                    }}>
                      {user.isAdmin ? '👑 Admin' : '👤 User'}
                    </span>
                  </td>
                  <td>
                    <div className="admin-action-btns">
                      <button
                        className="admin-btn-edit"
                        onClick={() => toggleAdmin(user)}
                        disabled={user._id === userInfo._id}
                        title={user._id === userInfo._id ? "Can't change own role" : user.isAdmin ? 'Revoke admin' : 'Make admin'}
                      >
                        {user.isAdmin ? '⬇️ Remove Admin' : '⬆️ Make Admin'}
                      </button>
                      {user._id !== userInfo._id && !user.isAdmin && (
                        <button
                          className="admin-btn-delete"
                          onClick={() => setDeleteId(user._id)}
                        >
                          🗑️ Delete
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteId && (
        <div className="admin-modal-overlay" onClick={() => setDeleteId(null)}>
          <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-icon">🗑️</div>
            <h3>Delete User?</h3>
            <p>This will permanently remove the user and all their data. This cannot be undone.</p>
            <div className="admin-modal-btns">
              <button className="admin-modal-cancel"  onClick={() => setDeleteId(null)}>Cancel</button>
              <button className="admin-modal-confirm" onClick={confirmDelete}>Yes, Delete</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
