import React, { useMemo, useState } from "react";
import { Badge, Button, Collapse, Table } from "react-bootstrap";
import { FaChevronDown, FaChevronUp, FaEye } from "react-icons/fa";
import "./SchemeAllotmentHierarchy.css";

const asArray = (value) => (Array.isArray(value) ? value : []);
const asNumber = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};
const firstValue = (value) => (Array.isArray(value) ? value[0] : value);
const formatNumber = (value) =>
  asNumber(value).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
const formatFinancial = (value) => `₹ ${formatNumber(value)}`;
const displayValue = (value, financial) =>
  value === null || value === undefined || value === ""
    ? "—"
    : financial
      ? formatFinancial(value)
      : formatNumber(value);

const getComponentPhysicalTotal = (component) => {
  if (component.total_physical_target !== null &&
      component.total_physical_target !== undefined) {
    return asNumber(component.total_physical_target);
  }
  return asArray(component.physical_allotments).reduce(
    (total, allotment) => total + asNumber(allotment.target),
    0
  );
};

const buildSchemeRows = (schemes, mode) =>
  asArray(schemes).map((scheme) => {
    const components = asArray(scheme.components);
    const districtsByName = new Map();
    let districtTargetTotal = 0;
    let distributedTotal = 0;
    let blockTargetTotal = 0;
    let achievementTotal = 0;
    let expenditureTotal = 0;

    components.forEach((component) => {
      asArray(component.district_allotments).forEach((allocation, index) => {
        const districtName = String(allocation.district || "Unassigned district").trim();
        const districtKey = districtName.toLowerCase();
        if (!districtsByName.has(districtKey)) {
          districtsByName.set(districtKey, {
            key: `${scheme.scheme_id}-${districtKey}`,
            name: districtName,
            components: [],
            target: 0,
            distributed: 0,
            blockTarget: 0,
            achieved: 0,
            expenditure: 0,
          });
        }

        const blocks = asArray(allocation.block_allotments).map((block, blockIndex) => ({
          key: `${allocation.id ?? index}-${block.id ?? blockIndex}`,
          name: block.block || "Unnamed block",
          target: asNumber(
            mode === "financial"
              ? block.allot_financial_target
              : block.allot_physical_target
          ),
          achieved: firstValue(block.achievement_list),
          expenditure: firstValue(block.expenditure_list),
          billDate: block.bill_date || "",
        }));
        const target = asNumber(
          mode === "financial"
            ? allocation.allot_financial_target
            : allocation.allot_physical_target
        );
        const distributed = asNumber(
          mode === "financial"
            ? allocation.dist_financial_allot
            : allocation.dist_physical_allot
        );
        const achieved = firstValue(allocation.dist_achievement_list);
        const expenditure =
          allocation.expenditure_budget ??
          firstValue(allocation.dist_expenditure_list);
        const componentRow = {
          key: `${allocation.id ?? index}-${component.component_id || "component"}`,
          name: component.component_name || "Unnamed component",
          target,
          distributed,
          achieved,
          expenditure,
          blocks,
        };
        const district = districtsByName.get(districtKey);
        district.components.push(componentRow);
        district.target += target;
        district.distributed += distributed;
        district.blockTarget += blocks.reduce((sum, block) => sum + block.target, 0);
        district.achieved += asNumber(achieved);
        district.expenditure += asNumber(expenditure);

        districtTargetTotal += target;
        distributedTotal += distributed;
        blockTargetTotal += blocks.reduce((sum, block) => sum + block.target, 0);
        achievementTotal += asNumber(achieved);
        expenditureTotal += asNumber(expenditure);
      });
    });

    const schemeFinancialTotal =
      scheme.total_financial_allotment !== null &&
      scheme.total_financial_allotment !== undefined
        ? asNumber(scheme.total_financial_allotment)
        : asArray(scheme.financial_allotments).reduce(
            (total, allotment) => total + asNumber(allotment.amount),
            0
          );
    const schemePhysicalTotal = components.reduce(
      (total, component) => total + getComponentPhysicalTotal(component),
      0
    );

    return {
      key: scheme.scheme_id || scheme.scheme_name,
      id: scheme.scheme_id || "",
      name: scheme.scheme_name || "Unnamed scheme",
      componentCount: components.length,
      schemeTotal: mode === "financial" ? schemeFinancialTotal : schemePhysicalTotal,
      districtTargetTotal,
      distributedTotal,
      blockTargetTotal,
      achievementTotal,
      expenditureTotal,
      districts: [...districtsByName.values()].sort((a, b) =>
        a.name.localeCompare(b.name)
      ),
    };
  });

const SchemeAllotmentHierarchy = ({ schemes, mode }) => {
  const [expandedSchemes, setExpandedSchemes] = useState({});
  const [expandedDistricts, setExpandedDistricts] = useState({});
  const reportRows = useMemo(() => buildSchemeRows(schemes, mode), [schemes, mode]);
  const isFinancial = mode === "financial";
  const schemeColSpan = isFinancial ? 8 : 9;

  const toggle = (setter, key) =>
    setter((current) => ({ ...current, [key]: !current[key] }));

  return (
    <div className={`sah-report ${isFinancial ? "sah-financial" : "sah-physical"}`}>
      <div className="sah-table-wrap">
        <Table hover responsive className="sah-table mb-0">
          <thead>
            <tr>
              <th className="sah-number">No.</th>
              <th>Scheme</th>
              <th className="text-end">
                {isFinancial ? "Scheme financial allotment" : "Scheme physical target"}
              </th>
              <th className="text-end">District allotted</th>
              <th className="text-end">Distributed to blocks</th>
              {!isFinancial && <th className="text-end">Achieved</th>}
              <th className="text-center">Components</th>
              <th className="text-center">Districts</th>
              <th className="text-center">Details</th>
            </tr>
          </thead>
          <tbody>
            {reportRows.map((scheme, index) => {
              const isSchemeOpen = Boolean(expandedSchemes[scheme.key]);
              return (
                <React.Fragment key={scheme.key}>
                  <tr className="sah-scheme-row">
                    <td className="sah-row-number">{String(index + 1).padStart(2, "0")}</td>
                    <td className="sah-scheme-name">
                      <strong>{scheme.name}</strong>
                      <small>{scheme.id}</small>
                    </td>
                    <td className="text-end sah-value">
                      {displayValue(scheme.schemeTotal, isFinancial)}
                    </td>
                    <td className="text-end sah-value">
                      {displayValue(scheme.districtTargetTotal, isFinancial)}
                    </td>
                    <td className="text-end sah-value">
                      {displayValue(scheme.blockTargetTotal, isFinancial)}
                    </td>
                    {!isFinancial && (
                      <td className="text-end sah-value">
                        {formatNumber(scheme.achievementTotal)}
                      </td>
                    )}
                    <td className="text-center">
                      <Badge className="sah-count-badge">{scheme.componentCount}</Badge>
                    </td>
                    <td className="text-center">
                      <Badge className="sah-count-badge">{scheme.districts.length}</Badge>
                    </td>
                    <td className="text-center">
                      <Button
                        size="sm"
                        className="sah-view-button"
                        aria-expanded={isSchemeOpen}
                        onClick={() => toggle(setExpandedSchemes, scheme.key)}
                      >
                        {isSchemeOpen ? <FaChevronUp /> : <FaEye />}
                        {isSchemeOpen ? "Hide" : "View"}
                      </Button>
                    </td>
                  </tr>
                  <tr className="sah-expand-row">
                    <td colSpan={schemeColSpan}>
                      <Collapse in={isSchemeOpen}>
                        <div className="sah-scheme-details">
                          {scheme.districts.length === 0 ? (
                            <div className="sah-empty-detail">
                              No district allocations are recorded for this scheme.
                            </div>
                          ) : (
                            <Table className="sah-district-table mb-0">
                              <thead>
                                <tr>
                                  <th>District</th>
                                  <th className="text-end">District allotted</th>
                                  <th className="text-end">Distributed to blocks</th>
                                  {isFinancial ? (
                                    <th className="text-end">Expenditure</th>
                                  ) : (
                                    <th className="text-end">Achieved</th>
                                  )}
                                  <th className="text-center">Components</th>
                                  <th className="text-center">Details</th>
                                </tr>
                              </thead>
                              <tbody>
                                {scheme.districts.map((district) => {
                                  const districtOpen = Boolean(
                                    expandedDistricts[district.key]
                                  );
                                  const blockGroups = new Map();
                                  district.components.forEach((component) => {
                                    const blocks = component.blocks.length
                                      ? component.blocks
                                      : [null];
                                    blocks.forEach((block) => {
                                      const blockName = block?.name || "—";
                                      const blockKey = blockName.toLowerCase();
                                      if (!blockGroups.has(blockKey)) {
                                        blockGroups.set(blockKey, {
                                          name: blockName,
                                          components: new Map(),
                                        });
                                      }
                                      const group = blockGroups.get(blockKey);
                                      if (!group.components.has(component.key)) {
                                        group.components.set(component.key, {
                                          component,
                                          target: 0,
                                          achieved: 0,
                                          hasAchieved: false,
                                          expenditure: 0,
                                          hasExpenditure: false,
                                          billDates: new Set(),
                                        });
                                      }
                                      const componentEntry = group.components.get(component.key);
                                      if (block) {
                                        componentEntry.target += block.target;
                                        if (block.achieved !== null &&
                                            block.achieved !== undefined &&
                                            block.achieved !== "") {
                                          componentEntry.achieved += asNumber(block.achieved);
                                          componentEntry.hasAchieved = true;
                                        }
                                        if (block.expenditure !== null &&
                                            block.expenditure !== undefined &&
                                            block.expenditure !== "") {
                                          componentEntry.expenditure += asNumber(block.expenditure);
                                          componentEntry.hasExpenditure = true;
                                        }
                                        if (block.billDate) {
                                          componentEntry.billDates.add(block.billDate);
                                        }
                                      }
                                    });
                                  });
                                  const orderedBlockGroups = [...blockGroups.values()].sort(
                                    (first, second) => {
                                      if (first.name === "—") return 1;
                                      if (second.name === "—") return -1;
                                      return first.name.localeCompare(second.name);
                                    }
                                  );
                                  const shownComponentTotals = new Set();
                                  return (
                                    <React.Fragment key={district.key}>
                                      <tr>
                                        <td className="sah-district-name">{district.name}</td>
                                        <td className="text-end sah-value">
                                          {displayValue(district.target, isFinancial)}
                                        </td>
                                        <td className="text-end sah-value">
                                          {displayValue(district.distributed, isFinancial)}
                                        </td>
                                        <td className="text-end sah-value">
                                          {displayValue(
                                            isFinancial
                                              ? district.expenditure
                                              : district.achieved,
                                            isFinancial
                                          )}
                                        </td>
                                        <td className="text-center">
                                          <Badge className="sah-count-badge">
                                            {district.components.length}
                                          </Badge>
                                        </td>
                                        <td className="text-center">
                                          <Button
                                            size="sm"
                                            variant="outline-primary"
                                            className="sah-detail-button"
                                            aria-expanded={districtOpen}
                                            onClick={() =>
                                              toggle(setExpandedDistricts, district.key)
                                            }
                                          >
                                            {districtOpen ? <FaChevronUp /> : <FaChevronDown />}
                                            {districtOpen ? "Hide" : "Components & blocks"}
                                          </Button>
                                        </td>
                                      </tr>
                                      <tr className="sah-component-expand-row">
                                        <td colSpan={6}>
                                          <Collapse in={districtOpen}>
                                            <div className="sah-component-details">
                                              <Table className="sah-component-table mb-0">
                                                <thead>
                                                  <tr>
                                                    <th>Block</th>
                                                    <th>Component</th>
                                                    <th className="text-end">District target</th>
                                                    <th className="text-end">Distributed</th>
                                                    <th className="text-end">
                                                      {isFinancial ? "Expenditure" : "Achievement"}
                                                    </th>
                                                    <th className="text-end">Block allotment</th>
                                                    <th className="text-end">
                                                      {isFinancial ? "Block expenditure" : "Block achievement"}
                                                    </th>
                                                    <th>Bill date</th>
                                                  </tr>
                                                </thead>
                                                <tbody>
                                                  {orderedBlockGroups.map((group) => {
                                                    const componentRows = [
                                                      ...group.components.values(),
                                                    ];
                                                    return componentRows.map((entry, rowIndex) => {
                                                      const { component } = entry;
                                                      const showComponentSummary =
                                                        !shownComponentTotals.has(component.key);
                                                      shownComponentTotals.add(component.key);
                                                      return (
                                                        <tr
                                                          className="sah-block-row"
                                                          key={`${group.name}-${component.key}`}
                                                        >
                                                          {rowIndex === 0 && (
                                                            <td
                                                              className="sah-block-name"
                                                              rowSpan={componentRows.length}
                                                            >
                                                              {group.name}
                                                            </td>
                                                          )}
                                                          <td className="sah-component-name">
                                                            <strong>{component.name}</strong>
                                                          </td>
                                                          <td className="text-end sah-value">
                                                            {showComponentSummary
                                                              ? displayValue(
                                                                  component.target,
                                                                  isFinancial
                                                                )
                                                              : "—"}
                                                          </td>
                                                          <td className="text-end sah-value">
                                                            {showComponentSummary
                                                              ? displayValue(
                                                                  component.distributed,
                                                                  isFinancial
                                                                )
                                                              : "—"}
                                                          </td>
                                                          <td className="text-end sah-value">
                                                            {showComponentSummary
                                                              ? displayValue(
                                                                  isFinancial
                                                                    ? component.expenditure
                                                                    : component.achieved,
                                                                  isFinancial
                                                                )
                                                              : "—"}
                                                          </td>
                                                          <td className="text-end sah-value">
                                                            {group.name === "—"
                                                              ? "—"
                                                              : displayValue(entry.target, isFinancial)}
                                                          </td>
                                                          <td className="text-end sah-value">
                                                            {displayValue(
                                                              isFinancial
                                                                ? entry.hasExpenditure
                                                                  ? entry.expenditure
                                                                  : null
                                                                : entry.hasAchieved
                                                                  ? entry.achieved
                                                                  : null,
                                                              isFinancial
                                                            )}
                                                          </td>
                                                          <td>
                                                            {[...entry.billDates].join(", ") || "—"}
                                                          </td>
                                                        </tr>
                                                      );
                                                    });
                                                  })}
                                                </tbody>
                                              </Table>
                                            </div>
                                          </Collapse>
                                        </td>
                                      </tr>
                                    </React.Fragment>
                                  );
                                })}
                              </tbody>
                            </Table>
                          )}
                        </div>
                      </Collapse>
                    </td>
                  </tr>
                </React.Fragment>
              );
            })}
            {reportRows.length === 0 && (
              <tr>
                <td colSpan={schemeColSpan} className="sah-empty-detail">
                  No schemes are available in the allotment report.
                </td>
              </tr>
            )}
          </tbody>
        </Table>
      </div>
    </div>
  );
};

export default SchemeAllotmentHierarchy;
