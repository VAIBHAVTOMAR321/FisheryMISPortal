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
  FaListUl,
  FaIdBadge,
  FaBook,
  FaHandshake,
  FaChartLine,
  FaTruck,
  FaCloudDownloadAlt,
  FaDrumstickBite,
  FaComments,
} from "react-icons/fa";

import "../../../../src/assets/css/adminleftnav.css";


import { Link, useNavigate, useLocation } from "react-router-dom";

const normalizePath = (path) => (path && path !== "/" ? path.replace(/\/+$/, "") : "/");

const isPathActive = (path, currentPath) => {
  if (!path) return false;
  const current = normalizePath(currentPath);
  const target = normalizePath(path);
  return current === target || current.startsWith(`${target}/`);
};

const isItemActive = (item, currentPath) =>
  item.path
    ? isPathActive(item.path, currentPath)
    : Boolean(item.submenu?.some((subItem) => isPathActive(subItem.path, currentPath)));





const DDLeftnav = ({ sidebarOpen, setSidebarOpen, isMobile, isTablet, onNavClick }) => {
  
  const navigate = useNavigate();
  const location = useLocation();

 
  const [openSubmenu, setOpenSubmenu] = useState(null);
  const toggleSubmenu = (index) => {
    setOpenSubmenu((previous) => (previous === index ? null : index));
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
      },
      {
        icon: <FaIdBadge />,
        label: "Our AD",
        path: "/ADList",
      },
      
    {
      icon: <FaUserTie />,
      label: "Our Inspector",
      submenu: [
        {
          icon: <FaIdBadge />,
          label: "Inspector List",
          path: "/OurInsPector",
        },
        {
          icon: <FaListUl />,
          label: "Block-wise List",
          path: "/DDBlockwiseList",
        },
      ],
    },
    {
      icon: <FaBook />,
      label: "योजना/कार्यक्रम",
      submenu: [
        {
          icon: <FaLandmark />,
          label: "Central Sector Scheme",
          path: "/DDCentralSectorScheme",
        },
        {
          icon: <FaBuilding />,
          label: "State Sector Scheme",
          path: "/DDStateSectorScheme",
        },
        {
          icon: <FaMapMarkedAlt />,
          label: "District Sector Scheme",
          path: "/DDDistrictSectorScheme",
        },
      ],
    },
    {
      icon: <FaHandshake />,
      label: "Cooperatives",
      path: "/DDCooperatives",
    },
    {
      icon: <FaChartBar />,
      label: "Our Reports",
      submenu: [
        {
          icon: <FaFileInvoiceDollar />,
          label: "Financial Report",
          path: "/DDFinancialReport",
        },
        {
          icon: <FaClipboardList />,
          label: "Physical Report",
          path: "/DDPhysicalReport",
        },
        {
          icon: <FaChartLine />,
          label: "District Progress Report",
          path: "/DDDistrictprogressReport",
        },
        {
          icon: <FaFish />,
          label: "Fish Production",
          path: "/DDFishProduction",
        },
        {
          icon: <FaWater />,
          label: "Hatchery Report",
          path: "/DDHatcheryReport",
        },
        // {
        //   icon: <FaTractor />,
        //   label: "Angling Beat",
        //   path: "/DDAnglingBeat",
        // },
        {
          icon: <FaSeedling />,
          label: "Seed Production",
          path: "/DDSeedProduction",
        },
        {
          icon: <FaTruck />,
          label: "Seed Distribution",
          path: "/DDSeedDistribution",
        },
      ],
    },
    {
      icon: <FaFish />,
      label: "Fish Stock",
      path: "/DDFishStock",
    },
    {
      icon: <FaUsers />,
      label: "My Farmers",
      path: "/DDMyfarmer",
    },
    {
      icon: <FaCloudDownloadAlt />,
      label: "Seed Request",
      path: "/DDseedRequest",
    },
    {
      icon: <FaDrumstickBite />,
      label: "Feed Request",
      path: "/DDfeedRequest",
    },
     {
      icon: <FaComments />,
      label: "FeedBack",
      path: "/DDFeedBack",
    },
  ].map((item) => ({
    ...item,
    isActive: isItemActive(item, location.pathname),
  }));

  const activeMenuIndex = menuItems.findIndex((item) => item.isActive);

  // Keep the active section open whenever the route changes
  useEffect(() => {
    setOpenSubmenu(activeMenuIndex >= 0 ? activeMenuIndex : null);
  }, [location.pathname, activeMenuIndex]);

  //  Auto-close sidebar when switching to mobile or tablet

  return (
    <>
      {/* Desktop Sidebar */}
      <div
        className={`user-left-nav dd-navigation ${sidebarOpen ? "sidebar-open" : "sidebar-closed"}`}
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
          className={`nav-item ${item.isActive ? "active" : ""}`}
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
           className={`nav-item nav-link ${item.isActive ? "active" : ""}`}
           onClick={(e) => handleItemClick(e, item.path, item.isActive)}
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
                   className={`submenu-item-user nav-link ${isPathActive(subItem.path, location.pathname) ? "active" : ""}`}
                   onClick={(e) => handleItemClick(e, subItem.path, isPathActive(subItem.path, location.pathname))}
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
  className="user-mobile-offcanvas dd-mobile-navigation"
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
              className={`nav-item ${item.isActive ? "active" : ""}`}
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
               className={`nav-item nav-link ${item.isActive ? "active" : ""}`}
               onClick={(e) => handleItemClick(e, item.path, item.isActive)}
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
                    className={`submenu-item-user nav-link ${isPathActive(subItem.path, location.pathname) ? "active" : ""}`}
                    onClick={(e) => handleItemClick(e, subItem.path, isPathActive(subItem.path, location.pathname))}
                  >
                    <span className="submenu-icon">{subItem.icon}</span>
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