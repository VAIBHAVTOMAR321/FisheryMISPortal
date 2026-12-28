import React, { useState, useEffect } from "react";
import { Nav, Offcanvas, Collapse } from "react-bootstrap";
import {
  FaTachometerAlt,
  FaSignOutAlt,
  FaChevronDown,
  FaChevronRight,
  FaUsers,
  FaUserTie,
  FaFish,
  FaChartBar,
  FaSeedling,
  FaWater,
  FaFileInvoiceDollar,
  FaClipboardList,
  FaBuilding,
  FaLandmark,
  FaMapMarkedAlt,
  FaFileAlt,
  FaTractor,
} from "react-icons/fa";

import "../../../../src/assets/css/adminleftnav.css";


import { Link, useNavigate, useLocation } from "react-router-dom";





const DDLeftnav = ({ sidebarOpen, setSidebarOpen, isMobile, isTablet, onNavClick }) => {
  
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
        path: "/DDdashBoard",
        active: true,
      },
       {
      icon: <FaUserTie />,
      label: "Our AD",
      submenu: [
        {
          icon: <FaUsers />,
          label: "AD List",
          path: "https://fisheriesuk.in/fishery_mis/region/ad_page.php",
        },
      ],
    },
    {
      icon: <FaUsers />,
      label: "Our Inspector",
      submenu: [
        {
          icon: <FaUserTie />,
          label: "Inspector List",
          path: "https://fisheriesuk.in/fishery_mis/region/ins_page.php",
        },
        {
          icon: <FaBuilding />,
          label: "Block-wise List",
          path: "https://fisheriesuk.in/fishery_mis/region/block_ins_page.php",
        },
      ],
    },
    {
      icon: <FaSeedling />,
      label: "योजना/कार्यक्रम",
      submenu: [
        {
          icon: <FaLandmark />,
          label: "Central Sector Scheme",
          path: "https://fisheriesuk.in/fishery_mis/region/yojana_center.php",
        },
        {
          icon: <FaBuilding />,
          label: "State Sector Scheme",
          path: "https://fisheriesuk.in/fishery_mis/region/yojana_state.php",
        },
        {
          icon: <FaMapMarkedAlt />,
          label: "District Sector Scheme",
          path: "https://fisheriesuk.in/fishery_mis/region/yojana_district.php",
        },
      ],
    },
    {
      icon: <FaUsers />,
      label: "Cooperatives",
      path: "https://fisheriesuk.in/fishery_mis/region/monthly.php",
    },
    {
      icon: <FaChartBar />,
      label: "Our Reports",
      submenu: [
        {
          icon: <FaFileInvoiceDollar />,
          label: "Financial Report",
          path: "https://fisheriesuk.in/fishery_mis/region/report_fin.php",
        },
        {
          icon: <FaClipboardList />,
          label: "Physical Report",
          path: "https://fisheriesuk.in/fishery_mis/region/report_phy.php",
        },
        {
          icon: <FaChartBar />,
          label: "District Progress Report",
          path: "https://fisheriesuk.in/fishery_mis/region/report_dist.php",
        },
        {
          icon: <FaFish />,
          label: "Fish Production",
          path: "https://fisheriesuk.in/fishery_mis/region/report_fish.php",
        },
        {
          icon: <FaWater />,
          label: "Hatchery Report",
          path: "https://fisheriesuk.in/fishery_mis/region/report_hatc.php",
        },
        {
          icon: <FaTractor />,
          label: "Angling Beat",
          path: "https://fisheriesuk.in/fishery_mis/region/angling.php",
        },
        {
          icon: <FaSeedling />,
          label: "Seed Production",
          path: "https://fisheriesuk.in/fishery_mis/region/report_seed_prod.php",
        },
        {
          icon: <FaFileAlt />,
          label: "Seed Distribution",
          path: "https://fisheriesuk.in/fishery_mis/region/report_seed_dist.php",
        },
      ],
    },
    {
      icon: <FaFish />,
      label: "Fish Stock",
      path: "https://fisheriesuk.in/fishery_mis/region/fish_stock.php",
    },
    {
      icon: <FaUsers />,
      label: "My Farmers",
      path: "https://fisheriesuk.in/fishery_mis/region/farmer.php",
    },
    {
      icon: <FaWater />,
      label: "Seed Request",
      path: "https://fisheriesuk.in/fishery_mis/region/seed_req.php",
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
                  DD Panel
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

export default DDLeftnav;