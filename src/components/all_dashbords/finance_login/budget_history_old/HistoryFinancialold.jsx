import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  Col,
  Collapse,
  Container,
  Form,
  Row,
  Spinner,
} from "react-bootstrap";
import {
  FaArrowDown,
  FaArrowRight,
  FaCalendarAlt,
  FaChevronDown,
  FaChevronRight,
  FaCoins,
  FaFilter,
  FaLayerGroup,
  FaMoneyBillWave,
  FaSyncAlt,
} from "react-icons/fa";
import FinanceLeftNav from "../FinanceLeftNav";
import FinanceHeader from "../FinanceHeader";
import { useAuth } from "../../../../context/AuthContext";
import { fetchSchemeAllotmentReport } from "./schemeAllotmentReport";
import SchemeAllotmentHierarchy from "./SchemeAllotmentHierarchy";
import "./HistoryFinancialold.css";

const toArray = (value) => (Array.isArray(value) ? value : []);

const formatAmount = (value) => {
  if (value === null || value === undefined || value === "") return "—";
  const amount = Number(value);
  return Number.isFinite(amount)
    ? amount.toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
    : String(value);
};

const formatDateTime = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
};

const formatFieldValue = (key, value) => {
  if (value === null || value === undefined || value === "") return "—";
  if (Array.isArray(value)) {
    return value.length > 0 ? value.join(" | ") : "[] (empty)";
  }
  if (typeof value === "object") {
    return JSON.stringify(value);
  }
  if (key.endsWith("_at")) {
    return formatDateTime(value);
  }
  if (key === "bill_date") {
    return formatDate(value);
  }
  return String(value);
};

const FieldGrid = ({ obj, excludeKeys = [] }) => {
  const entries = Object.entries(obj || {}).filter(
    ([key]) => !excludeKeys.includes(key)
  );
  if (entries.length === 0) return null;

  return (
    <Row className="g-2 mt-2 small">
      {entries.map(([key, value]) => (
        <Col xs={12} sm={6} md={4} lg={3} key={key}>
          <div className="p-2 rounded bg-light border h-100">
            <div
              className="text-muted fw-semibold"
              style={{ fontSize: "0.75rem" }}
            >
              {key}
            </div>
            <div
              className="fw-medium text-break"
              style={{ fontSize: "0.85rem" }}
            >
              {formatFieldValue(key, value)}
            </div>
          </div>
        </Col>
      ))}
    </Row>
  );
};

const SequenceArrow = ({ label, colorClass = "text-primary" }) => (
  <div className="d-flex align-items-center gap-2 my-2 ps-3">
    <div
      className={`d-flex align-items-center justify-content-center rounded-circle border bg-white ${colorClass}`}
      style={{ width: 26, height: 26 }}
    >
      <FaArrowDown size={12} />
    </div>
    <span className={`small fw-semibold ${colorClass}`}>{label}</span>
  </div>
);

const HistoryFinancialold = () => {
  const { authenticatedFetch } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const [schemes, setSchemes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [schemeDraft, setSchemeDraft] = useState({ district: "", scheme: "" });
  const [componentDraft, setComponentDraft] = useState({
    district: "",
    component: "",
  });
  const [appliedFilter, setAppliedFilter] = useState(null);

  const [openSchemes, setOpenSchemes] = useState({});
  const [openComponents, setOpenComponents] = useState({});
  const [openDistricts, setOpenDistricts] = useState({});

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

  const toggleSidebar = () => setSidebarOpen((open) => !open);

  const toggleMapKey = (setter, key) =>
    setter((prev) => ({ ...prev, [key]: !prev[key] }));

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const report = await fetchSchemeAllotmentReport(authenticatedFetch);
      const list = toArray(report);
      setSchemes(list);

      // Auto-expand schemes that have allotments/components on load
      const initialSchemes = {};
      const initialComponents = {};
      const initialDistricts = {};

      list.forEach((scheme) => {
        const hasAllotments = toArray(scheme.financial_allotments).length > 0;
        const comps = toArray(scheme.components);
        if (hasAllotments || comps.length > 0) {
          initialSchemes[scheme.scheme_id] = true;
        }
        comps.forEach((comp) => {
          const dists = toArray(comp.district_allotments);
          if (dists.length > 0) {
            initialComponents[comp.component_id] = true;
          }
          dists.forEach((dist) => {
            if (toArray(dist.block_allotments).length > 0) {
              initialDistricts[dist.id] = true;
            }
          });
        });
      });

      setOpenSchemes(initialSchemes);
      setOpenComponents(initialComponents);
      setOpenDistricts(initialDistricts);
    } catch (loadError) {
      setError(loadError.message || "Unable to load the financial report.");
      setSchemes([]);
    } finally {
      setLoading(false);
    }
  }, [authenticatedFetch]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const districts = useMemo(() => {
    const names = new Set();
    toArray(schemes).forEach((scheme) => {
      toArray(scheme.components).forEach((comp) => {
        toArray(comp.district_allotments).forEach((dist) => {
          if (dist.district) names.add(dist.district);
          toArray(dist.block_allotments).forEach((blk) => {
            if (blk.district) names.add(blk.district);
          });
        });
      });
    });
    return [...names].sort();
  }, [schemes]);

  const allComponents = useMemo(() => {
    const map = new Map();
    toArray(schemes).forEach((scheme) => {
      toArray(scheme.components).forEach((comp) => {
        if (comp.component_id && !map.has(comp.component_id)) {
          map.set(comp.component_id, {
            id: comp.component_id,
            name: comp.component_name || comp.component_id,
            schemeName: scheme.scheme_name || scheme.scheme_id,
          });
        }
      });
    });
    return [...map.values()];
  }, [schemes]);

  const visibleRows = useMemo(() => {
    if (!appliedFilter) return rows;
    return rows.filter((row) => {
      if (appliedFilter.kind === "scheme") {
        return (
          (!appliedFilter.scheme || row.schemeId === appliedFilter.scheme) &&
          (!appliedFilter.district || row.district === appliedFilter.district)
        );
      }
      return (
        row.componentId &&
        (!appliedFilter.component ||
          row.componentId === appliedFilter.component) &&
        (!appliedFilter.district || row.district === appliedFilter.district)
      );
    });
  }, [appliedFilter, rows]);

  const visibleSchemeTotal = useMemo(
    () =>
      visibleRows.reduce(
        (total, row) =>
          row.type === "Scheme allocation" ? total + (Number(row.amount) || 0) : total,
        0
      ),
    [visibleRows]
  );

  const applySchemeFilter = () =>
    setAppliedFilter({ kind: "scheme", ...schemeDraft });
  const applyComponentFilter = () =>
    setAppliedFilter({ kind: "component", ...componentDraft });
  const clearFilters = () => {
    setSchemeDraft({ district: "", scheme: "" });
    setComponentDraft({ district: "", component: "" });
    setAppliedFilter(null);
  };

  return (
    <div className="dashboard-container">
      <FinanceLeftNav
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        isMobile={isMobile}
        isTablet={isTablet}
      />
      <div className="main-content-dash">
        <FinanceHeader toggleSidebar={toggleSidebar} />
        <Container fluid className="dashboard-box mt-3 hfo-page">
          <header className="hfo-header">
            <div className="hfo-header-icon">
              <FaMoneyBillWave />
            </div>
            <div className="hfo-header-copy">
              <span className="hfo-eyebrow">FINANCE MANAGEMENT · REPORTS</span>
              <h1>Financial Allotment History</h1>
              <p>
                Sequential arrow flow from Scheme → Component → District → Block.
              </p>
            </div>
            <Button
              className="hfo-refresh"
              onClick={loadReport}
              disabled={loading}
            >
              <FaSyncAlt className={loading ? "hfo-spinning" : ""} />
              <span>Refresh</span>
            </Button>
          </header>

          <section className="hfo-filter-grid" aria-label="Report filters">
            <Card className="hfo-filter-card hfo-scheme-filter">
              <div className="hfo-filter-heading">
                <span className="hfo-filter-icon">
                  <FaLayerGroup />
                </span>
                <div>
                  <h2>Filter report scheme-wise</h2>
                  <p>Find financial allocations by district and scheme.</p>
                </div>
              </div>
              <div className="hfo-filter-controls">
                <Form.Group>
                  <Form.Label>District</Form.Label>
                  <Form.Select
                    value={schemeDraft.district}
                    onChange={(event) =>
                      setSchemeDraft((current) => ({
                        ...current,
                        district: event.target.value,
                      }))
                    }
                  >
                    <option value="">All districts</option>
                    {districts.map((district) => (
                      <option key={district} value={district}>
                        {district}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
                <Form.Group>
                  <Form.Label>Scheme</Form.Label>
                  <Form.Select
                    value={schemeDraft.scheme}
                    onChange={(event) =>
                      setSchemeDraft((current) => ({
                        ...current,
                        scheme: event.target.value,
                      }))
                    }
                  >
                    <option value="">All schemes</option>
                    {schemes.map((scheme) => (
                      <option key={scheme.scheme_id} value={scheme.scheme_id}>
                        {scheme.scheme_name || scheme.scheme_id}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
                <Button className="hfo-filter-button" onClick={applySchemeFilter}>
                  <FaFilter /> Filter
                </Button>
              </div>
            </Card>

            <Card className="hfo-filter-card hfo-component-filter">
              <div className="hfo-filter-heading">
                <span className="hfo-filter-icon">
                  <FaCoins />
                </span>
                <div>
                  <h2>Filter report component-wise</h2>
                  <p>Focus on financial allocations for a component.</p>
                </div>
              </div>
              <div className="hfo-filter-controls">
                <Form.Group>
                  <Form.Label>District</Form.Label>
                  <Form.Select
                    value={componentDraft.district}
                    onChange={(event) =>
                      setComponentDraft((current) => ({
                        ...current,
                        district: event.target.value,
                      }))
                    }
                  >
                    <option value="">All districts</option>
                    {districts.map((district) => (
                      <option key={district} value={district}>
                        {district}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
                <Form.Group>
                  <Form.Label>Component</Form.Label>
                  <Form.Select
                    value={componentDraft.component}
                    onChange={(event) =>
                      setComponentDraft((current) => ({
                        ...current,
                        component: event.target.value,
                      }))
                    }
                  >
                    <option value="">All components</option>
                    {allComponents.map((component) => (
                      <option key={component.id} value={component.id}>
                        {component.name} · {component.schemeName}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
                <Button
                  className="hfo-filter-button"
                  onClick={applyComponentFilter}
                >
                  <FaFilter /> Filter
                </Button>
              </div>
            </Card>
          </section>

          <div className="hfo-report-toolbar">
            <div>
              <span className="hfo-section-label">ALLOTMENT SEQUENCE</span>
              <h2 className="d-flex align-items-center flex-wrap gap-2">
                <Badge bg="primary">1. Scheme</Badge>
                <FaArrowRight className="text-muted fs-6" />
                <Badge bg="info" text="dark">2. Component</Badge>
                <FaArrowRight className="text-muted fs-6" />
                <Badge bg="warning" text="dark">3. District</Badge>
                <FaArrowRight className="text-muted fs-6" />
                <Badge bg="dark">4. Block</Badge>
              </h2>
            </div>
            <div className="hfo-toolbar-actions">
              {appliedFilter && (
                <Badge className="hfo-filter-badge">
                  {appliedFilter.kind === "scheme"
                    ? "Scheme view"
                    : "Component view"}
                </Badge>
              )}
              <Button
                variant="link"
                className="hfo-clear-button"
                onClick={clearFilters}
              >
                Clear filters
              </Button>
            </div>
          </div>

          <Row className="g-3 hfo-summary-row">
            <Col xs={12} sm={6} lg={4}>
              <Card className="hfo-summary-card">
                <span className="hfo-summary-icon"><FaCalendarAlt /></span>
                <div><small>Allocation records shown</small><strong>{visibleRows.length.toLocaleString("en-IN")}</strong></div>
              </Card>
            </Col>
            <Col xs={12} sm={6} lg={4}>
              <Card className="hfo-summary-card">
                <span className="hfo-summary-icon hfo-summary-icon-green"><FaCoins /></span>
                <div><small>Scheme-level allotments (₹)</small><strong>{formatAmount(visibleSchemeTotal)}</strong></div>
              </Card>
            </Col>
          </Row>

          {loading ? (
            <div className="hfo-state">
              <Spinner animation="border" />
              <span>Loading financial report…</span>
            </div>
          ) : error ? (
            <Alert variant="danger" className="hfo-alert">{error}</Alert>
          ) : (
            <Card className="hfo-table-card">
              <div className="hfo-table-wrap">
                <Table hover className="hfo-table mb-0">
                  <thead>
                    <tr><th>No.</th><th>Scheme Name</th><th>Component Name</th><th>Type</th><th>Allotment To</th><th>District</th><th className="text-end">Budget Amount (₹)</th><th>Bill Date</th><th>Remark</th></tr>
                  </thead>
                  <tbody>
                    {visibleRows.map((row, index) => (
                      <tr key={row.key}>
                        <td className="hfo-row-number">{String(index + 1).padStart(2, "0")}</td>
                        <td className="hfo-primary-cell">{row.schemeName}<small>{row.schemeId}</small></td>
                        <td>{row.componentName}</td>
                        <td><Badge className={`hfo-type-badge ${row.type === "Block allocation" ? "hfo-block-badge" : row.type === "District allocation" ? "hfo-district-badge" : "hfo-scheme-badge"}`}>{row.type}</Badge></td>
                        <td>{row.allotmentTo}</td>
                        <td>{row.district}</td>
                        <td className="text-end hfo-amount">{formatAmount(row.amount)}</td>
                        <td>{formatDate(row.billDate)}</td>
                        <td>{row.remark}</td>
                      </tr>
                    ))}
                    {visibleRows.length === 0 && (
                      <tr><td colSpan="9" className="hfo-empty">No financial allotment records match these filters.</td></tr>
                    )}
                  </tbody>
                </Table>
              </div>
            </Card>
          )}
        </Container>
      </div>
    </div>
  );
};

export default HistoryFinancialold;