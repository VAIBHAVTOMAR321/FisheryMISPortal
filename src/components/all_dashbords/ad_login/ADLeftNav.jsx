import React, { useState, useEffect } from "react";
import { Nav, Offcanvas, Collapse } from "react-bootstrap";
import {
  FaTachometerAlt,
  FaSignOutAlt,
  FaChevronDown,
  FaChevronRight,
  FaChartBar,
  FaFish,
  FaEgg,
  FaMapMarkedAlt,
  FaUserTie,
  FaListUl,
  FaMap,
  FaUserFriends,
  FaUsers,
  FaSeedling,
  FaBoxOpen,
  FaClipboardCheck,
  FaWallet,
  FaPiggyBank,
  FaChartLine,
  FaFileAlt,
  FaFileInvoiceDollar,
} from "react-icons/fa";
import "../ad_login/adleftnav.css";


import { Link, useNavigate, useLocation } from "react-router-dom";





const ADLeftNav = ({ sidebarOpen, setSidebarOpen, isMobile, isTablet, onNavClick, userRole = "admin", logout }) => {
  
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
        path: "/ADDashBoard",
        active: true,
      },
      // {
      //   icon: <FaChartBar />,
      //   label: "Our Stats",
      //   path: "/StatsEntryHistory",
      //   active: true,
      // },
       {
        icon: <FaFish />,
        label: "Fish Stock",
        path: "/FishStock",
        active: true,
      },

      {
        icon: <FaEgg />,
        label: "Our Hatchery",
        path: "/OurHatcheries",
        active: true,
      },
      //  {
      //   icon: <FaMapMarkedAlt />,
      //   label: "Angling Beats",
      //   path: "/AnglingBeats",
      //   active: true,
      // },
      {
          icon: <FaUserTie />,
          label: "Our Inspector",
          submenu: [
            {
              label: "Inspector List",
              path: "/InspectorList",
              icon: <FaListUl />,
            },

            // {
            //   label: "Block-wise List",
            //   path: "/BlockwiseList",
            //   icon: <FaMap />,
            // },
            //  {
            //   label: "Hatchery List",
            //   path: "/HatcheryList",
            //   icon: <FaEgg />,
            // },
          ],
        },
      
         {
          icon: <FaUserFriends />,
          label: "Farmer",
          submenu: [
            {
              label: "My Farmers",
              path: "/FarmerList",
              icon: <FaUsers />,
            },

            {
              label: "Seed Request",
              path: "/ADSeedRequest",
              icon: <FaSeedling />,
            },
             {
              label: "Feed Request",
              path: "/ADFeedRequest",
              icon: <FaBoxOpen />,
            },
            {
              label: "Inspection",
              path: "/InspectionDetails",
              icon: <FaClipboardCheck />,
            },
              
          ],
        },

          {
          icon: <FaWallet />,
          label: "Financial Budget",
          submenu: [
            {
              label: "District Sector Budget",
              path: "/DistrictSectorBudget",
              icon: <FaPiggyBank />,
            },
  {
              label: "District Exp./Ach.",
              path: "/BudgetDistrictExpenditure",
              icon: <FaChartLine />,
            },
            {
              label: "Budget Allot to Block.",
              path: "/BudgetBlockAllotment",
              icon: <FaChartLine />,
            },
  
  {
              label: "Physical Log",
              path: "/BudgetReportPhysical",
              icon: <FaFileAlt />,
            },
            {
              label: "Financial Log",
              path: "/BudgetReportFinancial",
              icon: <FaFileInvoiceDollar />,
            },

           
          ],
        },
      
      
      
      
     ];

  //  Auto-close sidebar when switching to mobile or tablet

  return (
    <>
      {/* Desktop Sidebar */}
      <div
        className={`user-left-nav ad-navigation ${sidebarOpen ? "sidebar-open" : "sidebar-closed"}`}
      >
        <div className="sidebar-header">
          {sidebarOpen ? (
            <div className="logo-container">
              <div className="logo">
                  AD District Panel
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
              }
              navigate("/login");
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
  className="user-mobile-offcanvas ad-mobile-navigation"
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

export default ADLeftNav;