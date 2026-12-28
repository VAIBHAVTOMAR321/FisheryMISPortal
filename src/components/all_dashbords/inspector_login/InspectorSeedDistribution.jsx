import React from "react";
import InspectorHatcherySeedPage from "./InspectorHatcherySeedPage";
import "./InspectorSeedDistribution.css";

const config = {
  endpoint: "inspector/hatchery-seed-distribution/",
  title: "Seed Distribution",
  description: "Record monthly quantities and amounts distributed by seed stage.",
  pageClass: "inspector-seed-distribution",
  fields: [
    { key: "spawn_quantity", label: "Spawn quantity" },
    { key: "spawn_amount", label: "Spawn amount" },
    { key: "fry_quantity", label: "Fry quantity" },
    { key: "fry_amount", label: "Fry amount" },
    { key: "advanced_fry_quantity", label: "Advanced fry quantity" },
    { key: "advanced_fry_amount", label: "Advanced fry amount" },
    { key: "fingerling_quantity", label: "Fingerling quantity" },
    { key: "fingerling_amount", label: "Fingerling amount" },
  ],
};

const InspectorSeedDistribution = () => <InspectorHatcherySeedPage config={config} />;

export default InspectorSeedDistribution;
