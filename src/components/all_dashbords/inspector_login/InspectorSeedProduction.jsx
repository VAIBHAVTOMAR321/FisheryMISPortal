import React from "react";
import InspectorHatcherySeedPage from "./InspectorHatcherySeedPage";
import "./InspectorSeedProduction.css";

const config = {
  endpoint: "inspector/hatchery-seed-production/",
  title: "Seed Production",
  description: "Capture broodstock details and hatchery seed output by month.",
  pageClass: "inspector-seed-production",
  fields: [
    { key: "male_nos", label: "Male count", integer: true },
    { key: "male_weight", label: "Male weight" },
    { key: "female_nos", label: "Female count", integer: true },
    { key: "female_weight", label: "Female weight" },
    { key: "received_eggs", label: "Eggs received" },
    { key: "fertilized_eggs", label: "Fertilized eggs" },
    { key: "spawn_production", label: "Spawn production" },
    { key: "fry_production", label: "Fry production" },
    { key: "advance_fry_production", label: "Advanced fry production" },
    { key: "fingerling_production", label: "Fingerling production" },
  ],
};

const InspectorSeedProduction = () => <InspectorHatcherySeedPage config={config} />;

export default InspectorSeedProduction;
