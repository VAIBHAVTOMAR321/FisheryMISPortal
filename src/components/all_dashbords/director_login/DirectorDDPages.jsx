import React from "react";
import DirectorLeftNav from "./DirectorLeftNav";
import DirectorTopnav from "./DirectorTopnav";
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

const withDirectorNavigation = (Page) => () => (
  <Page LeftNav={DirectorLeftNav} TopNav={DirectorTopnav} />
);

export const DirCooperatives = withDirectorNavigation(DDCooperatives);
export const DirFishStock = withDirectorNavigation(DDFishStock);
export const DirFeedBack = withDirectorNavigation(DDFeedBack);
export const DirMyfarmer = withDirectorNavigation(DDMyfarmer);
export const DirSeedRequest = withDirectorNavigation(DDseedRequest);
export const DirFeedRequest = withDirectorNavigation(DDfeedRequest);
export const DirAnglingBeat = withDirectorNavigation(DDAnglingBeat);
export const DirDistrictProgressReport = withDirectorNavigation(DDDistrictprogressReport);
export const DirFinancialReport = withDirectorNavigation(DDFinancialReport);
export const DirFishProduction = withDirectorNavigation(DDFishProduction);
export const DirPhysicalReport = withDirectorNavigation(DDPhysicalReport);
export const DirSeedDistribution = withDirectorNavigation(DDSeedDistribution);
export const DirSeedProduction = withDirectorNavigation(DDSeedProduction);
