import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Button,
  Card,
  Col,
  Container,
  Form,
  InputGroup,
  Modal,
  Row,
  Spinner,
  Table,
} from "react-bootstrap";
import {
  FaCalendarAlt,
  FaClipboardCheck,
  FaExclamationTriangle,
  FaEye,
  FaMapMarkedAlt,
  FaRedoAlt,
  FaSearch,
  FaUserTie,
  FaUsers,
  FaWater,
} from "react-icons/fa";
import ADLeftNav from "../ADLeftNav";
import AdHeader from "../AdHeader";
import { useAuth } from "../../../../context/AuthContext";
import { apiUrl } from "../../../../api";
import "./InspectionDetails.css";

const INSPECTION_API = apiUrl("district-inspector-inspection/");

const PARAMETERS = [
  { key: "temperature", label: "Temperature" },
  { key: "phwater", label: "pH" },
  { key: "diss_oxygen", label: "Dissolved Oxygen" },
  { key: "diss_co2", label: "Dissolved CO2" },
  { key: "ammonia", label: "Ammonia" },
  { key: "nitrate", label: "Nitrate" },
  { key: "diss_solids", label: "Dissolved Solids" },
];

const getErrorMessage = (data, fallback) => {
  const message = data?.message || data?.detail || data?.error;
  if (typeof message === "string") return message;
  return message ? JSON.stringify(message) : fallback;
};

const getDistrictName = (value) => {
  if (typeof value === "string") return value.trim();
  if (value && typeof value === "object") {
    return String(value.district || value.name || "").trim();
  }
  return "";
};

const extractInspections = (payload) => {
  if (Array.isArray(payload)) return payload;
  const candidates = [
    payload?.data?.data,
    payload?.data?.results,
    payload?.data,
    payload?.results,
    payload?.inspections,
    payload?.data?.inspections,
  ];
  for (const candidate of candidates) {
    if (Array.isArray(candidate)) return candidate;
  }
  if (payload?.data && typeof payload.data === "object") return [payload.data];
  if (payload && typeof payload === "object" && payload.id !== undefined) {
    return [payload];
  }
  return [];
};

const formatDate = (value) => {
  if (!value) return "—";
  const text = String(value).trim();
  const datePart = text.slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(datePart)) {
    const [year, month, day] = datePart.split("-").map(Number);
    return new Date(year, month - 1, day).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }
  const date = new Date(text);
  return Number.isNaN(date.getTime())
    ? text
    : date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
};

const formatDateTime = (value) => {
  if (!value) return "—";
  const text = String(value).trim();
  if (!/T\s?\d{2}:\d{2}/.test(text) && !/\s\d{2}:\d{2}/.test(text)) {
    return formatDate(text);
  }
  const date = new Date(text);
  return Number.isNaN(date.getTime())
    ? text
    : date.toLocaleString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
};

const formatValue = (value) => {
  if (value === null || value === undefined || String(value).trim() === "") {
    return "—";
  }
  const text = String(value).trim();
  if (!/^[+-]?\d+(\.\d+)?$/.test(text)) return text;
  const number = Number(text);
  return Number.isFinite(number)
    ? number.toLocaleString("en-IN", { maximumFractionDigits: 2 })
    : text;
};

const sunlightTone = (value) => {
  const text = String(value || "").toLowerCase();
  if (text.includes("avail")) return "idet-sun-available";
  if (text.includes("normal")) return "idet-sun-normal";
  return "idet-sun-default";
};

const getTimestamp = (value) => {
  if (!value) return 0;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 0 : date.getTime();
};

const InspectionDetails = () => {
  const { user, authenticatedFetch, loading: authLoading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const [inspections, setInspections] = useState([]);
  const [district, setDistrict] = useState("");
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const userDistrict = getDistrictName(
    user?.district || user?.district_name || user?.username
  );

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

  const toggleSidebar = () => setSidebarOpen((value) => !value);

  const fetchInspections = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError("");

      try {
        if (typeof authenticatedFetch !== "function") {
          throw new Error("Authentication is still initializing. Please try again.");
        }

        const response = await authenticatedFetch(INSPECTION_API, {
          method: "GET",
          credentials: "include",
          cache: "no-store",
          headers: { Accept: "application/json" },
        });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(
            getErrorMessage(payload, `Request failed (${response.status}).`)
          );
        }
        if (payload?.status === false) {
          throw new Error(
            getErrorMessage(payload, "The server could not load inspections.")
          );
        }

        const records = extractInspections(payload);
        setInspections(records);
        setDistrict(payload?.district || userDistrict || "");
        const apiTotal = Number(payload?.total);
        setTotal(
          Number.isFinite(apiTotal) && apiTotal > 0 ? apiTotal : records.length
        );
      } catch (err) {
        setError(err.message || "Unable to load inspections.");
      } finally {
        if (isRefresh) setRefreshing(false);
        else setLoading(false);
      }
    },
    [authenticatedFetch, userDistrict]
  );

  useEffect(() => {
    if (authLoading) return;
    (async () => {
      await fetchInspections(false);
    })();
  }, [authLoading, user?.id, fetchInspections]);

  const filteredInspections = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return inspections;
    return inspections.filter((item) =>
      [
        item.id,
        item.far_id,
        item.farmer_name,
        item.inspector_name,
        item.ins_date,
      ].some((value) => String(value ?? "").toLowerCase().includes(term))
    );
  }, [inspections, search]);

  const farmerCount = useMemo(
    () =>
      new Set(
        inspections
          .map((item) => item.far_id || item.farmer_name)
          .filter(Boolean)
      ).size,
    [inspections]
  );

  const inspectorCount = useMemo(
    () =>
      new Set(
        inspections
          .map((item) => item.inspector_name)
          .filter(Boolean)
      ).size,
    [inspections]
  );

  const latest = useMemo(() => {
    return inspections.reduce((best, item) => {
      const current = getTimestamp(item.ins_date || item.created_at);
      const bestValue = best ? getTimestamp(best.ins_date || best.created_at) : 0;
      return current > bestValue ? item : best;
    }, null);
  }, [inspections]);

  const totalInspections = total || inspections.length;
  const hasSearch = search.trim().length > 0;

  return (
    <div className="dashboard-container idet-dashboard">
      <ADLeftNav
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        isMobile={isMobile}
        isTablet={isTablet}
      />
      <div className="main-content-dash">
        <AdHeader toggleSidebar={toggleSidebar} />
        <Container fluid className="dashboard-box idet-page">
          {error && (
            <Alert variant="danger" className="idet-alert">
              <FaExclamationTriangle className="idet-alert-icon" />
              <span>{error}</span>
              <Button
                size="sm"
                variant="outline-danger"
                className="idet-retry-btn"
                onClick={() => fetchInspections(true)}
                disabled={refreshing}
              >
                Retry
              </Button>
            </Alert>
          )}

          <section className="idet-hero">
            <div>
              <span className="idet-eyebrow">
                FARMER INSPECTIONS • {district || "District"}
              </span>
              <h1>Inspection Details</h1>
              <p>Water quality observations and inspector records for your district.</p>
            </div>
            <div className="idet-hero-actions">
              <span className="idet-district-badge">
                <FaMapMarkedAlt />
                {district || "District"}
              </span>
              <Button
                variant="light"
                onClick={() => fetchInspections(true)}
                disabled={loading || refreshing}
              >
                {refreshing ? (
                  <Spinner size="sm" animation="border" />
                ) : (
                  <FaRedoAlt />
                )}
                Refresh
              </Button>
            </div>
          </section>

          <Row className="g-3 idet-stats-row">
            <Col xs={6} xl={3}>
              <Card className="idet-stat-card">
                <Card.Body>
                  <span className="idet-stat-icon idet-stat-icon-primary">
                    <FaClipboardCheck />
                  </span>
                  <div className="idet-stat-content">
                    <span className="idet-stat-label">Total Inspections</span>
                    <strong>{totalInspections}</strong>
                    <small>All district records</small>
                  </div>
                </Card.Body>
              </Card>
            </Col>
            <Col xs={6} xl={3}>
              <Card className="idet-stat-card">
                <Card.Body>
                  <span className="idet-stat-icon idet-stat-icon-success">
                    <FaUsers />
                  </span>
                  <div className="idet-stat-content">
                    <span className="idet-stat-label">Farmers</span>
                    <strong>{farmerCount}</strong>
                    <small>Distinct farmers</small>
                  </div>
                </Card.Body>
              </Card>
            </Col>
            <Col xs={6} xl={3}>
              <Card className="idet-stat-card">
                <Card.Body>
                  <span className="idet-stat-icon idet-stat-icon-warning">
                    <FaUserTie />
                  </span>
                  <div className="idet-stat-content">
                    <span className="idet-stat-label">Inspectors</span>
                    <strong>{inspectorCount}</strong>
                    <small>Staff recorded</small>
                  </div>
                </Card.Body>
              </Card>
            </Col>
            <Col xs={6} xl={3}>
              <Card className="idet-stat-card">
                <Card.Body>
                  <span className="idet-stat-icon idet-stat-icon-info">
                    <FaCalendarAlt />
                  </span>
                  <div className="idet-stat-content">
                    <span className="idet-stat-label">Latest Inspection</span>
                    <strong>{latest ? formatDate(latest.ins_date) : "—"}</strong>
                    <small>Most recent record</small>
                  </div>
                </Card.Body>
              </Card>
            </Col>
          </Row>

          <Card className="idet-toolbar-card">
            <Card.Body className="idet-toolbar">
              <InputGroup className="idet-search">
                <InputGroup.Text>
                  <FaSearch aria-hidden="true" />
                </InputGroup.Text>
                <Form.Control
                  type="search"
                  placeholder="Search by farmer, ID, inspector or date..."
                  aria-label="Search inspections by farmer, ID, inspector or date"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </InputGroup>
              <span className="idet-result-count">
                {filteredInspections.length} of {inspections.length} records
              </span>
            </Card.Body>
          </Card>

          <Card className="idet-table-card">
            <Card.Header className="idet-table-heading">
              <div>
                <span className="idet-table-kicker">INSPECTION REGISTER</span>
                <h2>Farmer Inspection Records</h2>
              </div>
              <div className="idet-table-status">
                {refreshing ? (
                  <>
                    <Spinner size="sm" animation="border" /> Refreshing
                  </>
                ) : (
                  <span>
                    {filteredInspections.length} record
                    {filteredInspections.length === 1 ? "" : "s"}
                  </span>
                )}
              </div>
            </Card.Header>

            <div className="idet-table-scroll">
              {loading && inspections.length === 0 ? (
                <div className="idet-state">
                  <Spinner animation="border" size="lg" />
                  <p>Loading inspections...</p>
                </div>
              ) : filteredInspections.length === 0 ? (
                <div className="idet-state">
                  <FaClipboardCheck />
                  <h5>
                    {hasSearch ? "No matching inspections" : "No inspections found"}
                  </h5>
                  <p>
                    {hasSearch
                      ? "Try adjusting the search terms."
                      : "No inspection records are available for this district yet."}
                  </p>
                </div>
              ) : (
                <Table className="idet-table mb-0">
                  <thead>
                    <tr>
                      <th rowSpan={2}>S.No.</th>
                      <th rowSpan={2}>Farmer ID</th>
                      <th rowSpan={2}>Farmer</th>
                      <th rowSpan={2}>Inspection Date</th>
                      <th rowSpan={2}>Inspector</th>
                      <th colSpan={7} className="idet-parameter-group">
                        Water Quality Parameters
                      </th>
                      <th rowSpan={2}>Sunlight</th>
                      <th rowSpan={2}>Action</th>
                    </tr>
                    <tr>
                      <th>Temperature</th>
                      <th>pH</th>
                      <th>Dissolved O₂</th>
                      <th>Dissolved CO₂</th>
                      <th>Ammonia</th>
                      <th>Nitrate</th>
                      <th>Dissolved Solids</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredInspections.map((item, index) => (
                      <tr key={item.id ?? index}>
                        <td className="idet-sno">{index + 1}</td>
                        <td className="idet-mono">{item.far_id || "—"}</td>
                        <td>
                          <span className="idet-strong">
                            {item.farmer_name || "—"}
                          </span>
                        </td>
                        <td className="idet-date">{formatDate(item.ins_date)}</td>
                        <td>{item.inspector_name || "—"}</td>
                        <td className="idet-num">{formatValue(item.temperature)}</td>
                        <td className="idet-num">{formatValue(item.phwater)}</td>
                        <td className="idet-num">{formatValue(item.diss_oxygen)}</td>
                        <td className="idet-num">{formatValue(item.diss_co2)}</td>
                        <td className="idet-num">{formatValue(item.ammonia)}</td>
                        <td className="idet-num">{formatValue(item.nitrate)}</td>
                        <td className="idet-num">{formatValue(item.diss_solids)}</td>
                        <td>
                          <span
                            className={`idet-sun ${sunlightTone(item.sunlight)}`}
                          >
                            {item.sunlight || "—"}
                          </span>
                        </td>
                        <td className="idet-action-cell">
                          <Button
                            size="sm"
                            variant="outline-primary"
                            className="idet-view-btn"
                            onClick={() => setSelected(item)}
                          >
                            <FaEye /> View
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </div>

            {filteredInspections.length > 0 && (
              <Card.Footer className="idet-table-footer">
                <span>
                  <FaWater /> Water quality values are shown exactly as recorded
                  by the inspector.
                </span>
                <span>
                  Click <strong>View</strong> for full record details.
                </span>
              </Card.Footer>
            )}
          </Card>
        </Container>
      </div>

      <Modal
        show={Boolean(selected)}
        onHide={() => setSelected(null)}
        centered
        className="idet-modal"
      >
        <Modal.Header closeButton>
          <Modal.Title>
            <FaClipboardCheck /> Inspection Details
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {selected && (
            <>
              <div className="idet-modal-hero">
                <div>
                  <span>Farmer</span>
                  <strong>{selected.farmer_name || "—"}</strong>
                </div>
                <div>
                  <span>Farmer ID</span>
                  <strong>{selected.far_id || "—"}</strong>
                </div>
                <div>
                  <span>Inspection Date</span>
                  <strong>{formatDate(selected.ins_date)}</strong>
                </div>
                <div>
                  <span>Inspector</span>
                  <strong>{selected.inspector_name || "—"}</strong>
                </div>
              </div>

              <h6 className="idet-section-title">Water Quality Parameters</h6>
              <div className="idet-param-grid">
                {PARAMETERS.map((param) => (
                  <div className="idet-param-box" key={param.key}>
                    <span>{param.label}</span>
                    <strong>{formatValue(selected[param.key])}</strong>
                  </div>
                ))}
                <div className="idet-param-box">
                  <span>Sunlight</span>
                  <span
                    className={`idet-sun ${sunlightTone(selected.sunlight)}`}
                  >
                    {selected.sunlight || "—"}
                  </span>
                </div>
              </div>

              <h6 className="idet-section-title">Record Information</h6>
              <div className="idet-meta-grid">
                <div>
                  <span>Inspection ID</span>
                  <strong>{selected.id ?? "—"}</strong>
                </div>
                <div>
                  <span>District</span>
                  <strong>{district || "—"}</strong>
                </div>
                <div>
                  <span>Created By</span>
                  <strong>{selected.created_by || "—"}</strong>
                </div>
                <div>
                  <span>Updated By</span>
                  <strong>{selected.updated_by || "—"}</strong>
                </div>
                <div>
                  <span>Created At</span>
                  <strong>{formatDateTime(selected.created_at)}</strong>
                </div>
                <div>
                  <span>Updated At</span>
                  <strong>{formatDateTime(selected.updated_at)}</strong>
                </div>
              </div>
            </>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="outline-secondary" onClick={() => setSelected(null)}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default InspectionDetails;