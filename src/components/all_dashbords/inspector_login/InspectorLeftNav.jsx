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
  FaChartLine,
  FaFish,
  FaSeedling,
  FaCoins,
  FaClock
} from "react-icons/fa";

import "../../../../src/assets/css/adminleftnav.css";


import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  FaInfoCircle,
  FaBullseye,
  
} from "react-icons/fa";




const InspectorLeftNav = ({ sidebarOpen, setSidebarOpen, isMobile, isTablet, onNavClick }) => {
  
  const navigate = useNavigate();
  const location = useLocation();
  const isPathActive = (path) => path !== "#" && location.pathname === path;

 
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
        path: "/InspectorDashBoard",
        active: true,
      },
       {
        icon: <FaTachometerAlt />,
        label: "Our Fish Stock",
        path: "/InspectorFishStock",
        active: true,
      },
   {
        icon: <FaFish />,
        label: "Fish Production",
        path: "/InspectorFishProduction",
      },
    {
    icon: <FaBuilding />,
    label: "Our Hatchery",
    submenu: [
      {
        label: "Add Area & Type",
        path: "/InspectorHatcheryAreaType",
        icon: <FaPlusSquare />,
      },
      {
        label: "Ponds Details",
        path: "#",
        icon: <FaPlusSquare />,
      },
      {
        label: "Seed Production",
        path: "/InspectorSeedProduction",
        icon: <FaSeedling />,
      },
       {
        label: "Seed Distribution",
        path: "/InspectorSeedDistribution",
        icon: <FaSeedling />,
      },
    ],
  },
  {
        icon: <FaUsers />,
        label: "My Farmers",
        path: "/MyFarmers",
      
      },
       {
        icon: <FaTachometerAlt />,
        label: "Seed Request",
        path: "/SeedRequest",
      
      },
       {
        icon: <FaTachometerAlt />,
        label: "Feed Request",
        path: "/FeedRequest",
     
      },
        {
        icon: <FaTasks />,
        label: "Inspection",
        path: "/InspectorInspection",
       
      },
  
      {
    icon: <FaCoins />,
    label: "Financial/Physical",
    submenu: [
      {
        label: "Block Budget/Target",
        path: "/BlockBudgetTarget",
        icon: <FaPlusSquare />,
      },
      {
        label: "Budget/Target Stats",
        path: "/BudgetTargetStats",
        icon: <FaPlusSquare />,
      },
      {
        label: "Physical Log",
        path: "/InspectorPhysicalAchievementLog",
        icon: <FaBullseye />,
      },
       {
        label: "Financial Log",
        path: "/InspectorFinancialExpenditureLog",
        icon: <FaCoins />,
      },
    ],
  },
      
     ];

  const isSubmenuActive = (item) =>
    item.submenu?.some((subItem) => isPathActive(subItem.path)) || false;
  const activeSubmenuIndex = menuItems.findIndex(isSubmenuActive);

  useEffect(() => {
    if (activeSubmenuIndex >= 0) setOpenSubmenu(activeSubmenuIndex);
  }, [activeSubmenuIndex, location.pathname]);
     

  //  Auto-close sidebar when switching to mobile or tablet

  return (
    <>
      {/* Desktop Sidebar */}
      <div
        className={`user-left-nav inspector-navigation ${sidebarOpen ? "sidebar-open" : "sidebar-closed"}`}
      >
        <div className="sidebar-header">
          {sidebarOpen ? (
            <div className="logo-container">
              <div className="logo">
                  Inspector Panel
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
          className={`nav-item ${item.active || isSubmenuActive(item) ? "active" : ""}`}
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
           className={`nav-item nav-link ${isPathActive(item.path) ? "active" : ""}`}
           onClick={(e) => handleItemClick(e, item.path, isPathActive(item.path))}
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
                   className={`submenu-item-user nav-link ${isPathActive(subItem.path) ? "active" : ""}`}
                   onClick={(e) => handleItemClick(e, subItem.path, isPathActive(subItem.path))}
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
  className="user-mobile-offcanvas inspector-mobile-navigation"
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
              className={`nav-item ${item.active || isSubmenuActive(item) ? "active" : ""}`}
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
               className={`nav-item nav-link ${isPathActive(item.path) ? "active" : ""}`}
               onClick={(e) => handleItemClick(e, item.path, isPathActive(item.path))}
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
                     className={`submenu-item nav-link ${isPathActive(subItem.path) ? "active" : ""}`}
                     onClick={(e) => handleItemClick(e, subItem.path, isPathActive(subItem.path))}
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

export default InspectorLeftNav;