import React from "react";
import SecretaryLeftNav from "./SecretaryLeftNav";
import SecretaryHeader from "./SecretaryHeader";
import DirectorOurAD from "../director_login/dir_our_ad/DirectorOurAD";
import DirectorInspectorList from "../director_login/dir_our_inspector/DirectorInspectorList";
import DirectorBlockwiseList from "../director_login/dir_our_inspector/DirectorBlockwiseList";
import DirSectorScheme from "../director_login/schemes/DirSectorScheme";
import DirHatcheryReport from "../director_login/reports/DirHatcheryReport";
import OurRegionalHead from "../director_login/OurRegionalHead";
import DDCooperatives from "../dd_login/DDCooperatives";
import DDFishStock from "../dd_login/DDFishStock";
import DDFeedBack from "../dd_login/DDFeedBack";
import DDMyfarmer from "../dd_login/DDMyfarmer";
import DDseedRequest from "../dd_login/DDseedRequest";
import DDfeedRequest from "../dd_login/DDfeedRequest";
import DDAnglingBeat from "../dd_login/our_reports/DDAnglingBeat";
import DDDistrictprogressReport from "../dd_login/our_reports/DDDistrictprogressReport";
import DDFinancialReport from "../dd_login/our_reports/DDFinancialReport";
import DDFishProduction from "../dd_login/our_reports/DDFishProduction";
import DDPhysicalReport from "../dd_login/our_reports/DDPhysicalReport";
import DDSeedDistribution from "../dd_login/our_reports/DDSeedDistribution";
import DDSeedProduction from "../dd_login/our_reports/DDSeedProduction";

const withSecretaryNavigation = (Page) => () => (
  <Page LeftNav={SecretaryLeftNav} TopNav={SecretaryHeader} />
);

const SecretarySectorSchemePage = ({ schemeType, title, description }) => (
  <DirSectorScheme
    schemeType={schemeType}
    title={title}
    description={description}
    LeftNav={SecretaryLeftNav}
    TopNav={SecretaryHeader}
  />
);

export const SecretaryRegionalHeads = withSecretaryNavigation(OurRegionalHead);
export const SecretaryOurAD = withSecretaryNavigation(DirectorOurAD);
export const SecretaryInspectorList = withSecretaryNavigation(DirectorInspectorList);
export const SecretaryBlockwiseList = withSecretaryNavigation(DirectorBlockwiseList);
export const SecretaryCentralSectorScheme = () => (
  <SecretarySectorSchemePage
    schemeType="Center Sector"
    title="Central Sector Scheme"
    description="Central sector scheme summary"
  />
);
export const SecretaryStateSectorScheme = () => (
  <SecretarySectorSchemePage
    schemeType="State Sector"
    title="State Sector Scheme"
    description="State sector scheme summary"
  />
);
export const SecretaryDistrictSectorScheme = () => (
  <SecretarySectorSchemePage
    schemeType="District Sector"
    title="District Sector Scheme"
    description="District sector scheme summary"
  />
);
export const SecretaryCooperatives = withSecretaryNavigation(DDCooperatives);
export const SecretaryFinancialReport = withSecretaryNavigation(DDFinancialReport);
export const SecretaryPhysicalReport = withSecretaryNavigation(DDPhysicalReport);
export const SecretaryDistrictProgressReport = withSecretaryNavigation(DDDistrictprogressReport);
export const SecretaryFishProduction = withSecretaryNavigation(DDFishProduction);
export const SecretaryHatcheryReport = withSecretaryNavigation(DirHatcheryReport);
export const SecretaryAnglingBeat = withSecretaryNavigation(DDAnglingBeat);
export const SecretarySeedProduction = withSecretaryNavigation(DDSeedProduction);
export const SecretarySeedDistribution = withSecretaryNavigation(DDSeedDistribution);
export const SecretaryFishStock = withSecretaryNavigation(DDFishStock);
export const SecretaryMyFarmers = withSecretaryNavigation(DDMyfarmer);
export const SecretarySeedRequest = withSecretaryNavigation(DDseedRequest);
export const SecretaryFeedRequest = withSecretaryNavigation(DDfeedRequest);
export const SecretaryFeedback = withSecretaryNavigation(DDFeedBack);
