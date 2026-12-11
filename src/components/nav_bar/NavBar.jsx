
import React, { useState, useEffect } from "react";
import { Navbar, Nav, Container } from "react-bootstrap";
import { NavLink, Link } from "react-router-dom";
import { FaThLarge } from "react-icons/fa";

import ukLogo from "../../assets/images/uk_logo.jpeg";
import "./NavBar.css";

function NavBar() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 10);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();

    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <Navbar
      expand="lg"
      fixed="top"
      className={`fisheries-navbar ${
        scrolled ? "navbar-scrolled" : ""
      }`}
    >
      <Container fluid className="px-lg-4">

        {/* Department Branding */}
        <Navbar.Brand as={Link} to="/" className="fisheries-brand">
          <img
            src={ukLogo}
            alt="Government of Uttarakhand Logo"
            className="fisheries-logo"
          />

          <div className="fisheries-brand-text">
            <span className="department-name">
              Department of Fisheries
            </span>

            <span className="department-subtitle">
              Government of Uttarakhand
            </span>
          </div>
        </Navbar.Brand>

        {/* Mobile Toggle */}
        <Navbar.Toggle
          aria-controls="fisheries-navbar-nav"
          className="fisheries-toggler"
        />

        <Navbar.Collapse id="fisheries-navbar-nav">

          {/* Navigation */}
          <Nav className="ms-auto align-items-lg-center">
 <Nav.Link
              as={NavLink}
              to="/"
              end
              className="fisheries-nav-link"
            >
              Home
            </Nav.Link>

            <Nav.Link
              as={NavLink}
              to="/Login"
              end
              className="fisheries-nav-link"
            >
              Login
            </Nav.Link>

          </Nav>

          {/* MIS Portal Branding */}
          <div className="mis-portal-brand">
            <div className="mis-portal-title">
              <FaThLarge />
              <span>MIS Portal</span>
            </div>

          
          </div>

        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
}

export default NavBar;
