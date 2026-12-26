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
  FaMapMarkerAlt,
  FaRedoAlt,
  FaSearch,
} from "react-icons/fa";
import InspectorLeftNav from "./InspectorLeftNav";
import InspectorHeader from "./InspectorHeader";
import { apiUrl } from "../../../api";
import { useAuth } from "../../../context/AuthContext";
import "./InspectorPhysicalAchievementLog.css";

const BLOCK_ALLOTMENT_API = apiUrl("inspector/block-allotment/");

const formatNumber = (value) => {
  if (value === null || value === undefined || value === "") return "—";
  const number = Number(value);
  if (!Number.isFinite(number)) return value;
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(number);
};

const getAchievement = (record) => {
  const list = Array.isArray(record.achievement_list)
    ? record.achievement_list
    : [];
  return {
    value: list[0] ?? "",
    date: list[1] ?? "",
    remark: list[2] ?? "",
  };
};

const InspectorPhysicalAchievementLog = () => {
  const { authenticatedFetch, loading: authLoading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const [records, setRecords] = useState([]);
  const [district, setDistrict] = useState("");
  const [inspectorId, setInspectorId] = useState("");
  const [componentSelection, setComponentSelection] = useState("");
  const [appliedComponent, setAppliedComponent] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const resize = () => {
      const width = window.innerWidth;
      setIsMobile(width < 768);
      setIsTablet(width >= 768 && width < 1024);
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  const fetchRecords = useCallback(
    async (refresh = false) => {
      if (refresh) setRefreshing(true);
      else setLoading(true);
      setError("");
      try {
        if (typeof authenticatedFetch !== "function") {
          throw new Error("Authentication is not ready. Please sign in again.");
        }
        const response = await authenticatedFetch(BLOCK_ALLOTMENT_API, {
          method: "GET",
          credentials: "include",
          cache: "no-store",
          headers: { Accept: "application/json" },
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || result?.status !== true) {
          throw new Error(
            result?.message || `Unable to load allotment records (${response.status}).`,
          );
        }
        setRecords(Array.isArray(result.data) ? result.data : []);
        setDistrict(result?.data?.[0]?.district || result?.district || "");
        setInspectorId(result?.inspector_id || "");
      } catch (err) {
        setError(err.message || "Unable to load physical target logs.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [authenticatedFetch],
  );

  useEffect(() => {
    if (!authLoading) fetchRecords();
  }, [authLoading, fetchRecords]);

  const components = useMemo(
    () =>
      [...new Set(records.map((record) => record.component_name).filter(Boolean))].sort(
        (a, b) => a.localeCompare(b),
      ),
    [records],
  );

  const visibleRecords = useMemo(() => {
    const query = search.trim().toLowerCase();
    return records.filter((record) => {
      const matchesComponent =
        !appliedComponent || record.component_name === appliedComponent;
      const values = getAchievement(record);
      const matchesSearch =
        !query ||
        [
          record.block,
          record.district,
          record.financial_year,
          record.month,
          record.scheme_name,
          record.scheme_type,
          record.component_name,
          record.status,
          values.value,
          values.date,
          values.remark,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(query);
      return matchesComponent && matchesSearch;
    });
  }, [records, appliedComponent, search]);

  const blockCount = new Set(visibleRecords.map((record) => record.block).filter(Boolean)).size;
  const loggedCount = visibleRecords.filter((record) => {
    const achievement = getAchievement(record);
    return achievement.value !== "";
  }).length;

  const applyFilter = (event) => {
    event.preventDefault();
    if (!componentSelection) {
      setError("Choose a component to filter the physical target log.");
      return;
    }
    setAppliedComponent(componentSelection);
    setError("");
  };

  const clearFilter = () => {
    setComponentSelection("");
    setAppliedComponent("");
    setSearch("");
    setError("");
  };

  const toggleSidebar = () => setSidebarOpen((current) => !current);

  return (
    <div className="dashboard-container inspector-physical-log-page">
      <InspectorLeftNav
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        isMobile={isMobile}
        isTablet={isTablet}
      />
      <div className="main-content-dash inspector-physical-log-main">
        <InspectorHeader toggleSidebar={toggleSidebar} />
        <Container fluid className="dashboard-box inspector-physical-log-content">
          <div className="inspector-physical-log-heading">
            <div>
              <span className="inspector-physical-log-eyebrow">INSPECTOR PANEL · REPORTS</span>
              <h1><FaBullseye /> Physical Target Log</h1>
              <p>
                Review allotted physical targets and recorded achievements.
                {district ? ` ${district} District` : ""}
                {inspectorId ? ` · ${inspectorId}` : ""}
              </p>
            </div>
            <Button
              className="inspector-physical-log-refresh"
              variant="outline-primary"
              onClick={() => fetchRecords(true)}
              disabled={loading || refreshing}
            >
              {refreshing ? <Spinner size="sm" animation="border" /> : <FaRedoAlt />}
              <span>Refresh</span>
            </Button>
          </div>

          {error && (
            <Alert
              variant="danger"
              dismissible
              className="inspector-physical-log-alert"
              onClose={() => setError("")}
            >
              {error}
            </Alert>
          )}

          <Card className="inspector-physical-log-filter">
            <Card.Body>
              <Form onSubmit={applyFilter}>
                <Row className="g-3 align-items-end">
                  <Col lg={8} md={7}>
                    <Form.Group>
                      <Form.Label>Component</Form.Label>
                      <Form.Select
                        value={componentSelection}
                        onChange={(event) => setComponentSelection(event.target.value)}
                        disabled={loading || components.length === 0}
                        aria-label="Choose a component to filter physical target logs"
                      >
                        <option value="">Choose Component</option>
                        {components.map((component) => (
                          <option key={component} value={component}>{component}</option>
                        ))}
                      </Form.Select>
                    </Form.Group>
                  </Col>
                  <Col lg={2} md={3}>
                    <Button type="submit" className="inspector-physical-log-filter-btn">
                      <FaSearch /><span>Filter Report</span>
                    </Button>
                  </Col>
                  <Col lg={2} md={2}>
                    <Button
                      type="button"
                      variant="outline-secondary"
                      className="inspector-physical-log-clear-btn"
                      onClick={clearFilter}
                      disabled={!appliedComponent && !componentSelection && !search}
                    >
                      Clear
                    </Button>
                  </Col>
                </Row>
              </Form>
            </Card.Body>
          </Card>

          <Row className="g-3 inspector-physical-log-summary">
            <Col xs={4}>
              <Card className="inspector-physical-log-stat">
                <Card.Body><small>Matching Records</small><strong>{visibleRecords.length}</strong></Card.Body>
              </Card>
            </Col>
            <Col xs={4}>
              <Card className="inspector-physical-log-stat">
                <Card.Body><small>Blocks Covered</small><strong>{blockCount}</strong></Card.Body>
              </Card>
            </Col>
            <Col xs={4}>
              <Card className="inspector-physical-log-stat">
                <Card.Body><small>Records With Achievement</small><strong>{loggedCount}</strong></Card.Body>
              </Card>
            </Col>
          </Row>

          <Card className="inspector-physical-log-register">
            <Card.Header className="inspector-physical-log-toolbar">
              <div>
                <span className="inspector-physical-log-eyebrow">TARGET REGISTER</span>
                <h2>
                  {appliedComponent || "All Components"}
                  <Badge bg="light" text="dark">{visibleRecords.length}</Badge>
                </h2>
              </div>
              <Form.Control
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search block, scheme, date..."
                aria-label="Search physical target logs"
              />
            </Card.Header>
            <div className="inspector-physical-log-table-wrap">
              <Table className="inspector-physical-log-table mb-0">
                <thead>
                  <tr>
                    <th>Block &amp; Period</th>
                    <th>Component / Scheme</th>
                    <th>Physical Target</th>
                    <th>Achievement</th>
                    <th><FaCalendarAlt /> Date</th>
                    <th>Remark</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {loading || authLoading ? (
                    <tr><td colSpan={7} className="inspector-physical-log-state"><Spinner size="sm" animation="border" /> Loading physical target logs...</td></tr>
                  ) : visibleRecords.length === 0 ? (
                    <tr><td colSpan={7} className="inspector-physical-log-state">No physical target records found for this filter.</td></tr>
                  ) : visibleRecords.map((record) => {
                    const achievement = getAchievement(record);
                    const status = String(record.status || "unknown").toLowerCase();
                    return (
                      <tr key={record.id}>
                        <td>
                          <strong>{record.block || "—"}</strong>
                          <small>{record.district || district || "—"} · {record.month || "—"} {record.financial_year || ""}</small>
                        </td>
                        <td>
                          <strong className="inspector-physical-log-component">{record.component_name || "—"}</strong>
                          <small>{record.scheme_name || "—"}</small>
                        </td>
                        <td>
                          <strong>{formatNumber(record.allot_physical_target)}</strong>
                          <small>{record.component_unit || "Unit not specified"}</small>
                        </td>
                        <td className="inspector-physical-log-achieved">{achievement.value !== "" ? formatNumber(achievement.value) : "—"}</td>
                        <td>{achievement.date || "—"}</td>
                        <td className="inspector-physical-log-remark">{achievement.remark || "—"}</td>
                        <td><Badge className={`inspector-physical-log-status status-${status}`}>{record.status || "Unknown"}</Badge></td>
                      </tr>
                    );
                  })}
                </tbody>
              </Table>
            </div>
          </Card>
          <div className="inspector-physical-log-footnote">
            <FaMapMarkerAlt /> Values and achievement notes are shown as returned by the inspector block-allotment service.
          </div>
        </Container>
      </div>
    </div>
  );
};

export default InspectorPhysicalAchievementLog;
