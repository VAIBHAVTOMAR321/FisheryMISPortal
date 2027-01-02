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

const DirectorLeftNav = ({ sidebarOpen, setSidebarOpen, isMobile, isTablet, onNavClick }) => {
  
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
        path: "/DirectorDashBoard",
      },
      {
        icon: <FaMapMarkedAlt />,
        label: "Our Regional Head",
        path: "/OurRegionalHead",
      },
      {
        icon: <FaIdBadge />,
        label: "Our AD",
        path: "/DirectorOurAD",
      },
    {
      icon: <FaUserTie />,
      label: "Our Inspector",
      submenu: [
        {
          icon: <FaIdBadge />,
          label: "Inspector List",
          path: "/DirectorInspectorList",
        },
        {
          icon: <FaListUl />,
          label: "Block-wise List",
          path: "/DirectorBlockwiseList",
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
          path: "/DirCentralSectorScheme",
        },
        {
          icon: <FaBuilding />,
          label: "State Sector Scheme",
          path: "/DirStateSectorScheme",
        },
         {
          icon: <FaBuilding />,
          label: "District Sector Scheme",
          path: "/DirDistrictSectorScheme",
        },
      ],
    },
    {
      icon: <FaHandshake />,
      label: "Cooperatives",
      path: "/DirCooperatives",
    },
    {
      icon: <FaChartBar />,
      label: "Our Reports",
      submenu: [
        {
          icon: <FaFileInvoiceDollar />,
          label: "Financial Report",
          path: "/DirFinancialReport",
        },
        {
          icon: <FaClipboardList />,
          label: "Physical Report",
          path: "/DirPhysicalReport",
        },
        {
          icon: <FaChartLine />,
          label: "District Progress Report",
          path: "/DirDistrictProgressReport",
        },
        {
          icon: <FaFish />,
          label: "Fish Production",
          path: "/DirFishProduction",
        },
        {
          icon: <FaWater />,
          label: "Hatchery Report",
          path: "/DirHatcheryReport",
        },
        // {
        //   icon: <FaMapMarkedAlt />,
        //   label: "Angling Beat",
        //   path: "/DirAnglingBeat",
        // },
        {
          icon: <FaSeedling />,
          label: "Seed Production",
          path: "/DirSeedProduction",
        },
        {
          icon: <FaTruck />,
          label: "Seed Distribution",
          path: "/DirSeedDistribution",
        },
      ],
    },
    {
      icon: <FaFish />,
      label: "Fish Stock",
      path: "/DirFishStock",
    },
    {
      icon: <FaUsers />,
      label: "My Farmers",
      path: "/DirMyfarmer",
    },
    {
      icon: <FaCloudDownloadAlt />,
      label: "Seed Request",
      path: "/DirSeedRequest",
    },
    {
      icon: <FaDrumstickBite />,
      label: "Feed Request",
      path: "/DirFeedRequest",
    },
    {
      icon: <FaComments />,
      label: "FeedBack",
      path: "/DirFeedBack",
    },
  ].map((item) => ({
    ...item,
    isActive: isItemActive(item, location.pathname),
  }));

  const activeMenuIndex = menuItems.findIndex((item) => item.isActive);

  useEffect(() => {
    setOpenSubmenu(activeMenuIndex >= 0 ? activeMenuIndex : null);
  }, [location.pathname, activeMenuIndex]);

  //  Auto-close sidebar when switching to mobile or tablet

  return (
    <>
      {/* Desktop Sidebar */}
      <div
        className={`user-left-nav director-navigation ${sidebarOpen ? "sidebar-open" : "sidebar-closed"}`}
      >
        <div className="sidebar-header">
          {sidebarOpen ? (
            <div className="logo-container">
              <div className="logo">
                  Director Panel
              </div>
            </div>
          ) : (
            <div className="logo-container logo-collapsed">
            </div>
          )}
        </div>

        <Nav className="sidebar-nav flex-column">
          
         {menuItems.map((item, index) => (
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
              navigate("/");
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
  className="user-mobile-offcanvas director-mobile-navigation"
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

export default DirectorLeftNav;