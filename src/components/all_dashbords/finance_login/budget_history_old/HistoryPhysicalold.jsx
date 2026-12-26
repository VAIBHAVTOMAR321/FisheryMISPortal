import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  Col,
  Container,
  Form,
  Row,
  Spinner,
  Table,
} from "react-bootstrap";
import {
  FaBullseye,
  FaCalendarAlt,
  FaFilter,
  FaLayerGroup,
  FaRulerCombined,
  FaSyncAlt,
} from "react-icons/fa";
import FinanceLeftNav from "../FinanceLeftNav";
import FinanceHeader from "../FinanceHeader";
import { useAuth } from "../../../../context/AuthContext";
import { fetchSchemeAllotmentReport } from "./schemeAllotmentReport";
import "./HistoryPhysicalold.css";

const toArray = (value) => (Array.isArray(value) ? value : []);

const formatQuantity = (value) => {
  const quantity = Number(value);
  return Number.isFinite(quantity)
    ? quantity.toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
    : "—";
};

const formatDate = (value) => {
  if (!value) return "—";
  const datePart = String(value).split("T")[0];
  const date = new Date(`${datePart}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? datePart
    : date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
};

const firstValue = (value) => (Array.isArray(value) ? value[0] : value);

const buildPhysicalRows = (schemes) => {
  const rows = [];

  schemes.forEach((scheme) => {
    const schemeId = scheme.scheme_id || "";
    const schemeName = scheme.scheme_name || "Unnamed scheme";

    toArray(scheme.components).forEach((component) => {
      const componentId = component.component_id || "";
      const componentName = component.component_name || "Unnamed component";

      toArray(component.physical_allotments).forEach((allotment) => {
        rows.push({
          key: `component-${componentId}-${allotment.id ?? rows.length}`,
          schemeId,
          schemeName,
          componentId,
          componentName,
          type: "Component allocation",
          allotmentTo: "Component",
          district: "All districts",
          target: allotment.target,
          achieved: "—",
          billDate: allotment.bill_date,
        });
      });

      toArray(component.district_allotments).forEach((districtAllocation) => {
        rows.push({
          key: `district-${componentId}-${districtAllocation.id ?? rows.length}`,
          schemeId,
          schemeName,
          componentId,
          componentName,
          type: "District allocation",
          allotmentTo: "District",
          district: districtAllocation.district || "—",
          target:
            districtAllocation.dist_physical_allot ??
            districtAllocation.allot_physical_target,
          achieved: firstValue(districtAllocation.dist_achievement_list) ?? "—",
          billDate: districtAllocation.bill_date,
        });

        toArray(districtAllocation.block_allotments).forEach(
          (blockAllocation) => {
            rows.push({
              key: `block-${componentId}-${blockAllocation.id ?? rows.length}`,
              schemeId,
              schemeName,
              componentId,
              componentName,
              type: "Block allocation",
              allotmentTo: blockAllocation.block || "Block",
              district:
                blockAllocation.district || districtAllocation.district || "—",
              target: blockAllocation.allot_physical_target,
              achieved:
                firstValue(blockAllocation.achievement_list) ?? "—",
              billDate: blockAllocation.bill_date,
            });
          }
        );
      });
    });
  });

  return rows;
};

const HistoryPhysicalold = () => {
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

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const report = await fetchSchemeAllotmentReport(authenticatedFetch);
      setSchemes(report);
    } catch (loadError) {
      setError(loadError.message || "Unable to load the physical report.");
      setSchemes([]);
    } finally {
      setLoading(false);
    }
  }, [authenticatedFetch]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const rows = useMemo(() => buildPhysicalRows(schemes), [schemes]);
  const districts = useMemo(
    () =>
      [...new Set(rows.map((row) => row.district).filter((name) => name && name !== "—" && name !== "All districts"))].sort(),
    [rows]
  );
  const components = useMemo(() => {
    const componentMap = new Map();
    rows.forEach((row) => {
      if (row.componentId && !componentMap.has(row.componentId)) {
        componentMap.set(row.componentId, {
          id: row.componentId,
          name: row.componentName,
          schemeName: row.schemeName,
        });
      }
    });
    return [...componentMap.values()];
  }, [rows]);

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

  const visibleTargetTotal = useMemo(
    () =>
      visibleRows.reduce(
        (total, row) =>
          row.type === "Component allocation"
            ? total + (Number(row.target) || 0)
            : total,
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
        <Container fluid className="dashboard-box mt-3 hpo-page">
          <header className="hpo-header">
            <div className="hpo-header-icon"><FaBullseye /></div>
            <div className="hpo-header-copy">
              <span className="hpo-eyebrow">FINANCE MANAGEMENT · REPORTS</span>
              <h1>Physical Allotment History</h1>
              <p>Review component, district and block physical targets.</p>
            </div>
            <Button className="hpo-refresh" onClick={loadReport} disabled={loading}>
              <FaSyncAlt className={loading ? "hpo-spinning" : ""} />
              <span>Refresh</span>
            </Button>
          </header>

          <section className="hpo-filter-grid" aria-label="Report filters">
            <Card className="hpo-filter-card hpo-scheme-filter">
              <div className="hpo-filter-heading">
                <span className="hpo-filter-icon"><FaLayerGroup /></span>
                <div><h2>Filter report scheme-wise</h2><p>Find physical targets by district and scheme.</p></div>
              </div>
              <div className="hpo-filter-controls">
                <Form.Group>
                  <Form.Label>District</Form.Label>
                  <Form.Select
                    value={schemeDraft.district}
                    onChange={(event) => setSchemeDraft((current) => ({ ...current, district: event.target.value }))}
                  >
                    <option value="">All districts</option>
                    {districts.map((district) => <option key={district}>{district}</option>)}
                  </Form.Select>
                </Form.Group>
                <Form.Group>
                  <Form.Label>Scheme</Form.Label>
                  <Form.Select
                    value={schemeDraft.scheme}
                    onChange={(event) => setSchemeDraft((current) => ({ ...current, scheme: event.target.value }))}
                  >
                    <option value="">All schemes</option>
                    {schemes.map((scheme) => (
                      <option key={scheme.scheme_id} value={scheme.scheme_id}>{scheme.scheme_name || scheme.scheme_id}</option>
                    ))}
                  </Form.Select>
                </Form.Group>
                <Button className="hpo-filter-button" onClick={applySchemeFilter}><FaFilter /> Filter</Button>
              </div>
            </Card>

            <Card className="hpo-filter-card hpo-component-filter">
              <div className="hpo-filter-heading">
                <span className="hpo-filter-icon"><FaRulerCombined /></span>
                <div><h2>Filter report component-wise</h2><p>Focus on physical targets for a component.</p></div>
              </div>
              <div className="hpo-filter-controls">
                <Form.Group>
                  <Form.Label>District</Form.Label>
                  <Form.Select
                    value={componentDraft.district}
                    onChange={(event) => setComponentDraft((current) => ({ ...current, district: event.target.value }))}
                  >
                    <option value="">All districts</option>
                    {districts.map((district) => <option key={district}>{district}</option>)}
                  </Form.Select>
                </Form.Group>
                <Form.Group>
                  <Form.Label>Component</Form.Label>
                  <Form.Select
                    value={componentDraft.component}
                    onChange={(event) => setComponentDraft((current) => ({ ...current, component: event.target.value }))}
                  >
                    <option value="">All components</option>
                    {components.map((component) => (
                      <option key={component.id} value={component.id}>{component.name} · {component.schemeName}</option>
                    ))}
                  </Form.Select>
                </Form.Group>
                <Button className="hpo-filter-button" onClick={applyComponentFilter}><FaFilter /> Filter</Button>
              </div>
            </Card>
          </section>

          <div className="hpo-report-toolbar">
            <div>
              <span className="hpo-section-label">TARGET REGISTER</span>
              <h2>Physical report details</h2>
            </div>
            <div className="hpo-toolbar-actions">
              {appliedFilter && <Badge className="hpo-filter-badge">{appliedFilter.kind === "scheme" ? "Scheme view" : "Component view"}</Badge>}
              <Button variant="link" className="hpo-clear-button" onClick={clearFilters}>Clear filters</Button>
            </div>
          </div>

          <Row className="g-3 hpo-summary-row">
            <Col xs={12} sm={6} lg={4}>
              <Card className="hpo-summary-card">
                <span className="hpo-summary-icon"><FaCalendarAlt /></span>
                <div><small>Allocation records shown</small><strong>{visibleRows.length.toLocaleString("en-IN")}</strong></div>
              </Card>
            </Col>
            <Col xs={12} sm={6} lg={4}>
              <Card className="hpo-summary-card">
                <span className="hpo-summary-icon hpo-summary-icon-green"><FaRulerCombined /></span>
                <div><small>Component-level target sum</small><strong>{formatQuantity(visibleTargetTotal)}</strong></div>
              </Card>
            </Col>
          </Row>

          {loading ? (
            <div className="hpo-state"><Spinner animation="border" /><span>Loading physical report…</span></div>
          ) : error ? (
            <Alert variant="danger" className="hpo-alert">{error}</Alert>
          ) : (
            <Card className="hpo-table-card">
              <div className="hpo-table-wrap">
                <Table hover className="hpo-table mb-0">
                  <thead>
                    <tr><th>No.</th><th>Scheme Name</th><th>Component Name</th><th>Type</th><th>Allotment To</th><th>District</th><th className="text-end">Physical Target</th><th className="text-end">Achieved</th><th>Bill Date</th></tr>
                  </thead>
                  <tbody>
                    {visibleRows.map((row, index) => (
                      <tr key={row.key}>
                        <td className="hpo-row-number">{String(index + 1).padStart(2, "0")}</td>
                        <td className="hpo-primary-cell">{row.schemeName}<small>{row.schemeId}</small></td>
                        <td>{row.componentName}</td>
                        <td><Badge className={`hpo-type-badge ${row.type === "Block allocation" ? "hpo-block-badge" : row.type === "District allocation" ? "hpo-district-badge" : "hpo-component-badge"}`}>{row.type}</Badge></td>
                        <td>{row.allotmentTo}</td>
                        <td>{row.district}</td>
                        <td className="text-end hpo-target">{formatQuantity(row.target)}</td>
                        <td className="text-end">{formatQuantity(row.achieved)}</td>
                        <td>{formatDate(row.billDate)}</td>
                      </tr>
                    ))}
                    {visibleRows.length === 0 && (
                      <tr><td colSpan="9" className="hpo-empty">No physical allotment records match these filters.</td></tr>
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

export default HistoryPhysicalold;
