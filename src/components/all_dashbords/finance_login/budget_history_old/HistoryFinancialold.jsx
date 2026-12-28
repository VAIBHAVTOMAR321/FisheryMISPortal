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

  const filteredSchemes = useMemo(() => {
    const list = toArray(schemes);
    if (!appliedFilter) return list;

    return list
      .map((scheme) => {
        if (appliedFilter.kind === "scheme") {
          if (appliedFilter.scheme && scheme.scheme_id !== appliedFilter.scheme) {
            return null;
          }
          if (!appliedFilter.district) {
            return scheme;
          }
          const matchingComponents = toArray(scheme.components)
            .map((comp) => {
              const matchingDists = toArray(comp.district_allotments).filter(
                (dist) =>
                  dist.district === appliedFilter.district ||
                  toArray(dist.block_allotments).some(
                    (blk) => blk.district === appliedFilter.district
                  )
              );
              return matchingDists.length > 0
                ? { ...comp, district_allotments: matchingDists }
                : null;
            })
            .filter(Boolean);

          return matchingComponents.length > 0
            ? { ...scheme, components: matchingComponents }
            : null;
        }

        const matchingComponents = toArray(scheme.components)
          .filter(
            (comp) =>
              !appliedFilter.component ||
              comp.component_id === appliedFilter.component
          )
          .map((comp) => {
            if (!appliedFilter.district) return comp;
            const matchingDists = toArray(comp.district_allotments).filter(
              (dist) =>
                dist.district === appliedFilter.district ||
                toArray(dist.block_allotments).some(
                  (blk) => blk.district === appliedFilter.district
                )
            );
            return matchingDists.length > 0
              ? { ...comp, district_allotments: matchingDists }
              : null;
          })
          .filter(Boolean);

        return matchingComponents.length > 0
          ? { ...scheme, financial_allotments: [], components: matchingComponents }
          : null;
      })
      .filter(Boolean);
  }, [appliedFilter, schemes]);

  const summaryStats = useMemo(() => {
    let totalSchemeAllotments = 0;
    let totalRecords = 0;

    filteredSchemes.forEach((scheme) => {
      const finAllots = toArray(scheme.financial_allotments);
      const comps = toArray(scheme.components);

      if (finAllots.length > 0) {
        finAllots.forEach((a) => {
          totalSchemeAllotments += Number(a.amount) || 0;
          totalRecords += 1;
        });
      } else if (comps.length === 0) {
        totalRecords += 1;
      }

      comps.forEach((comp) => {
        const dists = toArray(comp.district_allotments);
        if (dists.length === 0) {
          totalRecords += 1;
        }
        dists.forEach((dist) => {
          totalRecords += 1;
          totalRecords += toArray(dist.block_allotments).length;
        });
      });
    });

    return { totalRecords, totalSchemeAllotments };
  }, [filteredSchemes]);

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
                <span className="hfo-summary-icon">
                  <FaCalendarAlt />
                </span>
                <div>
                  <small>Schemes listed</small>
                  <strong>{filteredSchemes.length.toLocaleString("en-IN")}</strong>
                </div>
              </Card>
            </Col>
            <Col xs={12} sm={6} lg={4}>
              <Card className="hfo-summary-card">
                <span className="hfo-summary-icon">
                  <FaLayerGroup />
                </span>
                <div>
                  <small>Total hierarchy records</small>
                  <strong>
                    {summaryStats.totalRecords.toLocaleString("en-IN")}
                  </strong>
                </div>
              </Card>
            </Col>
            <Col xs={12} sm={6} lg={4}>
              <Card className="hfo-summary-card">
                <span className="hfo-summary-icon hfo-summary-icon-green">
                  <FaCoins />
                </span>
                <div>
                  <small>Scheme-level allotments (₹)</small>
                  <strong>
                    {formatAmount(summaryStats.totalSchemeAllotments)}
                  </strong>
                </div>
              </Card>
            </Col>
          </Row>

          {loading ? (
            <div className="hfo-state">
              <Spinner animation="border" />
              <span>Loading financial report…</span>
            </div>
          ) : error ? (
            <Alert variant="danger" className="hfo-alert">
              {error}
            </Alert>
          ) : filteredSchemes.length === 0 ? (
            <Card className="p-4 text-center text-muted">
              No financial allotment records match these filters.
            </Card>
          ) : (
            <div className="d-flex flex-column gap-4 mt-3">
              {filteredSchemes.map((scheme) => {
                const isSchemeOpen = Boolean(openSchemes[scheme.scheme_id]);
                const finAllotments = toArray(scheme.financial_allotments);
                const components = toArray(scheme.components);

                return (
                  <Card
                    key={scheme.scheme_id}
                    className="shadow-sm border border-primary border-opacity-25"
                  >
                    {/* STEP 1: SCHEME */}
                    <Card.Header className="bg-white py-3">
                      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                        <div className="d-flex align-items-center gap-2">
                          <Button
                            variant="outline-primary"
                            size="sm"
                            onClick={() =>
                              toggleMapKey(setOpenSchemes, scheme.scheme_id)
                            }
                          >
                            {isSchemeOpen ? (
                              <FaChevronDown />
                            ) : (
                              <FaChevronRight />
                            )}
                          </Button>
                          <div className="d-flex align-items-center gap-2 flex-wrap">
                            <Badge bg="primary">1. Scheme</Badge>
                            <strong className="fs-6">
                              {scheme.scheme_name || "Unnamed scheme"}
                            </strong>
                            <code className="text-muted">
                              {scheme.scheme_id}
                            </code>
                          </div>
                        </div>

                        <div className="d-flex align-items-center gap-3 flex-wrap">
                          <span className="small">
                            <strong>Total Financial Allotment:</strong> ₹
                            {formatAmount(scheme.total_financial_allotment)}
                          </span>
                          <Badge bg="success">
                            {finAllotments.length} Financial Allotments
                          </Badge>
                          <Badge bg="info" text="dark">
                            {components.length} Components
                          </Badge>
                        </div>
                      </div>

                      <FieldGrid
                        obj={scheme}
                        excludeKeys={["financial_allotments", "components"]}
                      />
                    </Card.Header>

                    <Collapse in={isSchemeOpen}>
                      <Card.Body className="bg-light bg-opacity-50 pt-2">
                        {/* STEP 1A: SCHEME FINANCIAL ALLOTMENTS */}
                        <SequenceArrow
                          label={`Financial Allotments (${finAllotments.length})`}
                          colorClass="text-success"
                        />
                        {finAllotments.length === 0 ? (
                          <div className="text-muted small fst-italic ps-5 mb-2">
                            No scheme-level financial allotments.
                          </div>
                        ) : (
                          <div className="d-flex flex-column gap-2 ms-4 ps-3 border-start border-2 border-success">
                            {finAllotments.map((allot) => (
                              <Card key={allot.id} className="border">
                                <Card.Body className="py-2 px-3">
                                  <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                                    <div>
                                      <Badge bg="success" className="me-2">
                                        Allotment #{allot.id}
                                      </Badge>
                                      <strong>
                                        ₹{formatAmount(allot.amount)}
                                      </strong>
                                      <span className="text-muted small ms-2">
                                        Bill Date: {formatDate(allot.bill_date)}
                                      </span>
                                    </div>
                                    <span className="small text-muted">
                                      Created by: {allot.created_by || "—"}
                                    </span>
                                  </div>
                                  <FieldGrid obj={allot} />
                                </Card.Body>
                              </Card>
                            ))}
                          </div>
                        )}

                        {/* STEP 2: COMPONENTS */}
                        <SequenceArrow
                          label={`2. Components (${components.length})`}
                          colorClass="text-info"
                        />
                        {components.length === 0 ? (
                          <div className="text-muted small fst-italic ps-5">
                            No components under this scheme.
                          </div>
                        ) : (
                          <div className="d-flex flex-column gap-3 ms-4 ps-3 border-start border-2 border-info">
                            {components.map((comp) => {
                              const isCompOpen = Boolean(
                                openComponents[comp.component_id]
                              );
                              const distAllots = toArray(
                                comp.district_allotments
                              );
                              const physAllots = toArray(
                                comp.physical_allotments
                              );

                              return (
                                <Card key={comp.component_id} className="border">
                                  <Card.Header className="bg-white py-2">
                                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                                      <div className="d-flex align-items-center gap-2">
                                        <Button
                                          variant="outline-info"
                                          size="sm"
                                          onClick={() =>
                                            toggleMapKey(
                                              setOpenComponents,
                                              comp.component_id
                                            )
                                          }
                                        >
                                          {isCompOpen ? (
                                            <FaChevronDown />
                                          ) : (
                                            <FaChevronRight />
                                          )}
                                        </Button>
                                        <div>
                                          <Badge
                                            bg="info"
                                            text="dark"
                                            className="me-2"
                                          >
                                            2. Component
                                          </Badge>
                                          <strong>
                                            {comp.component_name ||
                                              "Unnamed component"}
                                          </strong>
                                          <code className="ms-2 text-muted">
                                            {comp.component_id}
                                          </code>
                                        </div>
                                      </div>

                                      <div className="d-flex align-items-center gap-2 flex-wrap small">
                                        <span>
                                          <strong>Physical Target:</strong>{" "}
                                          {formatAmount(
                                            comp.total_physical_target
                                          )}
                                        </span>
                                        <Badge bg="secondary">
                                          {physAllots.length} Physical Allots
                                        </Badge>
                                        <Badge bg="warning" text="dark">
                                          {distAllots.length} District Allots
                                        </Badge>
                                      </div>
                                    </div>

                                    <FieldGrid
                                      obj={comp}
                                      excludeKeys={[
                                        "physical_allotments",
                                        "district_allotments",
                                      ]}
                                    />

                                    {physAllots.length > 0 && (
                                      <div className="mt-2 small">
                                        <strong>Physical Allotments:</strong>
                                        <div className="d-flex flex-column gap-1 mt-1">
                                          {physAllots.map((pa) => (
                                            <div
                                              key={pa.id}
                                              className="p-2 rounded bg-light border"
                                            >
                                              <strong>#{pa.id}</strong> — Target:{" "}
                                              {formatAmount(pa.target)} | Bill
                                              Date: {formatDate(pa.bill_date)} |
                                              Created By: {pa.created_by || "—"}{" "}
                                              | Created At:{" "}
                                              {formatDateTime(pa.created_at)} |
                                              Updated At:{" "}
                                              {formatDateTime(pa.updated_at)}
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                    )}
                                  </Card.Header>

                                  <Collapse in={isCompOpen}>
                                    <Card.Body className="bg-light pt-2">
                                      {/* STEP 3: DISTRICT ALLOTMENTS */}
                                      <SequenceArrow
                                        label={`3. District Allotments (${distAllots.length})`}
                                        colorClass="text-warning"
                                      />
                                      {distAllots.length === 0 ? (
                                        <div className="text-muted small fst-italic ps-5">
                                          No district allotments for this
                                          component.
                                        </div>
                                      ) : (
                                        <div className="d-flex flex-column gap-2 ms-4 ps-3 border-start border-2 border-warning">
                                          {distAllots.map((dist) => {
                                            const isDistOpen = Boolean(
                                              openDistricts[dist.id]
                                            );
                                            const blockAllots = toArray(
                                              dist.block_allotments
                                            );

                                            return (
                                              <Card
                                                key={dist.id}
                                                className="border"
                                              >
                                                <Card.Header className="bg-white py-2">
                                                  <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                                                    <div className="d-flex align-items-center gap-2">
                                                      <Button
                                                        variant="outline-warning"
                                                        size="sm"
                                                        onClick={() =>
                                                          toggleMapKey(
                                                            setOpenDistricts,
                                                            dist.id
                                                          )
                                                        }
                                                      >
                                                        {isDistOpen ? (
                                                          <FaChevronDown />
                                                        ) : (
                                                          <FaChevronRight />
                                                        )}
                                                      </Button>
                                                      <div>
                                                        <Badge
                                                          bg="warning"
                                                          text="dark"
                                                          className="me-2"
                                                        >
                                                          3. District #{dist.id}
                                                        </Badge>
                                                        <strong>
                                                          {dist.district || "—"}
                                                        </strong>
                                                      </div>
                                                    </div>

                                                    <div className="d-flex align-items-center gap-2 flex-wrap small">
                                                      <span>
                                                        <strong>
                                                          Allot Fin Target:
                                                        </strong>{" "}
                                                        ₹
                                                        {formatAmount(
                                                          dist.allot_financial_target
                                                        )}
                                                      </span>
                                                      <span>
                                                        <strong>
                                                          Avail Fin:
                                                        </strong>{" "}
                                                        ₹
                                                        {formatAmount(
                                                          dist.avail_fin_allo
                                                        )}
                                                      </span>
                                                      <Badge bg="dark">
                                                        {blockAllots.length}{" "}
                                                        Block Allots
                                                      </Badge>
                                                    </div>
                                                  </div>

                                                  <FieldGrid
                                                    obj={dist}
                                                    excludeKeys={[
                                                      "block_allotments",
                                                    ]}
                                                  />
                                                </Card.Header>

                                                <Collapse in={isDistOpen}>
                                                  <Card.Body className="bg-light pt-2">
                                                    {/* STEP 4: BLOCK ALLOTMENTS */}
                                                    <SequenceArrow
                                                      label={`4. Block Allotments (${blockAllots.length})`}
                                                      colorClass="text-dark"
                                                    />
                                                    {blockAllots.length ===
                                                    0 ? (
                                                      <div className="text-muted small fst-italic ps-5">
                                                        No block allotments
                                                        under {dist.district}.
                                                      </div>
                                                    ) : (
                                                      <div className="d-flex flex-column gap-2 ms-4 ps-3 border-start border-2 border-dark">
                                                        {blockAllots.map(
                                                          (blk) => (
                                                            <Card
                                                              key={blk.id}
                                                              className="border bg-white"
                                                            >
                                                              <Card.Body className="py-2 px-3">
                                                                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                                                                  <div>
                                                                    <Badge
                                                                      bg="dark"
                                                                      className="me-2"
                                                                    >
                                                                      4. Block #
                                                                      {blk.id}
                                                                    </Badge>
                                                                    <strong>
                                                                      {blk.block ||
                                                                        "—"}
                                                                    </strong>
                                                                    <span className="text-muted small ms-2">
                                                                      (
                                                                      {
                                                                        blk.district
                                                                      }
                                                                      )
                                                                    </span>
                                                                  </div>
                                                                  <div className="small">
                                                                    <strong>
                                                                      Allot Fin
                                                                      Target:
                                                                    </strong>{" "}
                                                                    ₹
                                                                    {formatAmount(
                                                                      blk.allot_financial_target
                                                                    )}
                                                                  </div>
                                                                </div>
                                                                <FieldGrid
                                                                  obj={blk}
                                                                />
                                                              </Card.Body>
                                                            </Card>
                                                          )
                                                        )}
                                                      </div>
                                                    )}
                                                  </Card.Body>
                                                </Collapse>
                                              </Card>
                                            );
                                          })}
                                        </div>
                                      )}
                                    </Card.Body>
                                  </Collapse>
                                </Card>
                              );
                            })}
                          </div>
                        )}
                      </Card.Body>
                    </Collapse>
                  </Card>
                );
              })}
            </div>
          )}
        </Container>
      </div>
    </div>
  );
};

export default HistoryFinancialold;