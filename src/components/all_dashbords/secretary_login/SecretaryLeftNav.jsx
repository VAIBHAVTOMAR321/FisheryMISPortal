import React, { useState, useEffect } from "react";
import { Nav, Offcanvas, Collapse } from "react-bootstrap";
import {
  FaTachometerAlt,
  FaSignOutAlt,
  FaChevronDown,
  FaChevronRight,
  FaImages,
  FaUsers,
  FaBook,
  FaBuilding,
  FaImage,
  FaTools,
  FaComments, 
  FaCube,
  FaProjectDiagram,
  FaServer,
  FaUserCircle,
  FaCalendarAlt,
  FaPlusSquare,
  FaEdit,
  FaMusic,
  FaGlassCheers,
  FaIndustry,
  FaQuestionCircle,
  FaTrophy,
  FaBriefcase,
  FaGraduationCap, 
  FaUsersCog, // Added for Our Team icon
  FaTasks,
  FaClock
} from "react-icons/fa";

import "./secretaryleftnav.css";


import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  FaInfoCircle,
  FaBullseye,
  
} from "react-icons/fa";




const SecretaryLeftNav = ({ sidebarOpen, setSidebarOpen, isMobile, isTablet, onNavClick }) => {
  
  const navigate = useNavigate();
  const location = useLocation();

 
  const [openSubmenu, setOpenSubmenu] = useState(null);
  const toggleSubmenu = (index) => {
    setOpenSubmenu(openSubmenu === index ? null : index);
  };

  // Automatically close sidebar when navigating on mobile or tablet views
  useEffect(() => {
    if (isMobile || isTablet) {
      setSidebarOpen(false);
    }
  }, [location.pathname, isMobile, isTablet, setSidebarOpen]);

  const handleItemClick = (e, path, isActive) => {
    if (onNavClick) {
      e.preventDefault();
      onNavClick(path);
    } else if (!isActive) {
      // Only close sidebar if navigating to a different page
      setSidebarOpen(false);
    }
  };

 const menuItems = [
      {
        icon: <FaTachometerAlt />,
        label: "DashBoard",
        path: "/AdminDashBoard",
        active: true,
      },
      
       {
         icon: <FaUsers />,
         label: "Administrative",
         submenu: [
           {
             label: "Our Director",
             path: "/OurDirector",
             icon: <FaPlusSquare />,
           },
           {
             label: "Our Deputy Director",
             path: "/OurDeputyDirector",
             icon: <FaPlusSquare />,
           },
           {
             label: "Our AD",
             path: "/OurAD",
             icon: <FaPlusSquare />,
           },
         ],
       },
         {
         icon: <FaUsers />,
         label: "Our Inspector",
         submenu: [
           {
             label: "Inspector List",
             path: "/InspList",
             icon: <FaPlusSquare />,
           },
           {
             label: "Block-wise List",
             path: "/BlockWiseList",
             icon: <FaPlusSquare />,
           },
            
         ],
       },
        {
         icon: <FaUsers />,
         label: "Schemes/Components ",
         submenu: [
           {
             label: "Central Sector Scheme",
             path: "/CentralSectorScheme",
             icon: <FaPlusSquare />,
           },
           {
             label: "State Sector Scheme",
             path: "/StateSectorScheme",
             icon: <FaPlusSquare />,
           },
           {
             label: "District Sector Scheme",
             path: "/DistrictSectorScheme",
             icon: <FaPlusSquare />,
           },
            
         ],
       },

        {
         icon: <FaUsers />,
         label: "Our Reports ",
         submenu: [
           {
             label: "Financial Report",
             path: "/OurDirector",
             icon: <FaPlusSquare />,
           },
           {
             label: "Physical Report",
             path: "/DistrictBudget",
             icon: <FaPlusSquare />,
           },
            {
             label: "District progress Report",
             path: "/DistrictBudget",
             icon: <FaPlusSquare />,
           },
            {
             label: "Fish Production",
             path: "/DistrictBudget",
             icon: <FaPlusSquare />,
           },
            {
             label: "Hatchery Report",
             path: "/DistrictBudget",
             icon: <FaPlusSquare />,
           },
             {
             label: "Angling Beat",
             path: "/DistrictBudget",
             icon: <FaPlusSquare />,
           },
            {
             label: "Seed Distribution",
             path: "/DistrictBudget",
             icon: <FaPlusSquare />,
           },
            
         ],
       },
      
       {
        icon: <FaTachometerAlt />,
        label: "Fish Stock",
        path: "/AdminDashBoard",
        active: true,
      },
         {
        icon: <FaTachometerAlt />,
        label: "Seed Request",
        path: "/AdminDashBoard",
        active: true,
      },
        {
        icon: <FaTachometerAlt />,
        label: "Feed Request",
        path: "/AdminDashBoard",
        active: true,
      },
        {
        icon: <FaTachometerAlt />,
        label: "Feedback",
        path: "/AdminDashBoard",
        active: true,
      },
      
     ];

  //  Auto-close sidebar when switching to mobile or tablet

  return (
    <>
      {/* Desktop Sidebar */}
      <div
        className={`user-left-nav ${sidebarOpen ? "sidebar-open" : "sidebar-closed"}`}
      >
        <div className="sidebar-header">
          {sidebarOpen ? (
            <div className="logo-container">
              <div className="logo">
                  Secretary Panel
              </div>
            </div>
          ) : (
            <div className="logo-container logo-collapsed">
            </div>
          )}
        </div>

        <Nav className="sidebar-nav flex-column">
          
         {menuItems
  .filter(item =>
    item.allowedRoles ? item.allowedRoles.includes(userRole) : true
  )
  .map((item, index) => (
    <div key={index}>
      {/* If submenu exists */}
      {item.submenu ? (
        <Nav.Link
          className={`nav-item ${item.active ? "active" : ""}`}
          onClick={() => toggleSubmenu(index)}
        >
          <span className="nav-icon">{item.icon}</span>
          <span className="nav-text">{item.label}</span>
          <span className="submenu-arrow">
            {openSubmenu === index ? <FaChevronDown /> : <FaChevronRight />}
          </span>
        </Nav.Link>
      ) : (
         <Link
           to={item.path}
           className={`nav-item nav-link ${item.active ? "active" : ""}`}
           onClick={(e) => handleItemClick(e, item.path, item.active)}
         >
           <span className="nav-icon">{item.icon}</span>
           <span className="nav-text">{item.label}</span>
         </Link>
      )}

      {/* Submenu */}
      {item.submenu && (
        <Collapse in={openSubmenu === index}>
          <div className="submenu-container-user">
            {item.submenu.map((subItem, subIndex) => (
                 <Link
                   key={subIndex}
                   to={subItem.path}
                   className="submenu-item-user nav-link"
                   onClick={(e) => handleItemClick(e, subItem.path, false)}
                 >
                   <span className="submenu-icon">{subItem.icon}</span>
                   <span className="nav-text br-text-sub">{subItem.label}</span>
                 </Link>
            ))}
          </div>
        </Collapse>
      )}
    </div>
  ))}

        </Nav>

        <div className="sidebar-footer">
          <Nav.Link
            className="nav-item logout-btn"
            onClick={() => {
              if (typeof logout === "function") {
                logout();
                navigate("/login");
              }
            }}
          >
            <span className="nav-icon">
              <FaSignOutAlt />
            </span>
            <span className="nav-text">Logout</span>
          </Nav.Link>
        </div>
      </div>

      {/*  Mobile / Tablet Sidebar (Offcanvas) */}
  <Offcanvas
  show={(isMobile || isTablet) && sidebarOpen}
  onHide={() => setSidebarOpen(false)}
  className="user-mobile-offcanvas"
  placement="start"
  backdrop={true}
  scroll={false}
  enforceFocus={false} //  ADD THIS LINE — fixes close button focus issue
>
  <Offcanvas.Header closeButton className="user-offcanvas-header">
    <Offcanvas.Title className="br-off-title">Menu</Offcanvas.Title>
  </Offcanvas.Header>

  <Offcanvas.Body className="user-offcanvas-body">
    <Nav className="flex-column">
      {menuItems.map((item, index) => (
        <div key={index}>
          {item.submenu ? (
            <Nav.Link
              className={`nav-item ${item.active ? "active" : ""}`}
              onClick={() => toggleSubmenu(index)}
            >
              <span className="nav-icon">{item.icon}</span>
              <span className="nav-text br-nav-text-mob">{item.label}</span>
              <span className="submenu-arrow">
                {openSubmenu === index ? <FaChevronDown /> : <FaChevronRight />}
              </span>
            </Nav.Link>
          ) : (
             <Link
               to={item.path}
               className={`nav-item nav-link ${item.active ? "active" : ""}`}
               onClick={(e) => handleItemClick(e, item.path, item.active)}
             >
               <span className="nav-icon">{item.icon}</span>
               <span className="nav-text br-nav-text-mob">{item.label}</span>
             </Link>
          )}

          {item.submenu && (
            <Collapse in={openSubmenu === index}>
              <div className="submenu-container-user">
                {item.submenu.map((subItem, subIndex) => (
                   <Link
                     key={subIndex}
                     to={subItem.path}
                     className="submenu-item nav-link"
                     onClick={(e) => handleItemClick(e, subItem.path, false)}
                   >
                     <span className="nav-text">{subItem.label}</span>
                   </Link>
                ))}
              </div>
            </Collapse>
          )}
        </div>
      ))}
    </Nav>
  </Offcanvas.Body>
</Offcanvas>

    </>
  );
};

export default SecretaryLeftNav;