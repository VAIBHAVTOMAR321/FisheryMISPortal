import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Button,
  Collapse,
  Container,
  Spinner,
  Table,
} from "react-bootstrap";
import { FaChevronDown, FaChevronUp } from "react-icons/fa";
import ADLeftNav from "../ADLeftNav";
import AdHeader from "../AdHeader";
import { useAuth } from "../../../../context/AuthContext";
import { apiUrl } from "../../../../api";
import "./BudgetReportPhysical.css";

const DISTRICT_API = apiUrl("single-district-allotment/");
const BLOCK_API = apiUrl("block-allotment/");

const toArray = (value) => (Array.isArray(value) ? value : []);
const hasValue = (value) =>
  value !== null && value !== undefined && String(value).trim() !== "";
const numberValue = (value) => {
  if (!hasValue(value)) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};
const formatTarget = (value, unit) => {
  const number = numberValue(value);
  if (number === null) return "";
  const formatted = number.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return unit ? `${formatted} ${unit}` : formatted;
};
const getReferenceId = (value) =>
  value && typeof value === "object"
    ? String(value.scheme_id || value.component_id || value.id || "").trim()
    : String(value ?? "").trim();
const getRecords = (payload) => {
  if (Array.isArray(payload)) return payload;
  for (const key of ["results", "data", "allotments"]) {
    if (Array.isArray(payload?.[key])) return payload[key];
  }
  return null;
};
const normalizeHistory = (value) => {
  if (!Array.isArray(value) || value.length === 0) return [];
  if (Array.isArray(value[0])) return value.map((tuple) => ({ value: tuple[0] }));
  if (typeof value[0] === "object" && value[0] !== null) return value;
  return [{ value: value[0] }];
};
const historyTarget = (record) =>
  record?.target ?? record?.achievement ?? record?.amount ?? record?.value;
const sumField = (records, field) => {
  const values = records
    .map((record) => numberValue(record[field]))
    .filter((value) => value !== null);
  return values.length ? values.reduce((total, value) => total + value, 0) : null;
};
const totalAchievement = (record) => {
  if (hasValue(record.achieved_target)) return numberValue(record.achieved_target);
  const values = normalizeHistory(record.dist_achievement_list)
    .map(historyTarget)
    .map(numberValue)
    .filter((value) => value !== null);
  return values.length ? values.reduce((total, value) => total + value, 0) : null;
};

const buildPhysicalHierarchy = (districtRecords, blockRecords) => {
  const schemes = new Map();
  const ensureScheme = (record) => {
    const id = getReferenceId(record.scheme_id);
    if (!id) return null;
    if (!schemes.has(id)) {
      schemes.set(id, {
        key: id,
        id,
        name: record.scheme_name || id,
        districts: new Map(),
      });
    }
    const scheme = schemes.get(id);
    if (!scheme.name && record.scheme_name) scheme.name = record.scheme_name;
    return scheme;
  };
  const ensureDistrict = (scheme, name) => {
    const districtName = String(name || "").trim();
    if (!districtName) return null;
    const key = districtName.toLowerCase();
    if (!scheme.districts.has(key)) {
      scheme.districts.set(key, {
        key: `${scheme.key}::${key}`,
        name: districtName,
        components: new Map(),
        blocks: new Map(),
      });
    }
    return scheme.districts.get(key);
  };
  const ensureComponent = (district, record) => {
    const id = getReferenceId(record.component_id);
    if (!id) return null;
    if (!district.components.has(id)) {
      district.components.set(id, {
        key: `${district.key}::${id}`,
        id,
        name: record.component_name || id,
        unit: record.component_unit || record.unit || "",
        districtRecords: [],
        blockRecords: [],
      });
    }
    const component = district.components.get(id);
    if (!component.name && record.component_name) component.name = record.component_name;
    if (!component.unit && (record.component_unit || record.unit)) {
      component.unit = record.component_unit || record.unit;
    }
    return component;
  };

  toArray(districtRecords).forEach((record) => {
    const physicalData = [
      record.allot_physical_target,
      record.dist_physical_allot,
      record.achieved_target,
      record.avail_phy_allo,
      ...normalizeHistory(record.dist_achievement_list).map(historyTarget),
    ].some(hasValue);
    if (!physicalData) return;
    const scheme = ensureScheme(record);
    const district = scheme && ensureDistrict(scheme, record.district);
    const component = district && ensureComponent(district, record);
    if (component) component.districtRecords.push(record);
  });

  toArray(blockRecords).forEach((record) => {
    if (!hasValue(record.allot_physical_target)) return;
    const scheme = ensureScheme(record);
    const district = scheme && ensureDistrict(scheme, record.district);
    const component = district && ensureComponent(district, record);
    if (component) component.blockRecords.push(record);
  });

  return [...schemes.values()]
    .map((scheme) => {
      const districts = [...scheme.districts.values()]
        .map((district) => {
          const components = [...district.components.values()].sort((a, b) =>
            a.name.localeCompare(b.name)
          );
          components.forEach((component) => {
            component.blockRecords.forEach((record) => {
              const blockName = String(record.block || "").trim();
              if (!blockName) return;
              const blockKey = blockName.toLowerCase();
              if (!district.blocks.has(blockKey)) {
                district.blocks.set(blockKey, {
                  key: `${district.key}::${blockKey}`,
                  name: blockName,
                  components: [],
                });
              }
              district.blocks.get(blockKey).components.push({
                key: `${component.key}::${record.id ?? component.blockRecords.indexOf(record)}`,
                component,
                record,
              });
            });
          });
          const blocks = [...district.blocks.values()].sort((a, b) =>
            a.name.localeCompare(b.name)
          );
          const districtRows = components.flatMap((component) => component.districtRecords);
          const achievementValues = districtRows
            .map(totalAchievement)
            .filter((value) => value !== null);
          return {
            ...district,
            components,
            blocks,
            target: sumField(districtRows, "allot_physical_target"),
            distributed: sumField(districtRows, "dist_physical_allot"),
            achieved: achievementValues.length
              ? achievementValues.reduce((total, value) => total + value, 0)
              : null,
            available: sumField(districtRows, "avail_phy_allo"),
          };
        })
        .sort((a, b) => a.name.localeCompare(b.name));
      const allDistrictRows = districts.flatMap((district) =>
        district.components.flatMap((component) => component.districtRecords)
      );
      return {
        ...scheme,
        districts,
        target: sumField(allDistrictRows, "allot_physical_target"),
        distributed: sumField(allDistrictRows, "dist_physical_allot"),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
};

const BudgetReportPhysical = () => {
  const { authenticatedFetch, loading: authLoading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const [districtRecords, setDistrictRecords] = useState([]);
  const [blockRecords, setBlockRecords] = useState([]);
  const [expandedSchemes, setExpandedSchemes] = useState({});
  const [selectedDistricts, setSelectedDistricts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const handleResize = () => {
      const width = window.innerWidth;
      setIsMobile(width < 768);
      setIsTablet(width >= 768 && width < 1024);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      if (typeof authenticatedFetch !== "function") {
        throw new Error("Authentication is still initializing. Please try again.");
      }
      const fetchRecords = async (url) => {
        const response = await authenticatedFetch(url, {
          method: "GET",
          credentials: "include",
          cache: "no-store",
          headers: { Accept: "application/json", "Cache-Control": "no-cache" },
        });
        const payload = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(
            payload?.message ||
              payload?.detail ||
              `Request failed (${response.status}).`
          );
        }
        const records = getRecords(payload);
        if (!records) throw new Error("The allotment API returned an unexpected data format.");
        return records;
      };
      const [districtData, blockData] = await Promise.all([
        fetchRecords(DISTRICT_API),
        fetchRecords(BLOCK_API),
      ]);
      setDistrictRecords(districtData);
      setBlockRecords(blockData);
    } catch (loadError) {
      setDistrictRecords([]);
      setBlockRecords([]);
      setError(loadError.message || "Unable to load the physical report.");
    } finally {
      setLoading(false);
    }
  }, [authenticatedFetch]);

  useEffect(() => {
    if (!authLoading) loadReport();
  }, [authLoading, loadReport]);

  const schemes = useMemo(
    () => buildPhysicalHierarchy(districtRecords, blockRecords),
    [districtRecords, blockRecords]
  );
  const toggle = (setter, key) =>
    setter((current) => ({ ...current, [key]: !current[key] }));
  const toggleSidebar = () => setSidebarOpen((open) => !open);

  return (
    <div className="dashboard-container">
      <ADLeftNav
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        isMobile={isMobile}
        isTablet={isTablet}
      />
      <div className="main-content-dash">
        <AdHeader toggleSidebar={toggleSidebar} />
        <Container fluid className="dashboard-box mt-3 budget-physical-report">
          <header className="physical-report-header">
            <div>
              <span className="physical-report-eyebrow">DISTRICT FINANCE</span>
              <h1>Physical Budget Report</h1>
              <p>Review targets and distribution; each component shows its unit.</p>
            </div>
            <Button className="physical-report-refresh" onClick={loadReport} disabled={loading}>
              {loading ? <Spinner size="sm" animation="border" /> : "Refresh"}
            </Button>
          </header>

          {loading ? (
            <div className="physical-report-state"><Spinner animation="border" /> Loading physical report…</div>
          ) : error ? (
            <Alert variant="danger">{error}</Alert>
          ) : schemes.length === 0 ? (
            <div className="physical-report-empty">No physical allocation records are available.</div>
          ) : (
            <div className="physical-schemes">
              {schemes.map((scheme) => {
                const schemeOpen = Boolean(expandedSchemes[scheme.key]);
                const selectedDistrict =
                  scheme.districts.find(
                    (district) => district.key === selectedDistricts[scheme.key]
                  ) || scheme.districts[0];
                const blockGroups = selectedDistrict
                  ? selectedDistrict.blocks.map((block) => ({
                      block,
                      components: [...block.components.reduce((groups, entry) => {
                        const componentId = entry.component.id;
                        if (!groups.has(componentId)) {
                          groups.set(componentId, {
                            component: entry.component,
                            records: [],
                          });
                        }
                        groups.get(componentId).records.push(entry.record);
                        return groups;
                      }, new Map()).values()],
                    }))
                  : [];
                return (
                  <section className="physical-scheme" key={scheme.key}>
                    <Button
                      variant="light"
                      className="physical-scheme-summary"
                      aria-expanded={schemeOpen}
                      onClick={() => toggle(setExpandedSchemes, scheme.key)}
                    >
                      <span className="physical-scheme-name">
                        <strong>{scheme.name}</strong>
                        <small>{scheme.id}</small>
                      </span>
                      <span className="physical-summary-value">
                        <small>Total district target</small>
                        <strong>{formatTarget(scheme.target, "")}</strong>
                      </span>
                      <span className="physical-summary-value">
                        <small>Distributed target</small>
                        <strong>{formatTarget(scheme.distributed, "")}</strong>
                      </span>
                      <span className="physical-scheme-control">
                        {schemeOpen ? "Hide districts" : "View districts"}
                        {schemeOpen ? <FaChevronUp /> : <FaChevronDown />}
                      </span>
                    </Button>

                    <Collapse in={schemeOpen}>
                      <div className="physical-scheme-content">
                        {scheme.districts.length === 0 ? (
                          <div className="physical-report-empty">No district records available.</div>
                        ) : (
                          <>
                            <div className="physical-district-list">
                              <h2>Districts</h2>
                              {scheme.districts.map((district) => (
                                <Button
                                  key={district.key}
                                  variant="light"
                                  className={`physical-district-option${selectedDistrict?.key === district.key ? " selected" : ""}`}
                                  aria-pressed={selectedDistrict?.key === district.key}
                                  onClick={() => {
                                    setSelectedDistricts((current) => ({
                                      ...current,
                                      [scheme.key]: district.key,
                                    }));
                                  }}
                                >
                                  <strong>{district.name}</strong>
                                  <span className="physical-district-values">
                                    <span><small>Target</small><b>{formatTarget(district.target, "")}</b></span>
                                    <span><small>Distributed</small><b>{formatTarget(district.distributed, "")}</b></span>
                                    {district.achieved !== null && (
                                      <span><small>Achieved</small><b>{formatTarget(district.achieved, "")}</b></span>
                                    )}
                                    <span><small>Available</small><b>{formatTarget(district.available, "")}</b></span>
                                  </span>
                                </Button>
                              ))}
                            </div>

                            {selectedDistrict && (
                              <div className="physical-block-browser">
                                <div className="physical-blocks">
                                  <h2>Blocks and components <span>{selectedDistrict.name}</span></h2>
                                  {selectedDistrict.blocks.length === 0 ? (
                                    <p className="physical-inline-empty">No block allotments available.</p>
                                  ) : blockGroups.map(({ block, components }) => (
                                    <section className="physical-block" key={block.key}>
                                      <h3>{block.name}</h3>
                                      {components.length === 0 ? (
                                        <p className="physical-inline-empty">No component allotments available.</p>
                                      ) : components.map(({ component, records }) => {
                                      const componentDistrictRows = component.districtRecords;
                                      const componentTarget = sumField(componentDistrictRows, "allot_physical_target");
                                      const componentDistributed = sumField(componentDistrictRows, "dist_physical_allot");
                                      const componentAchieved = componentDistrictRows
                                        .map(totalAchievement)
                                        .filter((value) => value !== null)
                                        .reduce((total, value) => total + value, 0);
                                      const componentAvailable = sumField(componentDistrictRows, "avail_phy_allo");
                                      const hasPhysicalTarget = componentDistrictRows.some(
                                        (item) => hasValue(item.allot_physical_target)
                                      );
                                      const hasDistributedTarget = componentDistrictRows.some(
                                        (item) => hasValue(item.dist_physical_allot)
                                      );
                                      const hasAchievedTarget = componentDistrictRows.some(
                                        (item) => totalAchievement(item) !== null
                                      );
                                      const hasAvailableTarget = componentDistrictRows.some(
                                        (item) => hasValue(item.avail_phy_allo)
                                      );
                                      const hasBlockAllotment = records.some(
                                        (record) => hasValue(record.allot_physical_target)
                                      );
                                      return (
                                        <section className="physical-component" key={component.key}>
                                          <h3>{component.name}{component.unit ? <small>{component.unit}</small> : null}</h3>
                                          <div className="physical-table-wrap">
                                            <Table bordered responsive className="physical-component-table">
                                              <thead>
                                                <tr>
                                                  {hasPhysicalTarget && <th>Physical Target</th>}
                                                  {hasDistributedTarget && <th>Distributed Target</th>}
                                                  {hasAchievedTarget && <th>Achieved Target</th>}
                                                  {hasAvailableTarget && <th>Available Target</th>}
                                                  {hasBlockAllotment && <th>Block Allotment</th>}
                                                </tr>
                                              </thead>
                                              <tbody>
                                                {records.map((record, rowIndex) => (
                                                  <tr key={record.id ?? `${component.id}-${rowIndex}`}>
                                                    {rowIndex === 0 && hasPhysicalTarget && (
                                                      <td rowSpan={records.length}>{formatTarget(componentTarget, component.unit)}</td>
                                                    )}
                                                    {rowIndex === 0 && hasDistributedTarget && (
                                                      <td rowSpan={records.length}>{formatTarget(componentDistributed, component.unit)}</td>
                                                    )}
                                                    {rowIndex === 0 && hasAchievedTarget && (
                                                      <td rowSpan={records.length}>{formatTarget(componentAchieved, component.unit)}</td>
                                                    )}
                                                    {rowIndex === 0 && hasAvailableTarget && (
                                                      <td rowSpan={records.length}>{formatTarget(componentAvailable, component.unit)}</td>
                                                    )}
                                                    {hasBlockAllotment && (
                                                      <td>{formatTarget(record.allot_physical_target, component.unit)}</td>
                                                    )}
                                                  </tr>
                                                ))}
                                              </tbody>
                                            </Table>
                                          </div>
                                        </section>
                                      );
                                      })}
                                    </section>
                                  ))}
                                </div>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    </Collapse>
                  </section>
                );
              })}
            </div>
          )}
        </Container>
      </div>
    </div>
  );
};

export default BudgetReportPhysical;
