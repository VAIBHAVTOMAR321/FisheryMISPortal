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
import "./BudgetReportFinancial.css";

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
const formatMoney = (value) => {
  const number = numberValue(value);
  return number === null
    ? ""
    : `₹ ${number.toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;
};
const formatDate = (value) => {
  if (!hasValue(value)) return "";
  const datePart = String(value).split("T")[0];
  const date = new Date(`${datePart}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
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
const historyAmount = (record) =>
  record?.amount ??
  record?.expenditure ??
  record?.target ??
  record?.achievement ??
  record?.value;
const sumField = (records, field) => {
  const values = records
    .map((record) => numberValue(record[field]))
    .filter((value) => value !== null);
  return values.length ? values.reduce((total, value) => total + value, 0) : null;
};
const totalExpenditure = (record) => {
  const values = normalizeHistory(record.dist_expenditure_list)
    .map(historyAmount)
    .map(numberValue)
    .filter((value) => value !== null);
  return values.length ? values.reduce((total, value) => total + value, 0) : null;
};
const actualBlockExpenditure = (record) => {
  const values = normalizeHistory(record.expenditure_list)
    .map(historyAmount)
    .map(numberValue)
    .filter((value) => value !== null);
  return values.length ? values.reduce((total, value) => total + value, 0) : null;
};

const buildFinancialHierarchy = (districtRecords, blockRecords) => {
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
        districtRecords: [],
        blockRecords: [],
      });
    }
    const component = district.components.get(id);
    if (!component.name && record.component_name) component.name = record.component_name;
    return component;
  };

  toArray(districtRecords).forEach((record) => {
    const financialData = [
      record.allot_financial_target,
      record.dist_financial_allot,
      record.avail_fin_allo,
      ...normalizeHistory(record.dist_expenditure_list).map(historyAmount),
    ].some(hasValue);
    if (!financialData) return;
    const scheme = ensureScheme(record);
    const district = scheme && ensureDistrict(scheme, record.district);
    const component = district && ensureComponent(district, record);
    if (component) component.districtRecords.push(record);
  });

  toArray(blockRecords).forEach((record) => {
    const hasFinancialData =
      hasValue(record.allot_financial_target) ||
      normalizeHistory(record.expenditure_list)
        .map(historyAmount)
        .some(hasValue);
    if (!hasFinancialData) return;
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
          const blockOptions = [...district.blocks.values()].sort((a, b) =>
            a.name.localeCompare(b.name)
          );
          const districtRecords = components.flatMap((component) => component.districtRecords);
          const expenditureValues = districtRecords
            .map(totalExpenditure)
            .filter((value) => value !== null);
          return {
            ...district,
            components,
            blocks: blockOptions,
            target: sumField(districtRecords, "allot_financial_target"),
            distributed: sumField(districtRecords, "dist_financial_allot"),
            expenditure: expenditureValues.length
              ? expenditureValues.reduce((total, value) => total + value, 0)
              : null,
            available: sumField(districtRecords, "avail_fin_allo"),
          };
        })
        .sort((a, b) => a.name.localeCompare(b.name));
      const allDistrictRecords = districts.flatMap((district) =>
        district.components.flatMap((component) => component.districtRecords)
      );
      return {
        ...scheme,
        districts,
        target: sumField(allDistrictRecords, "allot_financial_target"),
        distributed: sumField(allDistrictRecords, "dist_financial_allot"),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
};

const BudgetReportFinancial = () => {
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
      setError(loadError.message || "Unable to load the financial report.");
    } finally {
      setLoading(false);
    }
  }, [authenticatedFetch]);

  useEffect(() => {
    if (!authLoading) loadReport();
  }, [authLoading, loadReport]);

  const schemes = useMemo(
    () => buildFinancialHierarchy(districtRecords, blockRecords),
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
        <Container fluid className="dashboard-box mt-3 budget-financial-report">
          <header className="financial-report-header">
            <div>
              <span className="financial-report-eyebrow">DISTRICT FINANCE</span>
              <h1>Financial Budget Report</h1>
              <p>Review district distribution, block allotments and actual expenditure.</p>
            </div>
            <Button className="financial-report-refresh" onClick={loadReport} disabled={loading}>
              {loading ? <Spinner size="sm" animation="border" /> : "Refresh"}
            </Button>
          </header>

          {loading ? (
            <div className="financial-report-state"><Spinner animation="border" /> Loading financial report…</div>
          ) : error ? (
            <Alert variant="danger">{error}</Alert>
          ) : schemes.length === 0 ? (
            <div className="financial-report-empty">No financial allocation records are available.</div>
          ) : (
            <div className="financial-schemes">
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
                  <section className="financial-scheme" key={scheme.key}>
                    <Button
                      variant="light"
                      className="financial-scheme-summary"
                      aria-expanded={schemeOpen}
                      onClick={() => toggle(setExpandedSchemes, scheme.key)}
                    >
                      <span className="financial-scheme-name">
                        <strong>{scheme.name}</strong>
                        <small>{scheme.id}</small>
                      </span>
                      <span className="financial-summary-value">
                        <small>Total district target</small>
                        <strong>{formatMoney(scheme.target)}</strong>
                      </span>
                      <span className="financial-summary-value">
                        <small>Distributed amount</small>
                        <strong>{formatMoney(scheme.distributed)}</strong>
                      </span>
                      <span className="financial-scheme-control">
                        {schemeOpen ? "Hide districts" : "View districts"}
                        {schemeOpen ? <FaChevronUp /> : <FaChevronDown />}
                      </span>
                    </Button>

                    <Collapse in={schemeOpen}>
                      <div className="financial-scheme-content">
                        {scheme.districts.length === 0 ? (
                          <div className="financial-report-empty">No district records available.</div>
                        ) : (
                          <>
                            <div className="financial-district-list">
                              <h2>Districts</h2>
                              {scheme.districts.map((district) => (
                                <Button
                                  key={district.key}
                                  variant="light"
                                  className={`financial-district-option${selectedDistrict?.key === district.key ? " selected" : ""}`}
                                  aria-pressed={selectedDistrict?.key === district.key}
                                  onClick={() => {
                                    setSelectedDistricts((current) => ({
                                      ...current,
                                      [scheme.key]: district.key,
                                    }));
                                  }}
                                >
                                  <strong>{district.name}</strong>
                                  <span className="financial-district-values">
                                    <span><small>Target</small><b>{formatMoney(district.target)}</b></span>
                                    <span><small>Distributed</small><b>{formatMoney(district.distributed)}</b></span>
                                    {district.expenditure !== null && (
                                      <span><small>Expenditure</small><b>{formatMoney(district.expenditure)}</b></span>
                                    )}
                                    <span><small>Available</small><b>{formatMoney(district.available)}</b></span>
                                  </span>
                                </Button>
                              ))}
                            </div>

                            {selectedDistrict && (
                              <div className="financial-block-browser">
                                <div className="financial-blocks">
                                  <h2>Blocks and components <span>{selectedDistrict.name}</span></h2>
                                  {selectedDistrict.blocks.length === 0 ? (
                                    <p className="financial-inline-empty">No block allotments available.</p>
                                  ) : blockGroups.map(({ block, components }) => (
                                    <section className="financial-block" key={block.key}>
                                      <h3>{block.name}</h3>
                                      {components.length === 0 ? (
                                        <p className="financial-inline-empty">No component allotments available.</p>
                                      ) : components.map(({ component, records }) => {
                                      const componentDistrictRows = component.districtRecords;
                                      const componentTarget = sumField(componentDistrictRows, "allot_financial_target");
                                      const componentDistributed = sumField(componentDistrictRows, "dist_financial_allot");
                                      const componentAvailable = sumField(componentDistrictRows, "avail_fin_allo");
                                      const hasDistrictTarget = componentDistrictRows.some(
                                        (item) => hasValue(item.allot_financial_target)
                                      );
                                      const hasDistributedAmount = componentDistrictRows.some(
                                        (item) => hasValue(item.dist_financial_allot)
                                      );
                                      const hasAvailableAmount = componentDistrictRows.some(
                                        (item) => hasValue(item.avail_fin_allo)
                                      );
                                      const hasBlockAllotment = records.some(
                                        (record) => hasValue(record.allot_financial_target)
                                      );
                                      const hasBillDate = records.some(
                                        (record) => hasValue(record.bill_date)
                                      );
                                      const hasBlockExpenditure = records.some(
                                        (record) => actualBlockExpenditure(record) !== null
                                      );
                                      return (
                                        <section className="financial-component" key={component.key}>
                                          <h3>{component.name}</h3>
                                          <div className="financial-table-wrap">
                                            <Table bordered responsive className="financial-component-table">
                                              <thead>
                                                <tr>
                                                  {hasDistrictTarget && <th>District Target</th>}
                                                  {hasDistributedAmount && <th>Distributed Amount</th>}
                                                  {hasBlockExpenditure && <th>Expenditure</th>}
                                                  {hasAvailableAmount && <th>Available Amount</th>}
                                                  {hasBlockAllotment && <th>Block Allotment</th>}
                                                  {hasBillDate && <th>Bill Date</th>}
                                                </tr>
                                              </thead>
                                              <tbody>
                                                {records.map((record, rowIndex) => {
                                                  const expenditure = actualBlockExpenditure(record);
                                                  const rowSpan = records.length;
                                                  return (
                                                    <tr key={record.id ?? `${component.id}-${rowIndex}`}>
                                                      {rowIndex === 0 && hasDistrictTarget && (
                                                        <td rowSpan={rowSpan}>{formatMoney(componentTarget)}</td>
                                                      )}
                                                      {rowIndex === 0 && hasDistributedAmount && (
                                                        <td rowSpan={rowSpan}>{formatMoney(componentDistributed)}</td>
                                                      )}
                                                      {hasBlockExpenditure && (
                                                        <td>{expenditure === null ? "" : formatMoney(expenditure)}</td>
                                                      )}
                                                      {rowIndex === 0 && hasAvailableAmount && (
                                                        <td rowSpan={rowSpan}>{formatMoney(componentAvailable)}</td>
                                                      )}
                                                      {hasBlockAllotment && (
                                                        <td>{formatMoney(record.allot_financial_target)}</td>
                                                      )}
                                                      {hasBillDate && (
                                                        <td>{formatDate(record.bill_date)}</td>
                                                      )}
                                                    </tr>
                                                  );
                                                })}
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

export default BudgetReportFinancial;
