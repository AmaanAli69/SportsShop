import React, { useContext, useState } from 'react';
import { Link } from 'react-router-dom';
import { Form, Button, Row, Col } from 'react-bootstrap';
import { Store } from '../Store';
import { Helmet } from 'react-helmet-async';
import axios from 'axios';

export default function ProfileScreen() {
  const { state, dispatch } = useContext(Store);
  const { userInfo } = state;

  const [name,            setName]            = useState(userInfo.name);
  const [email,           setEmail]           = useState(userInfo.email);
  const [password,        setPassword]        = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving,          setSaving]          = useState(false);
  const [success,         setSuccess]         = useState('');
  const [error,           setError]           = useState('');

  const submitHandler = async (e) => {
    e.preventDefault();
    if (password && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSaving(true); setError(''); setSuccess('');
    try {
      const { data } = await axios.put(
        '/api/users/profile',
        { name, email, ...(password ? { password } : {}) },
        { headers: { Authorization: `Bearer ${userInfo.token}` } }
      );
      dispatch({ type: 'USER_SIGNIN', payload: data });
      localStorage.setItem('userInfo', JSON.stringify(data));
      setSuccess('Profile updated successfully!');
      setPassword('');
      setConfirmPassword('');
      setTimeout(() => setSuccess(''), 4000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile.');
    } finally { setSaving(false); }
  };

  return (
    <>
      <Helmet>
        <title>My Profile — SportsShop</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <Row>
        {/* Sidebar */}
        <Col lg={3} className="mb-4">
          <div style={{ background: '#fff', border: '1px solid var(--border)', borderRadius: 16, overflow: 'hidden', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
            {/* Avatar */}
            <div style={{ background: 'var(--primary)', padding: '2rem', textAlign: 'center' }}>
              <div style={{
                width: 72, height: 72, borderRadius: '50%',
                background: 'rgba(255,255,255,0.2)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                margin: '0 auto 12px',
                fontSize: '2rem', color: '#fff', fontWeight: 700,
                fontFamily: "'Oswald', sans-serif",
              }}>
                {userInfo.name.charAt(0).toUpperCase()}
              </div>
              <div style={{ color: '#fff', fontFamily: "'Oswald', sans-serif", fontWeight: 600, fontSize: '1.1rem' }}>
                {userInfo.name}
              </div>
              <div style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.82rem', marginTop: 4 }}>
                {userInfo.email}
              </div>
              {userInfo.isAdmin && (
                <div style={{ marginTop: 8, background: 'rgba(255,255,255,0.2)', borderRadius: 20, padding: '2px 14px', display: 'inline-block', fontSize: '0.75rem', color: '#fff', fontWeight: 700 }}>
                  👑 Admin
                </div>
              )}
            </div>

            {/* Quick links */}
            <div style={{ padding: '1rem' }}>
              {[
                { to: '/profile',      icon: '👤', label: 'My Profile',    active: true },
                { to: '/orderhistory', icon: '📋', label: 'Order History' },
                { to: '/wishlist',     icon: '❤️', label: 'Wishlist' },
                ...(userInfo.isAdmin ? [
                  { to: '/admin/products', icon: '📦', label: 'Manage Products' },
                  { to: '/admin/orders',   icon: '🚚', label: 'Manage Orders' },
                  { to: '/admin/users',    icon: '👥', label: 'Manage Users' },
                ] : []),
              ].map(({ to, icon, label, active }) => (
                <Link
                  key={to} to={to}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    padding: '10px 14px', borderRadius: 10, marginBottom: 4,
                    textDecoration: 'none',
                    background: active ? 'rgba(255,107,0,0.08)' : 'transparent',
                    color: active ? 'var(--primary)' : 'var(--navy)',
                    fontWeight: active ? 700 : 500,
                    fontSize: '0.9rem',
                    transition: 'background 0.2s',
                  }}
                >
                  <span>{icon}</span>{label}
                </Link>
              ))}
            </div>
          </div>
        </Col>

        {/* Form */}
        <Col lg={9}>
          <div style={{ background: '#fff', border: '1px solid var(--border)', borderRadius: 16, padding: '2rem', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
            <h2 style={{ fontFamily: "'Oswald', sans-serif", fontWeight: 700, fontSize: '1.5rem', color: 'var(--navy)', marginBottom: 4 }}>
              Edit Profile
            </h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: 24 }}>
              Update your account information below.
            </p>

            {error   && <div className="alert alert-danger  mb-3" style={{ borderRadius: 10 }}>⚠️ {error}</div>}
            {success && <div className="alert alert-success mb-3" style={{ borderRadius: 10 }}>✅ {success}</div>}

            <Form onSubmit={submitHandler}>
              <Row>
                <Col md={6}>
                  <Form.Group controlId="name" className="mb-3">
                    <Form.Label style={{ fontWeight: 600, fontSize: '0.88rem' }}>Full Name</Form.Label>
                    <Form.Control
                      type="text" value={name}
                      onChange={(e) => setName(e.target.value)}
                      style={{ borderRadius: 10, padding: '10px 14px' }}
                    />
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group controlId="email" className="mb-3">
                    <Form.Label style={{ fontWeight: 600, fontSize: '0.88rem' }}>Email Address</Form.Label>
                    <Form.Control
                      type="email" value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      style={{ borderRadius: 10, padding: '10px 14px' }}
                    />
                  </Form.Group>
                </Col>
              </Row>

              <hr style={{ margin: '1.5rem 0', borderColor: 'var(--border)' }} />
              <h5 style={{ fontFamily: "'Oswald', sans-serif", fontWeight: 600, fontSize: '1rem', color: 'var(--navy)', marginBottom: 16 }}>
                Change Password <span style={{ fontSize: '0.78rem', fontWeight: 400, color: 'var(--text-muted)' }}>(leave blank to keep current)</span>
              </h5>

              <Row>
                <Col md={6}>
                  <Form.Group controlId="password" className="mb-3">
                    <Form.Label style={{ fontWeight: 600, fontSize: '0.88rem' }}>New Password</Form.Label>
                    <Form.Control
                      type="password" placeholder="••••••••"
                      value={password} onChange={(e) => setPassword(e.target.value)}
                      style={{ borderRadius: 10, padding: '10px 14px' }}
                    />
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group controlId="confirmPassword" className="mb-3">
                    <Form.Label style={{ fontWeight: 600, fontSize: '0.88rem' }}>Confirm Password</Form.Label>
                    <Form.Control
                      type="password" placeholder="••••••••"
                      value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)}
                      style={{ borderRadius: 10, padding: '10px 14px' }}
                    />
                  </Form.Group>
                </Col>
              </Row>

              <Button
                type="submit" disabled={saving}
                style={{
                  background: 'var(--primary)', border: 'none',
                  borderRadius: 10, padding: '12px 32px',
                  fontFamily: "'Oswald', sans-serif", fontWeight: 600,
                  letterSpacing: '0.08em', fontSize: '0.95rem',
                }}
              >
                {saving ? 'Saving…' : '💾 Save Changes'}
              </Button>
            </Form>
          </div>
        </Col>
      </Row>
    </>
  );
}
