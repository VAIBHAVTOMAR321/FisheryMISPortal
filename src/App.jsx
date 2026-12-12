import React from "react";
import {
  Routes,
  Route,
  useLocation,
} from "react-router-dom";
import Home from "./components/home_layout/Home";

import NavBar from "./components/nav_bar/NavBar";

import DisDashBoard from "./components/all_dashbords/dis_admin/DisDashBoard";
import FinanceDashBoard from "./components/all_dashbords/finance_login/FinanceDashBoard";

import "bootstrap/dist/css/bootstrap.min.css";
import "./App.css";

import Footer from "./components/footer/Footer";
import MySchemes from "./components/all_dashbords/finance_login/my_scheme/MySchemes";
import HatcheryAdd from "./components/all_dashbords/finance_login/hatchery_details/HatcheryAdd";
import HistoryFinancialold from "./components/all_dashbords/finance_login/budget_history_old/HistoryFinancialold";
import BudgetScheme from "./components/all_dashbords/finance_login/budget_allotment 2026-27/BudgetScheme";
import DistrictBudget from "./components/all_dashbords/finance_login/budget_allotment 2026-27/DistrictBudget";
import ADDashBoard from "./components/all_dashbords/ad_login/ADDashBoard";
import ComponentBudgetPhy from "./components/all_dashbords/finance_login/budget_allotment 2026-27/ComponentBudgetPhy";
import HatcheryList from "./components/all_dashbords/ad_login/our_inspector/HatcheryList";
import InspectorList from "./components/all_dashbords/ad_login/our_inspector/InspectorList";
import BlockwiseList from "./components/all_dashbords/ad_login/our_inspector/BlockwiseList";
import HistoryPhysicalold from "./components/all_dashbords/finance_login/budget_history_old/HistoryPhysicalold";


// A wrapper component to conditionally render the NavBar
const AppContent = () => {
  const location = useLocation();
  const isDisRoute = ["/DisDashboard", "/FinanceDashBoard", "/MySchemes", "/HatcheryAdd", "/HistoryFinancialold", "/BudgetScheme", "/DistrictBudget", "/ADDashBoard", "/ComponentBudgetPhy", "/HatcheryList", "/InspectorList", "/BlockwiseList", "/HistoryPhysicalold"].some((route) =>
    location.pathname.startsWith(route)
  );

  return (
    <>
      {!isDisRoute && <NavBar />}
      <div className={!isDisRoute ? "main-content" : ""}>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<Home />} />
         

          {/* Dis Routes */}
          <Route path="/DisDashboard" element={<DisDashBoard />} />
          <Route path="/ADDashBoard" element={<ADDashBoard />} />
          <Route path="/FinanceDashboard" element={<FinanceDashBoard />} />
          <Route path="/MySchemes" element={<MySchemes />} />
          <Route path="/HatcheryAdd" element={<HatcheryAdd />} />
          <Route path="/HistoryFinancialold" element={<HistoryFinancialold />} />
          <Route path="/BudgetScheme" element={<BudgetScheme />} />
          <Route path="/DistrictBudget" element={<DistrictBudget />} />
          <Route path="/ComponentBudgetPhy" element={<ComponentBudgetPhy />} />
          <Route path="/HatcheryList" element={<HatcheryList />} />
          <Route path="/BlockwiseList" element={<BlockwiseList />} />
          <Route path="/InspectorList" element={<InspectorList />} />
          <Route path="/HistoryPhysicalold" element={<HistoryPhysicalold />} />
          
         
          
          
          {/* Add other Dis routes from DisLeftNav here as needed */}
        </Routes>
      </div>
      {!isDisRoute && <Footer />}
    </>
  );
};

function App() {
  return (
   
      <AppContent />
  
  );
}

export default App;