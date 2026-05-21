import React from 'react';
import { Container, Row, Col } from 'react-bootstrap';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer>
      <Container>
        <Row className="mb-3">
          <Col md={4} className="mb-4 mb-md-0">
            <div className="footer-brand">🏆 SportsShop</div>
            <p className="footer-tagline">
              Premium sports equipment for every level of athlete. Play harder, perform better.
            </p>
          </Col>
          <Col md={2} className="mb-4 mb-md-0">
            <div className="footer-heading">Shop</div>
            <Link to="/" className="footer-link">All Products</Link>
            <Link to="/" className="footer-link">Cricket</Link>
            <Link to="/" className="footer-link">Football</Link>
            <Link to="/" className="footer-link">Tennis</Link>
          </Col>
          <Col md={2} className="mb-4 mb-md-0">
            <div className="footer-heading">Account</div>
            <Link to="/signin" className="footer-link">Sign In</Link>
            <Link to="/register" className="footer-link">Register</Link>
            <Link to="/orderhistory" className="footer-link">Orders</Link>
            <Link to="/profile" className="footer-link">Profile</Link>
          </Col>
          <Col md={3}>
            <div className="footer-heading">Contact</div>
            <span className="footer-link">📧 support@sportsshop.com</span>
            <span className="footer-link">📞 +1 (800) 555-0123</span>
            <span className="footer-link">📍 123 Sports Ave, NY 10001</span>
          </Col>
        </Row>
        <div className="footer-bottom">
          © {new Date().getFullYear()} SportsShop. All rights reserved. Built with ❤️ for athletes.
        </div>
      </Container>
    </footer>
  );
}