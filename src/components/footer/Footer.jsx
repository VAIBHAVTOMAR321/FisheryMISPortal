import React from "react";
import { Link } from "react-router-dom";
import { FaFish, FaEnvelope, FaPhone, FaMapMarkerAlt } from "react-icons/fa";

import ukLogo from "../../assets/images/uk_logo.jpeg";
import "../../assets/css/footer.css";

const QUICK_LINKS = [
  { label: "New Farmer Registration", to: "/" },
  { label: "Application Submission", to: "/" },
  { label: "Subsidy Tracking", to: "/" },
  { label: "Scheme", to: "/" },

];

const RESOURCE_LINKS = [

  { label: "Downloads", to: "/" },
  { label: "RTI", to: "/" },
  { label: "Privacy Policy", to: "/" },
  
];

function Footer() {
  return (
    <footer className="drc-footer">
      <div className="footer-wave">
        <svg viewBox="0 0 1440 40" preserveAspectRatio="none">
          <path d="M0,20 C360,40 1080,0 1440,20 L1440,40 L0,40 Z" fill="#1a5276" />
        </svg>
      </div>
      <div className="container py-4">
        <div className="row g-4">
          <div className="col-lg-4">
            <div className="footer-brand">
              <img src={ukLogo} alt="Uttarakhand" className="uk-state-logo" />
              <div className="footer-brand-text">
                <span className="footer-brand-name">Fisheries MIS Portal</span>
                <span className="footer-brand-sub">Department of Fisheries, Uttarakhand</span>
              </div>
            </div>
            <p className="footer-desc">
              Management Information System for Fisheries Department, Uttarakhand.
              Empowering fisheries administration with digital solutions.
            </p>
            <div className="footer-tricolor">
              <div></div><div></div><div></div>
            </div>
          </div>
          <div className="col-lg-2 col-md-4">
            <div className="footer-link-group">
              <h6>Quick Access</h6>
              <div className="footer-link-line"></div>
              <ul>
                {QUICK_LINKS.map((l) => (
                  <li key={l.label}>
                    <Link to={l.to}>{l.label}<span className="footer-link-arrow">›</span></Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="col-lg-2 col-md-4">
            <div className="footer-link-group">
              <h6>Resources</h6>
              <div className="footer-link-line"></div>
              <ul>
                {RESOURCE_LINKS.map((l) => (
                  <li key={l.label}>
                    <Link to={l.to}>{l.label}<span className="footer-link-arrow">›</span></Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="col-lg-4 col-md-4">
            <div className="footer-link-group">
              <h6>Contact</h6>
              <div className="footer-link-line"></div>
              <div className="footer-contact-list">
                <div className="footer-contact-item">
                  <span className="footer-contact-icon"><FaMapMarkerAlt /></span>
                  <div><strong>Office</strong><span>Department of Fisheries, Dehradun, Uttarakhand</span></div>
                </div>
                <div className="footer-contact-item">
                  <span className="footer-contact-icon"><FaPhone /></span>
                  <div><strong>Phone</strong><span>+91-1234567890</span></div>
                </div>
                <div className="footer-contact-item">
                  <span className="footer-contact-icon"><FaEnvelope /></span>
                  <div><strong>Email</strong><span>dummy@gmail.com</span></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="footer-divider"><div className="footer-divider-line"></div></div>
      <div className="container">
        <div className="footer-bottom">
          <div className="footer-bottom-left">
            <FaFish className="footer-res-icon" />
            <span>© {new Date().getFullYear()} Department of Fisheries, Government of Uttarakhand</span>
          </div>
          <div className="footer-bottom-right">
            <Link to="/">Privacy Policy</Link>
           
            <a href="https://brainrock.in/" target="_blank" rel="noopener noreferrer">Designed by Brainrock</a>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
