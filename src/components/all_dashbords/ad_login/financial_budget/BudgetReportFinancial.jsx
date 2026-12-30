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
} from "react-bootstrap";
import {
  FaCalendarAlt,
  FaCoins,
  FaFilter,
  FaLayerGroup,
  FaMoneyBillWave,
  FaSyncAlt,
} from "react-icons/fa";
import ADLeftNav from "../ADLeftNav";
import AdHeader from "../AdHeader";
import { useAuth } from "../../../../context/AuthContext";
import { fetchSchemeAllotmentReport } from "../../finance_login/budget_history_old/schemeAllotmentReport";
import SchemeAllotmentHierarchy from "../../finance_login/budget_history_old/SchemeAllotmentHierarchy";
import "./BudgetReportFinancial.css";

const toArray = (value) => (Array.isArray(value) ? value : []);

const formatAmount = (value) => {
  const amount = Number(value);
  return Number.isFinite(amount)
    ? amount.toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
    : "—";
};

const buildFinancialRows = (schemes) => {
  const rows = [];

  schemes.forEach((scheme) => {
    const schemeId = scheme.scheme_id || "";
    const schemeName = scheme.scheme_name || "Unnamed scheme";

    toArray(scheme.financial_allotments).forEach((allotment) => {
      rows.push({
        key: `scheme-${schemeId}-${allotment.id ?? rows.length}`,
        schemeId,
        schemeName,
        componentId: "",
        componentName: "—",
        type: "Scheme allocation",
        allotmentTo: "Scheme",
        district: "All districts",
        amount: allotment.amount,
        billDate: allotment.bill_date,
        remark: allotment.remark || "—",
      });
    });

    toArray(scheme.components).forEach((component) => {
      const componentId = component.component_id || "";
      const componentName = component.component_name || "Unnamed component";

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
          amount:
            districtAllocation.dist_financial_allot ??
            districtAllocation.allot_financial_target,
          billDate: districtAllocation.bill_date,
          remark: "—",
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
              amount: blockAllocation.allot_financial_target,
              billDate: blockAllocation.bill_date,
              remark: "—",
            });
          },
        );
      });
    });
  });

  return rows;
};

const BudgetReportFinancial = () => {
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
      const report = await fetchSchemeAllotmentReport((url, options) =>
        authenticatedFetch(
          url.replace(
            "scheme-allotment-report/",
            "district-scheme-allotment-report/"
          ),
          options
        )
      );
      setSchemes(report);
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

  const rows = useMemo(() => buildFinancialRows(schemes), [schemes]);
  const districts = useMemo(
    () =>
      [
        ...new Set(
          rows
            .map((row) => row.district)
            .filter((name) => name && name !== "—" && name !== "All districts"),
        ),
      ].sort(),
    [rows],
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

  const visibleSchemeIds = useMemo(
    () => new Set(visibleRows.map((row) => row.schemeId)),
    [visibleRows],
  );
  const visibleSchemes = useMemo(
    () =>
      appliedFilter
        ? schemes.filter((scheme) => visibleSchemeIds.has(scheme.scheme_id))
        : schemes,
    [appliedFilter, schemes, visibleSchemeIds],
  );

  const visibleSchemeTotal = useMemo(
    () =>
      visibleSchemes.reduce(
        (total, scheme) =>
          total +
          (scheme.total_financial_allotment !== null &&
          scheme.total_financial_allotment !== undefined
            ? Number(scheme.total_financial_allotment) || 0
            : toArray(scheme.financial_allotments).reduce(
                (allotmentTotal, allotment) =>
                  allotmentTotal + (Number(allotment.amount) || 0),
                0,
              )),
        0,
      ),
    [visibleSchemes],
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
      <ADLeftNav
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        isMobile={isMobile}
        isTablet={isTablet}
      />
      <div className="main-content-dash">
        <AdHeader toggleSidebar={toggleSidebar} />
        <Container fluid className="dashboard-box mt-3 brf-page">
          <header className="brf-header">
            <div className="brf-header-icon">
              <FaMoneyBillWave />
            </div>
            <div className="brf-header-copy">
              <span className="brf-eyebrow">FINANCE MANAGEMENT · REPORTS</span>
              <h1>Financial Budget Report</h1>
              <p>Review scheme, district and block financial allocations.</p>
            </div>
            <Button
              className="brf-refresh"
              onClick={loadReport}
              disabled={loading}
            >
              <FaSyncAlt className={loading ? "brf-spinning" : ""} />
              <span>Refresh</span>
            </Button>
          </header>

          <section className="brf-filter-grid" aria-label="Report filters">
            <Card className="brf-filter-card brf-scheme-filter">
              <div className="brf-filter-heading">
                <span className="brf-filter-icon">
                  <FaLayerGroup />
                </span>
                <div>
                  <h2>Filter report scheme-wise</h2>
                  <p>Find financial allocations by district and scheme.</p>
                </div>
              </div>
              <div className="brf-filter-controls">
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
                      <option key={district}>{district}</option>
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
                <Button
                  className="brf-filter-button"
                  onClick={applySchemeFilter}
                >
                  <FaFilter /> Filter
                </Button>
              </div>
            </Card>

            <Card className="brf-filter-card brf-component-filter">
              <div className="brf-filter-heading">
                <span className="brf-filter-icon">
                  <FaCoins />
                </span>
                <div>
                  <h2>Filter report component-wise</h2>
                  <p>Focus on financial allocations for a component.</p>
                </div>
              </div>
              <div className="brf-filter-controls">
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
                      <option key={district}>{district}</option>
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
                    {components.map((component) => (
                      <option key={component.id} value={component.id}>
                        {component.name} · {component.schemeName}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
                <Button
                  className="brf-filter-button"
                  onClick={applyComponentFilter}
                >
                  <FaFilter /> Filter
                </Button>
              </div>
            </Card>
          </section>

          <div className="brf-report-toolbar">
            <div>
              <span className="brf-section-label">ALLOTMENT REGISTER</span>
              <h2>Financial report details</h2>
            </div>
            <div className="brf-toolbar-actions">
              {appliedFilter && (
                <Badge className="brf-filter-badge">
                  {appliedFilter.kind === "scheme"
                    ? "Scheme view"
                    : "Component view"}
                </Badge>
              )}
              <Button
                variant="link"
                className="brf-clear-button"
                onClick={clearFilters}
              >
                Clear filters
              </Button>
            </div>
          </div>

          <Row className="g-3 brf-summary-row">
            <Col xs={12} sm={6} lg={4}>
              <Card className="brf-summary-card">
                <span className="brf-summary-icon">
                  <FaCalendarAlt />
                </span>
                <div>
                  <small>Schemes shown</small>
                  <strong>
                    {visibleSchemes.length.toLocaleString("en-IN")}
                  </strong>
                </div>
              </Card>
            </Col>
            <Col xs={12} sm={6} lg={4}>
              <Card className="brf-summary-card">
                <span className="brf-summary-icon brf-summary-icon-green">
                  <FaCoins />
                </span>
                <div>
                  <small>Scheme financial allotment (₹)</small>
                  <strong>{formatAmount(visibleSchemeTotal)}</strong>
                </div>
              </Card>
            </Col>
          </Row>

          {loading ? (
            <div className="brf-state">
              <Spinner animation="border" />
              <span>Loading financial report…</span>
            </div>
          ) : error ? (
            <Alert variant="danger" className="brf-alert">
              {error}
            </Alert>
          ) : (
            <SchemeAllotmentHierarchy
              schemes={visibleSchemes}
              mode="financial"
            />
          )}
        </Container>
      </div>
    </div>
  );
};

export default BudgetReportFinancial;
