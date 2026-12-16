import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Badge, Button, Card, Col, Container, Form, Row, Spinner, Table } from "react-bootstrap";
import { FaChartBar, FaCheckCircle, FaClipboardList, FaFish, FaRedoAlt, FaSearch, FaTimesCircle } from "react-icons/fa";
import ADLeftNav from "../ADLeftNav";
import AdHeader from "../AdHeader";
import { useAuth } from "../../../../context/AuthContext";
import { apiUrl } from "../../../../api";
import "./ADSeedRequest.css";

const DATA_API = apiUrl("district/seed-requests/");

const unwrapRows = payload => {
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.results)) return payload.results;
  if (Array.isArray(payload)) return payload;
  return [];
};

const getMessage = (data, fallback) =>
  typeof data === "string" ? data : data?.detail || data?.message || data?.error || fallback;

const formatDate = value => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString("en-IN", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit"
  });
};

const ADSeedRequest = () => {
  const { user, authenticatedFetch, loading: authLoading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ inspector_id: "", district: "", allotted_blocks: [], count: 0 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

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

  const fetchRows = useCallback(async (isRefresh = false) => {
    isRefresh ? setRefreshing(true) : setLoading(true);
    setError("");
    try {
      if (typeof authenticatedFetch !== "function") throw new Error("Authentication is not ready. Please sign in again.");
      const separator = DATA_API.includes("?") ? "&" : "?";
      const response = await authenticatedFetch(`${DATA_API}${separator}_=${Date.now()}`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
        headers: { Accept: "application/json", "Cache-Control": "no-cache" }
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || payload?.status === false || payload?.success === false) {
        throw new Error(getMessage(payload, `Unable to fetch records (${response.status}).`));
      }
      const data = unwrapRows(payload);
      setRows(data);
      setMeta({
        inspector_id: payload?.inspector_id || "",
        district: payload?.district || "",
        allotted_blocks: Array.isArray(payload?.allotted_blocks) ? payload.allotted_blocks : [],
        count: payload?.count ?? data.length
      });
    } catch (err) {
      setRows([]);
      setError(err.message || "Unable to fetch records.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [authenticatedFetch]);

  useEffect(() => {
    if (!authLoading) fetchRows();
  }, [authLoading, user?.id, fetchRows]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter(item => {
      const values = [item.far_id, item.fish_name, item.fish_size, item.created_by, item.status, item.remark];
      const matchesSearch = !q || values.some(value => String(value ?? "").toLowerCase().includes(q));
      const status = String(item.status || "pending").toLowerCase();
      const matchesStatus = statusFilter === "all" || status === statusFilter ||
        (statusFilter === "not_approved" && ["rejected", "not_approved", "not approved"].includes(status));
      return matchesSearch && matchesStatus;
    });
  }, [rows, search, statusFilter]);

  const counts = useMemo(() => ({
    total: rows.length,
    pending: rows.filter(x => String(x.status || "pending").toLowerCase() === "pending").length,
    approved: rows.filter(x => String(x.status || "").toLowerCase() === "approved").length,
    rejected: rows.filter(x => ["rejected", "not_approved", "not approved"].includes(String(x.status || "").toLowerCase())).length
  }), [rows]);

  const statusBadge = status => {
    const value = String(status || "pending").toLowerCase();
    const rejected = ["rejected", "not_approved", "not approved"].includes(value);
    const label = rejected ? "Not Approved" : value.replaceAll("_", " ");
    const variant = value === "approved" ? "success" : rejected ? "danger" : value === "pending" ? "warning" : "secondary";
    return <Badge bg={variant} className={`ad-request-status ${value}`}>{label}</Badge>;
  };

  const toggleSidebar = () => setSidebarOpen(value => !value);

  return (
    <div className="dashboard-container ad-request-dashboard">
      <ADLeftNav sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} isMobile={isMobile} isTablet={isTablet} />
      <div className="main-content-dash">
        <AdHeader toggleSidebar={toggleSidebar} />
        <Container fluid className="dashboard-box mt-3 ad-request-page">
          <div className="ad-request-hero">
            <div className="ad-request-hero-mark"><FaChartBar /></div>
            <div className="ad-request-hero-copy">
              <span>ADMINISTRATION / REQUEST MONITORING</span>
              <h1>FISH SEED REQUEST MONITORING</h1>
              <p>District-wide request overview, status monitoring and farmer details.</p>
            </div>
            <div className="ad-request-total"><small>Records fetched</small><strong>{meta.count}</strong></div>
            <Button className="ad-request-refresh" onClick={() => fetchRows(true)} disabled={refreshing || loading}>
              {refreshing ? <Spinner size="sm" animation="border" /> : <FaRedoAlt />} Refresh
            </Button>
          </div>

          {error && <Alert variant="danger" dismissible className="ad-request-alert" onClose={() => setError("")}>{error}</Alert>}

          <Row className="g-3 ad-request-summary">
            <Col sm={6} xl={3}><Card className="ad-summary-card"><Card.Body><div><span>Total Requests</span><strong>{counts.total}</strong><small>All fetched records</small></div><i className="total"><FaClipboardList /></i></Card.Body></Card></Col>
            <Col sm={6} xl={3}><Card className="ad-summary-card"><Card.Body><div><span>Pending Review</span><strong>{counts.pending}</strong><small>Awaiting action</small></div><i className="pending"><FaChartBar /></i></Card.Body></Card></Col>
            <Col sm={6} xl={3}><Card className="ad-summary-card"><Card.Body><div><span>Approved</span><strong>{counts.approved}</strong><small>Approved requests</small></div><i className="approved"><FaCheckCircle /></i></Card.Body></Card></Col>
            <Col sm={6} xl={3}><Card className="ad-summary-card"><Card.Body><div><span>Not Approved</span><strong>{counts.rejected}</strong><small>Rejected requests</small></div><i className="rejected"><FaTimesCircle /></i></Card.Body></Card></Col>
          </Row>

          <Card className="ad-request-data-card">
            <Card.Header className="ad-request-toolbar">
              <div className="ad-request-table-title"><span>DATA REGISTER</span><h2>Farmer Seed Requests</h2><small>Showing {filteredRows.length} of {rows.length} records</small></div>
              <div className="ad-request-filters">
                <div className="ad-request-search"><FaSearch /><Form.Control type="search" placeholder="Search farmer, fish, status..." value={search} onChange={e => setSearch(e.target.value)} /></div>
                <Form.Select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} aria-label="Filter by status">
                  <option value="all">All Status</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="not_approved">Not Approved</option>
                </Form.Select>
              </div>
            </Card.Header>
            <div className="ad-request-table-wrap">
              <Table className="ad-request-table mb-0">
                <thead><tr><th>S.No.</th><th>Farmer ID</th><th>Fish Name</th><th>Fish Size</th><th>Seed Quantity</th><th>Status</th><th>Requested By</th><th>Request Date</th><th>Last Updated</th></tr></thead>
                <tbody>
                  {loading || authLoading ? <tr><td colSpan={9} className="ad-request-state"><Spinner size="sm" animation="border" /> Loading records...</td></tr> :
                    filteredRows.length === 0 ? <tr><td colSpan={9} className="ad-request-state">No records found for the selected filters.</td></tr> :
                    filteredRows.map((item, index) => <tr key={item.id}>
                      <td>{index + 1}</td>
                      <td><strong className="ad-row-id">{item.far_id || "—"}</strong></td>
                      <td><span className="ad-secondary-value"><FaFish /> {item.fish_name || "—"}</span></td>
                      <td><span className="ad-size-pill">{item.fish_size || "—"}</span></td>
                      <td><strong className="ad-number-value">{Number(item.seed_quan || 0).toLocaleString("en-IN")}</strong><small className="ad-number-unit">Nos.</small></td>
                      <td>{statusBadge(item.status)}</td>
                      <td>{item.created_by || "—"}</td>
                      <td>{formatDate(item.created_at)}</td>
                      <td>{formatDate(item.updated_at)}</td>
                    </tr>)}
                </tbody>
              </Table>
            </div>
            <Card.Footer className="ad-request-footer"><FaClipboardList /> Administrative view of requests returned by the configured API.</Card.Footer>
          </Card>
        </Container>
      </div>
    </div>
  );
};

export default ADSeedRequest;
