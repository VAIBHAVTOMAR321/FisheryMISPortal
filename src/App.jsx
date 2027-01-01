import React from "react";
import {
  Routes,
  Route,
  useLocation,
} from "react-router-dom";
import Home from "./components/home_layout/Home";

import NavBar from "./components/nav_bar/NavBar";


import FinanceDashBoard from "./components/all_dashbords/finance_login/FinanceDashBoard";

import "bootstrap/dist/css/bootstrap.min.css";
import "./App.css";
import "./assets/css/panel-navigation-themes.css";

import Footer from "./components/footer/Footer";
import MySchemes from "./components/all_dashbords/finance_login/my_scheme/MySchemes";
import HatcheryAdd from "./components/all_dashbords/finance_login/hatchery_details/HatcheryAdd";
import HistoryFinancialold from "./components/all_dashbords/finance_login/budget_history_old/HistoryFinancialold";
import BudgetScheme from "./components/all_dashbords/finance_login/budget_allotment 2026-27/BudgetScheme";
import DistrictBudget from "./components/all_dashbords/finance_login/budget_allotment 2026-27/DistrictBudget";
import ADDashBoard from "./components/all_dashbords/ad_login/ADDashBoard";
import InspectorDashBoard from "./components/all_dashbords/inspector_login/InspectorDashBoard";
import ComponentBudgetPhy from "./components/all_dashbords/finance_login/budget_allotment 2026-27/ComponentBudgetPhy";
import HatcheryList from "./components/all_dashbords/ad_login/our_inspector/HatcheryList";
import InspectorList from "./components/all_dashbords/ad_login/our_inspector/InspectorList";
import BlockwiseList from "./components/all_dashbords/ad_login/our_inspector/BlockwiseList";
import HistoryPhysicalold from "./components/all_dashbords/finance_login/budget_history_old/HistoryPhysicalold";
import DistrictSectorBudget from "./components/all_dashbords/ad_login/financial_budget/DistrictSectorBudget";
import BudgetReportFinancial from "./components/all_dashbords/ad_login/financial_budget/BudgetReportFinancial";
import BudgetReportPhysical from "./components/all_dashbords/ad_login/financial_budget/BudgetReportPhysical";
import BudgetDistrictExpenditure from "./components/all_dashbords/ad_login/financial_budget/BudgetDistrictExpenditure";
import BudgetBlockAllotment from "./components/all_dashbords/ad_login/financial_budget/BudgetBlockAllotment";
import FarmerList from "./components/all_dashbords/ad_login/farmer/FarmerList";
import ADFeedRequest from "./components/all_dashbords/ad_login/farmer/ADFeedRequest";
import ADSeedRequest from "./components/all_dashbords/ad_login/farmer/ADSeedRequest";
import InspectionDetails from "./components/all_dashbords/ad_login/farmer/InspectionDetails";
import AnglingBeats from "./components/all_dashbords/ad_login/entry_history/AnglingBeats";
import FishStock from "./components/all_dashbords/ad_login/entry_history/FishStock";
import OurHatcheries from "./components/all_dashbords/ad_login/entry_history/OurHatcheries";
import StatsEntryHistory from "./components/all_dashbords/ad_login/entry_history/StatsEntryHistory";
import AddFarmer from "./components/all_dashbords/finance_login/farmer_entry/AddFarmer";
import FarmerDashBoard from "./components/all_dashbords/farmer_login/FarmerDashBoard";
import MyFarmers from "./components/all_dashbords/inspector_login/MyFarmers/MyFarmers";
import FarmerAddFish from "./components/all_dashbords/farmer_login/FarmerFish/FarmerAddFish";
import FarmerFeedRequest from "./components/all_dashbords/farmer_login/FarmerFeedRequest/FarmerFeedRequest";
import FarmerSeedRequest from "./components/all_dashbords/farmer_login/FarmerSeedRequest/FarmerSeedRequest";
import SeedRequest from "./components/all_dashbords/inspector_login/FeedSeedRequest/SeedRequest";
import FeedRequest from "./components/all_dashbords/inspector_login/FeedSeedRequest/FeedRequest";
import BlockBudgetTarget from "./components/all_dashbords/inspector_login/BlockBudgetTarget/BlockBudgetTarget";
import BudgetTargetStats from "./components/all_dashbords/inspector_login/BlockBudgetTarget/BudgetTargetStats";
import InspectorInspection from "./components/all_dashbords/inspector_login/InspectorInspection/InspectorInspection";
import FarmerInspection from "./components/all_dashbords/farmer_login/FarmerInspection/FarmerInspection";
import InspectorFishStock from "./components/all_dashbords/inspector_login/InspectorFishStock/InspectorFishStock";
import InspectorFishProduction from "./components/all_dashbords/inspector_login/InspectorFishProduction";
import InspectorPhysicalAchievementLog from "./components/all_dashbords/inspector_login/InspectorPhysicalAchievementLog";
import InspectorFinancialExpenditureLog from "./components/all_dashbords/inspector_login/InspectorFinancialExpenditureLog";
import AddAreaType from "./components/all_dashbords/inspector_login/OurHacheries/AddAreaType";
import InspectorSeedProduction from "./components/all_dashbords/inspector_login/InspectorSeedProduction";
import InspectorSeedDistribution from "./components/all_dashbords/inspector_login/InspectorSeedDistribution";
import DDdashBoard from "./components/all_dashbords/dd_login/DDdashBoard";
import DirectorDashBoard from "./components/all_dashbords/director_login/DirectorDashBoard";
import OurRegionalHead from "./components/all_dashbords/director_login/OurRegionalHead";
import OurDirector from "./components/all_dashbords/secretary_login/administrative/OurDirector";
import SecretaryDashBoard from "./components/all_dashbords/secretary_login/SecretaryDashBoard";
import OurAD from "./components/all_dashbords/secretary_login/administrative/OurAD";
import OurDeputyDirector from "./components/all_dashbords/secretary_login/administrative/OurDeputyDirector";
import BlockWiseList from "./components/all_dashbords/secretary_login/our_inspector/BlockWiseList";
import InspList from "./components/all_dashbords/secretary_login/our_inspector/InspList";
import DistrictSectorScheme from "./components/all_dashbords/secretary_login/schemes_components/DistrictSectorScheme";
import StateSectorScheme from "./components/all_dashbords/secretary_login/schemes_components/StateSectorScheme";
import CentralSectorScheme from "./components/all_dashbords/secretary_login/schemes_components/CentralSectorScheme";

import DDBlockwiseList from "./components/all_dashbords/dd_login/our_inspector/DDBlockwiseList";
import OurInsPector from "./components/all_dashbords/dd_login/our_inspector/OurInsPector";
import DDMyfarmer from "./components/all_dashbords/dd_login/DDMyfarmer";
import DDseedRequest from "./components/all_dashbords/dd_login/DDseedRequest";
import DDfeedRequest from "./components/all_dashbords/dd_login/DDfeedRequest";
import DDFishStock from "./components/all_dashbords/dd_login/DDFishStock";
import DDAnglingBeat from "./components/all_dashbords/dd_login/our_reports/DDAnglingBeat";
import DDDistrictprogressReport from "./components/all_dashbords/dd_login/our_reports/DDDistrictprogressReport";
import DDFinancialReport from "./components/all_dashbords/dd_login/our_reports/DDFinancialReport";
import DDFishProduction from "./components/all_dashbords/dd_login/our_reports/DDFishProduction";
import DDHatcheryReport from "./components/all_dashbords/dd_login/our_reports/DDHatcheryReport";
import DDPhysicalReport from "./components/all_dashbords/dd_login/our_reports/DDPhysicalReport";
import DDSeedDistribution from "./components/all_dashbords/dd_login/our_reports/DDSeedDistribution";
import DDSeedProduction from "./components/all_dashbords/dd_login/our_reports/DDSeedProduction";
import DDFeedBack from "./components/all_dashbords/dd_login/DDFeedBack";
import DDCooperatives from "./components/all_dashbords/dd_login/DDCooperatives";
import DDDistrictSectorScheme from "./components/all_dashbords/dd_login/scheme_events/DDDistrictSectorScheme";
import DDStateSectorScheme from "./components/all_dashbords/dd_login/scheme_events/DDStateSectorScheme";
import DDCentralSectorScheme from "./components/all_dashbords/dd_login/scheme_events/DDCentralSectorScheme";
import ADList from "./components/all_dashbords/dd_login/ad_list/ADList";
import DirectorOurAD from "./components/all_dashbords/director_login/dir_our_ad/DirectorOurAD";
import DirectorInspectorList from "./components/all_dashbords/director_login/dir_our_inspector/DirectorInspectorList";
import DirectorBlockwiseList from "./components/all_dashbords/director_login/dir_our_inspector/DirectorBlockwiseList";
import DirCentralSectorScheme from "./components/all_dashbords/director_login/schemes/DirCentralSectorScheme";
import DirStateSectorScheme from "./components/all_dashbords/director_login/schemes/DirStateSectorScheme";
import DirDistrictSectorScheme from "./components/all_dashbords/director_login/schemes/DirDistrictSectorScheme";
import DirHatcheryReport from "./components/all_dashbords/director_login/reports/DirHatcheryReport";
import {
  DirAnglingBeat,
  DirCooperatives,
  DirDistrictProgressReport,
  DirFeedBack,
  DirFeedRequest,
  DirFinancialReport,
  DirFishProduction,
  DirFishStock,
  DirMyfarmer,
  DirPhysicalReport,
  DirSeedDistribution,
  DirSeedProduction,
  DirSeedRequest,
} from "./components/all_dashbords/director_login/DirectorDDPages";
import {
  SecretaryAnglingBeat,
  SecretaryBlockwiseList,
  SecretaryCentralSectorScheme,
  SecretaryCooperatives,
  SecretaryDistrictProgressReport,
  SecretaryDistrictSectorScheme,
  SecretaryFeedback,
  SecretaryFeedRequest,
  SecretaryFinancialReport,
  SecretaryFishProduction,
  SecretaryFishStock,
  SecretaryHatcheryReport,
  SecretaryInspectorList,
  SecretaryMyFarmers,
  SecretaryOurAD,
  SecretaryPhysicalReport,
  SecretaryRegionalHeads,
  SecretarySeedDistribution,
  SecretarySeedProduction,
  SecretarySeedRequest,
  SecretaryStateSectorScheme,
} from "./components/all_dashbords/secretary_login/SecretaryDirectorPages";
// A wrapper component to conditionally render the NavBar
const AppContent = () => {
  const location = useLocation();
  const isDisRoute = ["/DDdashBoard","/DirStateSectorScheme","/DirHatcheryReport","/DirDistrictSectorScheme","/DirectorInspectorList","/DirCentralSectorScheme","/DirectorBlockwiseList","/DirectorOurAD","/OurRegionalHead","/DirCooperatives","/DirFinancialReport","/DirPhysicalReport","/DirDistrictProgressReport","/DirFishProduction","/DirAnglingBeat","/DirSeedProduction","/DirSeedDistribution","/DirFishStock","/DirMyfarmer","/DirSeedRequest","/DirFeedRequest","/DirFeedBack", "/ADList","/FarmerList","/InspectionDetails", "/DirectorDashBoard", "/SecretaryRegionalHeads","/SecretaryOurAD","/SecretaryInspectorList","/SecretaryBlockwiseList","/SecretaryCentralSectorScheme","/SecretaryStateSectorScheme","/SecretaryDistrictSectorScheme","/SecretaryCooperatives","/SecretaryFinancialReport","/SecretaryPhysicalReport","/SecretaryDistrictProgressReport","/SecretaryFishProduction","/SecretaryHatcheryReport","/SecretaryAnglingBeat","/SecretarySeedProduction","/SecretarySeedDistribution","/SecretaryFishStock","/SecretaryMyFarmers","/SecretarySeedRequest","/SecretaryFeedRequest","/SecretaryFeedback", "/DDCentralSectorScheme", "/DDDistrictSectorScheme", "/DDStateSectorScheme", "/DDCooperatives", "/DDFeedBack", "/DDSeedProduction", "/DDSeedDistribution", "/DDPhysicalReport", "/DDHatcheryReport", "/DDFishProduction", "/DDDistrictprogressReport", "/DDFinancialReport", "/OurInsPector", "/DDAnglingBeat", "/DDFishStock", "/DDfeedRequest", "/DDseedRequest", "/DDMyfarmer", "/FeedRequest", "/DDBlockwiseList","/SeedRequest","/AddFarmer", "/FarmerInspection","/InspectorFishStock","/InspectorFishProduction","/InspectorSeedProduction","/InspectorSeedDistribution","/InspectorPhysicalAchievementLog","/InspectorFinancialExpenditureLog","/InspectorHatcheryAreaType","/BudgetTargetStats", "/InspectorInspection","/MyFarmers","/BlockBudgetTarget","/FarmerAddFish","/ADFeedRequest","/ADSeedRequest","/FarmerFeedRequest","/FarmerSeedRequest", "/InspectorDashBoard", "/FinanceDashBoard", "/MySchemes", "/HatcheryAdd", "/HistoryFinancialold", "/BudgetScheme", "/DistrictBudget", "/ADDashBoard", "/ComponentBudgetPhy", "/HatcheryList", "/InspectorList", "/BlockwiseList", "/HistoryPhysicalold", "/DistrictSectorBudget", "/BudgetReportFinancial",  "/BudgetReportPhysical", "/BudgetDistrictExpenditure", "/BudgetBlockAllotment", "/StatsEntryHistory","/AnglingBeats","/FishStock","/OurHatcheries","/FarmerDashBoard", "/OurDirector","/SecretaryDashBoard","/OurAD","/OurDeputyDirector","/BlockWiseList", "/InspList", "/DistrictSectorScheme", "/StateSectorScheme"].some((route) =>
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
        
    
<Route path="/ADList" element={<ADList />} />
<Route path="/DDCentralSectorScheme" element={<DDCentralSectorScheme />} />
<Route path="/DDCooperatives" element={<DDCooperatives />} />
<Route path="/DDStateSectorScheme" element={<DDStateSectorScheme />} />
<Route path="/DDStateSectorScheme" element={<DDStateSectorScheme />} />
<Route path="/DDDistrictSectorScheme" element={<DDDistrictSectorScheme />} />
<Route path="/DDFeedBack" element={<DDFeedBack />} />
<Route path="/DDSeedProduction" element={<DDSeedProduction />} />
<Route path="/DDSeedDistribution" element={<DDSeedDistribution />} />
<Route path="/DDPhysicalReport" element={<DDPhysicalReport />} />
<Route path="/DDHatcheryReport" element={<DDHatcheryReport />} />
<Route path="/DDHatcheryReport" element={<DDHatcheryReport />} />
<Route path="/DDFishProduction" element={<DDFishProduction />} />
<Route path="/DDFinancialReport" element={<DDFinancialReport />} />
<Route path="/DDAnglingBeat" element={<DDAnglingBeat />} />
<Route path="/DDDistrictprogressReport" element={<DDDistrictprogressReport />} />
<Route path="/DDFishStock" element={<DDFishStock />} />
<Route path="/DDfeedRequest" element={<DDfeedRequest />} />
<Route path="/DDseedRequest" element={<DDseedRequest />} />
<Route path="/DDMyfarmer" element={<DDMyfarmer />} />
<Route path="/OurInsPector" element={<OurInsPector />} />
<Route path="/DDBlockwiseList" element={<DDBlockwiseList />} />

<Route path="/CentralSectorScheme" element={<CentralSectorScheme />} />
<Route path="/StateSectorScheme" element={<StateSectorScheme />} />
<Route path="/DistrictSectorScheme" element={<DistrictSectorScheme />} />
<Route path="/InspList" element={<InspList />} />
<Route path="/BlockWiseList" element={<BlockWiseList />} />
<Route path="/OurDeputyDirector" element={<OurDeputyDirector />} />
<Route path="/OurAD" element={<OurAD />} />
<Route path="/SecretaryDashBoard" element={<SecretaryDashBoard />} />
<Route path="/SecretaryRegionalHeads" element={<SecretaryRegionalHeads />} />
<Route path="/SecretaryOurAD" element={<SecretaryOurAD />} />
<Route path="/SecretaryInspectorList" element={<SecretaryInspectorList />} />
<Route path="/SecretaryBlockwiseList" element={<SecretaryBlockwiseList />} />
<Route path="/SecretaryCentralSectorScheme" element={<SecretaryCentralSectorScheme />} />
<Route path="/SecretaryStateSectorScheme" element={<SecretaryStateSectorScheme />} />
<Route path="/SecretaryDistrictSectorScheme" element={<SecretaryDistrictSectorScheme />} />
<Route path="/SecretaryCooperatives" element={<SecretaryCooperatives />} />
<Route path="/SecretaryFinancialReport" element={<SecretaryFinancialReport />} />
<Route path="/SecretaryPhysicalReport" element={<SecretaryPhysicalReport />} />
<Route path="/SecretaryDistrictProgressReport" element={<SecretaryDistrictProgressReport />} />
<Route path="/SecretaryFishProduction" element={<SecretaryFishProduction />} />
<Route path="/SecretaryHatcheryReport" element={<SecretaryHatcheryReport />} />
<Route path="/SecretaryAnglingBeat" element={<SecretaryAnglingBeat />} />
<Route path="/SecretarySeedProduction" element={<SecretarySeedProduction />} />
<Route path="/SecretarySeedDistribution" element={<SecretarySeedDistribution />} />
<Route path="/SecretaryFishStock" element={<SecretaryFishStock />} />
<Route path="/SecretaryMyFarmers" element={<SecretaryMyFarmers />} />
<Route path="/SecretarySeedRequest" element={<SecretarySeedRequest />} />
<Route path="/SecretaryFeedRequest" element={<SecretaryFeedRequest />} />
<Route path="/SecretaryFeedback" element={<SecretaryFeedback />} />
<Route path="/OurDirector" element={<OurDirector />} />
<Route path="/DDdashBoard" element={<DDdashBoard />} />
<Route path="/DirectorDashBoard" element={<DirectorDashBoard />} />
<Route path="/OurRegionalHead" element={<OurRegionalHead />} />
<Route path="/InspectorDashBoard" element={<InspectorDashBoard />} />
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
          <Route path="/BudgetDistrictExpenditure" element={<BudgetDistrictExpenditure />} />
          <Route path="/BudgetBlockAllotment" element={<BudgetBlockAllotment />} />
          <Route path="/BudgetReportPhysical" element={<BudgetReportPhysical />} />
          <Route path="/BudgetReportFinancial" element={<BudgetReportFinancial />} />
          <Route path="/DistrictSectorBudget" element={<DistrictSectorBudget />} />
          <Route path="/FarmerList" element={<FarmerList />} />
          <Route path="/ADFeedRequest" element={<ADFeedRequest />} />
          <Route path="/InspectionDetails" element={<InspectionDetails />} />
          <Route path="/ADSeedRequest" element={<ADSeedRequest />} />
          <Route path="/AnglingBeats" element={<AnglingBeats />} />
          <Route path="/FishStock" element={<FishStock />} />
          <Route path="/OurHatcheries" element={<OurHatcheries />} />
          <Route path="/StatsEntryHistory" element={<StatsEntryHistory />} />
          <Route path="/AddFarmer" element={<AddFarmer />} />
          <Route path="/FarmerDashBoard" element={<FarmerDashBoard />} />
          <Route path="/MyFarmers" element={<MyFarmers />} />
          <Route path="/FarmerAddFish" element={<FarmerAddFish />} />
          <Route path="/FarmerFeedRequest" element={<FarmerFeedRequest />} />
          <Route path="/FarmerSeedRequest" element={<FarmerSeedRequest />} />
          <Route path="/FeedRequest" element={<FeedRequest />} />
          <Route path="/SeedRequest" element={<SeedRequest />} />
          <Route path="/BlockBudgetTarget" element={<BlockBudgetTarget />} />
          <Route path="/BudgetTargetStats" element={<BudgetTargetStats />} />
          <Route path="/InspectorInspection" element={<InspectorInspection />} />
          <Route path="/FarmerInspection" element={<FarmerInspection />} />
          <Route path="/InspectorFishStock" element={<InspectorFishStock />} />
          <Route path="/InspectorFishProduction" element={<InspectorFishProduction />} />
          <Route path="/InspectorSeedProduction" element={<InspectorSeedProduction />} />
          <Route path="/InspectorSeedDistribution" element={<InspectorSeedDistribution />} />
          <Route path="/InspectorPhysicalAchievementLog" element={<InspectorPhysicalAchievementLog />} />
          <Route path="/InspectorFinancialExpenditureLog" element={<InspectorFinancialExpenditureLog />} />
          <Route path="/InspectorHatcheryAreaType" element={<AddAreaType />} />
          <Route path="/DirectorOurAD" element={<DirectorOurAD />} />
          <Route path="/DirectorInspectorList" element={<DirectorInspectorList />} />
          <Route path="/DirectorBlockwiseList" element={<DirectorBlockwiseList />} />
          <Route path="/DirCentralSectorScheme" element={<DirCentralSectorScheme />} />
          <Route path="/DirStateSectorScheme" element={<DirStateSectorScheme />} />
          <Route path="/DirDistrictSectorScheme" element={<DirDistrictSectorScheme />} />
          <Route path="/DirHatcheryReport" element={<DirHatcheryReport />} />
          <Route path="/DirCooperatives" element={<DirCooperatives />} />
          <Route path="/DirFinancialReport" element={<DirFinancialReport />} />
          <Route path="/DirPhysicalReport" element={<DirPhysicalReport />} />
          <Route path="/DirDistrictProgressReport" element={<DirDistrictProgressReport />} />
          <Route path="/DirFishProduction" element={<DirFishProduction />} />
          <Route path="/DirAnglingBeat" element={<DirAnglingBeat />} />
          <Route path="/DirSeedProduction" element={<DirSeedProduction />} />
          <Route path="/DirSeedDistribution" element={<DirSeedDistribution />} />
          <Route path="/DirFishStock" element={<DirFishStock />} />
          <Route path="/DirMyfarmer" element={<DirMyfarmer />} />
          <Route path="/DirSeedRequest" element={<DirSeedRequest />} />
          <Route path="/DirFeedRequest" element={<DirFeedRequest />} />
          <Route path="/DirFeedBack" element={<DirFeedBack />} />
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