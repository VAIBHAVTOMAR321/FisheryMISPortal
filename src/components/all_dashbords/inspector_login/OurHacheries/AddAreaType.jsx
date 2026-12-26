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
  FaBuilding,
  FaCheckCircle,
  FaFilter,
  FaMapMarkerAlt,
  FaRedoAlt,
  FaWater,
} from "react-icons/fa";
import InspectorLeftNav from "../InspectorLeftNav";
import InspectorHeader from "../InspectorHeader";
import { apiUrl } from "../../../../api";
import { useAuth } from "../../../../context/AuthContext";
import "./AddAreaType.css";

const HATCHERIES_API = apiUrl("inspector/hatcheries/");

const unwrapHatcheries = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.results)) return payload.results;
  return [];
};

const isHatcheryActive = (value) =>
  value === true || value === 1 || String(value).toLowerCase() === "true";

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const AddAreaType = () => {
  const { authenticatedFetch, loading: authLoading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const [hatcheries, setHatcheries] = useState([]);
  const [allottedBlocks, setAllottedBlocks] = useState([]);
  const [district, setDistrict] = useState("");
  const [inspectorId, setInspectorId] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [blockFilter, setBlockFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [approvalFilter, setApprovalFilter] = useState("all");
  const [activityFilter, setActivityFilter] = useState("all");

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

  const fetchHatcheries = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError("");
      try {
        if (typeof authenticatedFetch !== "function") {
          throw new Error("Authentication is not ready. Please sign in again.");
        }
        const response = await authenticatedFetch(
          `${HATCHERIES_API}?_=${Date.now()}`,
          {
            method: "GET",
            credentials: "include",
            cache: "no-store",
            headers: {
              Accept: "application/json",
              "Cache-Control": "no-cache",
            },
          },
        );
        const result = await response.json().catch(() => ({}));
        if (
          !response.ok ||
          result?.status === false ||
          result?.success === false
        ) {
          throw new Error(
            result?.message || `Unable to load hatcheries (${response.status}).`,
          );
        }
        setHatcheries(unwrapHatcheries(result));
        setDistrict(result?.district || "");
        setInspectorId(result?.inspector_id || "");
        setAllottedBlocks(
          Array.isArray(result?.allotted_blocks) ? result.allotted_blocks : [],
        );
      } catch (err) {
        setError(err.message || "Unable to fetch hatchery details.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [authenticatedFetch],
  );

  useEffect(() => {
    if (!authLoading) fetchHatcheries();
  }, [authLoading, fetchHatcheries]);

  const blocks = useMemo(
    () =>
      [...new Set([
        ...allottedBlocks,
        ...hatcheries.map((hatchery) => hatchery.block).filter(Boolean),
      ])].sort((a, b) => a.localeCompare(b)),
    [allottedBlocks, hatcheries],
  );
  const hatcheryTypes = useMemo(
    () =>
      [...new Set(hatcheries.map((hatchery) => hatchery.hatchery_type).filter(Boolean))]
        .sort((a, b) => a.localeCompare(b)),
    [hatcheries],
  );
  const approvalStatuses = useMemo(
    () =>
      [...new Set(hatcheries.map((hatchery) => hatchery.status).filter(Boolean))]
        .sort((a, b) => a.localeCompare(b)),
    [hatcheries],
  );

  const filteredHatcheries = useMemo(() => {
    const query = search.trim().toLowerCase();
    return hatcheries.filter((hatchery) => {
      const active = isHatcheryActive(hatchery.hatc_is_active);
      const matchesBlock = blockFilter === "all" || hatchery.block === blockFilter;
      const matchesType =
        typeFilter === "all" || hatchery.hatchery_type === typeFilter;
      const matchesApproval =
        approvalFilter === "all" ||
        String(hatchery.status || "").toLowerCase() === approvalFilter;
      const matchesActivity =
        activityFilter === "all" ||
        (activityFilter === "active" && active) ||
        (activityFilter === "inactive" && !active);
      const matchesSearch =
        !query ||
        [
          hatchery.hatchery_name,
          hatchery.district,
          hatchery.block,
          hatchery.hatchery_type,
          hatchery.status,
          hatchery.created_by,
          hatchery.updated_by,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(query);
      return (
        matchesBlock &&
        matchesType &&
        matchesApproval &&
        matchesActivity &&
        matchesSearch
      );
    });
  }, [
    hatcheries,
    search,
    blockFilter,
    typeFilter,
    approvalFilter,
    activityFilter,
  ]);

  const activeCount = hatcheries.filter((hatchery) =>
    isHatcheryActive(hatchery.hatc_is_active),
  ).length;
  const approvedCount = hatcheries.filter(
    (hatchery) => String(hatchery.status || "").toLowerCase() === "approved",
  ).length;
  const totalArea = hatcheries.reduce(
    (total, hatchery) => total + (Number(hatchery.area_in_hect) || 0),
    0,
  );

  const clearFilters = () => {
    setSearch("");
    setBlockFilter("all");
    setTypeFilter("all");
    setApprovalFilter("all");
    setActivityFilter("all");
  };

  const filtersApplied =
    Boolean(search) ||
    blockFilter !== "all" ||
    typeFilter !== "all" ||
    approvalFilter !== "all" ||
    activityFilter !== "all";
  const toggleSidebar = () => setSidebarOpen((current) => !current);

  return (
    <div className="dashboard-container inspector-hatchery-area-page">
      <InspectorLeftNav
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        isMobile={isMobile}
        isTablet={isTablet}
      />
      <div className="main-content-dash inspector-hatchery-area-main">
        <InspectorHeader toggleSidebar={toggleSidebar} />
        <Container fluid className="dashboard-box inspector-hatchery-area-content">
          <div className="inspector-hatchery-area-heading">
            <div>
              <span className="inspector-hatchery-area-eyebrow">INSPECTOR PORTAL</span>
              <h1><FaBuilding /> Hatchery Area &amp; Type</h1>
              <p>
                View hatchery details and filter records by block, type, and status.
                {district ? ` ${district} District` : ""}
                {inspectorId ? ` · ${inspectorId}` : ""}
              </p>
            </div>
            <Button
              variant="outline-primary"
              className="inspector-hatchery-area-refresh"
              onClick={() => fetchHatcheries(true)}
              disabled={loading || refreshing || authLoading}
            >
              {refreshing ? <Spinner size="sm" animation="border" /> : <FaRedoAlt />}
              <span>Refresh</span>
            </Button>
          </div>

          {error && (
            <Alert
              variant="danger"
              dismissible
              className="inspector-hatchery-area-alert"
              onClose={() => setError("")}
            >
              {error}
            </Alert>
          )}

          <Row className="g-3 inspector-hatchery-area-stats">
            <Col xs={6} xl={3}>
              <Card className="inspector-hatchery-area-stat">
                <Card.Body>
                  <span className="inspector-hatchery-area-stat-icon"><FaBuilding /></span>
                  <div><small>Total Hatcheries</small><strong>{hatcheries.length}</strong></div>
                </Card.Body>
              </Card>
            </Col>
            <Col xs={6} xl={3}>
              <Card className="inspector-hatchery-area-stat">
                <Card.Body>
                  <span className="inspector-hatchery-area-stat-icon approved"><FaCheckCircle /></span>
                  <div><small>Approved</small><strong>{approvedCount}</strong></div>
                </Card.Body>
              </Card>
            </Col>
            <Col xs={6} xl={3}>
              <Card className="inspector-hatchery-area-stat">
                <Card.Body>
                  <span className="inspector-hatchery-area-stat-icon active"><FaWater /></span>
                  <div><small>Active Hatcheries</small><strong>{activeCount}</strong></div>
                </Card.Body>
              </Card>
            </Col>
            <Col xs={6} xl={3}>
              <Card className="inspector-hatchery-area-stat">
                <Card.Body>
                  <span className="inspector-hatchery-area-stat-icon area"><FaMapMarkerAlt /></span>
                  <div><small>Total Area</small><strong>{totalArea.toFixed(2)} <small>ha</small></strong></div>
                </Card.Body>
              </Card>
            </Col>
          </Row>

          <Card className="inspector-hatchery-area-filter">
            <Card.Body>
              <div className="inspector-hatchery-area-filter-title">
                <FaFilter /><strong>Filter Hatcheries</strong>
                <span>{filteredHatcheries.length} of {hatcheries.length} records</span>
              </div>
              <Row className="g-2">
                <Col xl={4} lg={12}>
                  <Form.Control
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search hatchery, block, district..."
                    aria-label="Search hatcheries"
                  />
                </Col>
                <Col xl={2} md={4} sm={6}>
                  <Form.Select
                    value={blockFilter}
                    onChange={(event) => setBlockFilter(event.target.value)}
                    aria-label="Filter hatcheries by block"
                  >
                    <option value="all">All blocks</option>
                    {blocks.map((block) => <option key={block} value={block}>{block}</option>)}
                  </Form.Select>
                </Col>
                <Col xl={2} md={4} sm={6}>
                  <Form.Select
                    value={typeFilter}
                    onChange={(event) => setTypeFilter(event.target.value)}
                    aria-label="Filter hatcheries by type"
                  >
                    <option value="all">All types</option>
                    {hatcheryTypes.map((type) => <option key={type} value={type}>{type}</option>)}
                  </Form.Select>
                </Col>
                <Col xl={2} md={4} sm={6}>
                  <Form.Select
                    value={approvalFilter}
                    onChange={(event) => setApprovalFilter(event.target.value)}
                    aria-label="Filter hatcheries by approval status"
                  >
                    <option value="all">All approvals</option>
                    {approvalStatuses.map((status) => (
                      <option key={status} value={String(status).toLowerCase()}>
                        {String(status).replaceAll("_", " ")}
                      </option>
                    ))}
                  </Form.Select>
                </Col>
                <Col xl={2} md={4} sm={6} className="inspector-hatchery-area-filter-actions">
                  <Form.Select
                    value={activityFilter}
                    onChange={(event) => setActivityFilter(event.target.value)}
                    aria-label="Filter hatcheries by active status"
                  >
                    <option value="all">All activity</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </Form.Select>
                  <Button
                    variant="outline-secondary"
                    onClick={clearFilters}
                    disabled={!filtersApplied}
                  >
                    Clear
                  </Button>
                </Col>
              </Row>
            </Card.Body>
          </Card>

          <Card className="inspector-hatchery-area-register">
            <Card.Header className="inspector-hatchery-area-register-heading">
              <div>
                <span className="inspector-hatchery-area-eyebrow">HATCHERY REGISTER</span>
                <h2>Hatchery Details <Badge bg="light" text="dark">{filteredHatcheries.length}</Badge></h2>
              </div>
              <span className="inspector-hatchery-area-block-count">
                <FaMapMarkerAlt /> {allottedBlocks.length} allotted blocks
              </span>
            </Card.Header>
            <div className="inspector-hatchery-area-table-wrap">
              <Table className="inspector-hatchery-area-table mb-0">
                <thead>
                  <tr>
                    <th>Hatchery</th>
                    <th>Location</th>
                    <th>Type</th>
                    <th>Area</th>
                    <th>Activity</th>
                    <th>Approval</th>
                    <th>Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {loading || authLoading ? (
                    <tr>
                      <td colSpan={7} className="inspector-hatchery-area-state">
                        <Spinner size="sm" animation="border" /> Loading hatchery records...
                      </td>
                    </tr>
                  ) : filteredHatcheries.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="inspector-hatchery-area-state">
                        {hatcheries.length ? "No hatcheries match these filters." : "No hatchery records found."}
                      </td>
                    </tr>
                  ) : filteredHatcheries.map((hatchery) => {
                    const active = isHatcheryActive(hatchery.hatc_is_active);
                    const status = String(hatchery.status || "unknown").toLowerCase();
                    return (
                      <tr key={hatchery.id}>
                        <td>
                          <strong className="inspector-hatchery-area-name">{hatchery.hatchery_name || "Unnamed hatchery"}</strong>
                          <small>ID #{hatchery.id ?? "—"}</small>
                        </td>
                        <td>
                          <strong>{hatchery.block || "—"}</strong>
                          <small>{hatchery.district || district || "—"}</small>
                        </td>
                        <td><span className="inspector-hatchery-area-type">{hatchery.hatchery_type || "Not specified"}</span></td>
                        <td><strong>{Number.isFinite(Number(hatchery.area_in_hect)) ? Number(hatchery.area_in_hect).toFixed(2) : "—"}</strong><small>hectares</small></td>
                        <td>
                          <Badge className={`inspector-hatchery-area-activity ${active ? "is-active" : "is-inactive"}`}>
                            {active ? "Active" : "Inactive"}
                          </Badge>
                        </td>
                        <td>
                          <Badge className={`inspector-hatchery-area-status status-${status}`}>
                            {hatchery.status || "Unknown"}
                          </Badge>
                        </td>
                        <td>{formatDate(hatchery.updated_at)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </Table>
            </div>
          </Card>
          <div className="inspector-hatchery-area-footnote">
            Hatchery records are displayed from the inspector hatcheries service.
          </div>
        </Container>
      </div>
    </div>
  );
};

export default AddAreaType;
