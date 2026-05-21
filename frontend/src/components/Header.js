import React, { useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Navbar, Nav, Container, Badge, NavDropdown } from 'react-bootstrap';
import { Store } from '../Store';

export default function Header() {
  const navigate = useNavigate();
  const { state, dispatch } = useContext(Store);
  const { cart, userInfo, wishlistIds } = state;

  const signoutHandler = () => {
    dispatch({ type: 'USER_SIGNOUT' });
    localStorage.removeItem('userInfo');
    localStorage.removeItem('cartItems');
    localStorage.removeItem('wishlistIds');
    navigate('/signin');
  };

  const cartCount     = cart.cartItems.reduce((a, c) => a + c.qty, 0);
  const wishlistCount = wishlistIds?.length || 0;

  return (
    <header>
      <Navbar bg="dark" variant="dark" expand="lg" collapseOnSelect>
        <Container>
          <Link to="/" className="navbar-brand">
            <span className="brand-icon">🏆</span>
            SportsShop
          </Link>
          <Navbar.Toggle aria-controls="basic-navbar-nav" />
          <Navbar.Collapse id="basic-navbar-nav">
            <Nav className="me-auto w-100 justify-content-end align-items-center">

              {/* Products link (always visible) */}
              <Link to="/products" className="nav-link">🛍️ Shop</Link>

              {userInfo && (
                <>
                  {/* Cart */}
                  <Link to="/cart" className="nav-link cart-link">
                    🛒 Cart
                    {cartCount > 0 && (
                      <Badge pill className="cart-badge">{cartCount}</Badge>
                    )}
                  </Link>

                  {/* Wishlist */}
                  <Link to="/wishlist" className="nav-link cart-link">
                    ❤️ Wishlist
                    {wishlistCount > 0 && (
                      <Badge pill bg="danger" className="cart-badge">{wishlistCount}</Badge>
                    )}
                  </Link>
                </>
              )}

              {userInfo ? (
                <NavDropdown title={`👤 ${userInfo.name}`} id="user-nav-dropdown">
                  <Link className="dropdown-item" to="/profile">My Profile</Link>
                  <Link className="dropdown-item" to="/orderhistory">Order History</Link>
                  <Link className="dropdown-item" to="/wishlist">Wishlist ❤️</Link>
                  <NavDropdown.Divider />
                  <button className="dropdown-item text-danger" onClick={signoutHandler}>
                    Sign Out
                  </button>
                </NavDropdown>
              ) : (
                <Link to="/signin" className="nav-link">Sign In</Link>
              )}

              {userInfo?.isAdmin && (
                <NavDropdown title="⚙️ Admin" id="admin-nav-dropdown">
                  <NavDropdown.Item as={Link} to="/admin/products">📦 Products</NavDropdown.Item>
                  <NavDropdown.Item as={Link} to="/admin/orders">📋 Orders</NavDropdown.Item>
                  <NavDropdown.Item as={Link} to="/admin/users">👥 Users</NavDropdown.Item>
                  <NavDropdown.Item as={Link} to="/admin/analytics">📊 Analytics</NavDropdown.Item>
                </NavDropdown>
              )}
            </Nav>
          </Navbar.Collapse>
        </Container>
      </Navbar>
    </header>
  );
}
