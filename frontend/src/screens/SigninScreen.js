import React, { useContext, useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Form, Button } from 'react-bootstrap';
import { Store } from '../Store';
import { Helmet } from 'react-helmet-async';

export default function SigninScreen() {
  const navigate = useNavigate();
  const { search } = useLocation();
  const redirectInUrl = new URLSearchParams(search).get('redirect');
  const redirect = redirectInUrl || '/';

  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState('');

  const { state, dispatch } = useContext(Store);
  const { userInfo } = state;

  useEffect(() => {
    if (userInfo) navigate(redirect);
  }, [navigate, userInfo, redirect]);

  const submitHandler = async (e) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      const { data } = await axios.post('/api/users/login', { email, password });

      dispatch({ type: 'USER_SIGNIN', payload: data });
      localStorage.setItem('userInfo', JSON.stringify(data));

      // ── Sync wishlist from server right after sign-in ──────────────────────
      try {
        const { data: wishlistItems } = await axios.get('/api/users/wishlist', {
          headers: { Authorization: `Bearer ${data.token}` },
        });
        dispatch({ type: 'WISHLIST_SYNC', payload: wishlistItems.map(p => p._id) });
      } catch (_) {
        // Non-critical — wishlist sync failure shouldn't block login
      }

      navigate(redirect || '/');
    } catch (err) {
      setError('Invalid email or password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>Sign In — SportsShop</title>
        <meta name="description" content="Sign in to your SportsShop account to manage orders, wishlist, and more." />
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <div className="form-container">
        <h1>Sign In</h1>
        <p className="form-subtitle">Welcome back! Sign in to your account.</p>

        {error && (
          <div className="alert alert-danger py-2 mb-3" style={{ borderRadius: 10, fontSize: '0.9rem' }}>
            ⚠️ {error}
          </div>
        )}

        <Form onSubmit={submitHandler}>
          <Form.Group controlId="email" className="mb-3">
            <Form.Label>Email Address</Form.Label>
            <Form.Control
              type="email" placeholder="you@example.com" required
              value={email} onChange={(e) => setEmail(e.target.value)}
            />
          </Form.Group>
          <Form.Group controlId="password" className="mb-3">
            <Form.Label>Password</Form.Label>
            <Form.Control
              type="password" placeholder="Your password" required
              value={password} onChange={(e) => setPassword(e.target.value)}
            />
          </Form.Group>
          <Button type="submit" variant="primary" className="btn-form" disabled={loading}>
            {loading ? 'Signing In…' : 'Sign In →'}
          </Button>
        </Form>

        <div className="form-divider">
          New to SportsShop?{' '}
          <Link to={`/register?redirect=${redirect}`}>Create an account</Link>
        </div>
      </div>
    </>
  );
}
