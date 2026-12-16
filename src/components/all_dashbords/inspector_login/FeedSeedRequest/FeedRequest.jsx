import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Badge, Button, Card, Col, Container, Form, Modal, Row, Spinner, Table } from "react-bootstrap";
import { FaCheck, FaClipboardCheck, FaFish, FaInfoCircle, FaRedoAlt, FaSearch, FaTimes, FaTimesCircle } from "react-icons/fa";
import InspectorLeftNav from "../InspectorLeftNav";
import InspectorHeader from "../InspectorHeader";
import { useAuth } from "../../../../context/AuthContext";
import { apiUrl } from "../../../../api";
import "./FeedRequest.css";

const FEED_REQUEST_API = apiUrl("inspector/feed-requests/");

const getErrorMessage = (data, fallback) =>
  typeof data === "string" ? data : data?.detail || data?.message || data?.error || fallback;

const unwrapRequests = payload => {
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.results)) return payload.results;
  if (Array.isArray(payload)) return payload;
  return [];
};

const formatDate = value => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("en-IN", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit"
  });
};

const FeedRequest = () => {
  const { user, authenticatedFetch, loading: authLoading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const [requests, setRequests] = useState([]);
  const [meta, setMeta] = useState({ inspector_id: "", district: "", allotted_blocks: [], count: 0 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [decisionItem, setDecisionItem] = useState(null);
  const [decisionStatus, setDecisionStatus] = useState("");
  const [remark, setRemark] = useState("");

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

  const apiRequest = useCallback(async (url, options = {}) => {
    if (typeof authenticatedFetch !== "function") throw new Error("Authentication is not ready. Please sign in again.");
    const response = await authenticatedFetch(url, {
      ...options, credentials: "include", cache: "no-store",
      headers: {
        Accept: "application/json",
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        "Cache-Control": "no-cache", ...options.headers
      }
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data?.success === false || data?.status === false) {
      throw new Error(getErrorMessage(data, `Request failed (${response.status}).`));
    }
    return data;
  }, [authenticatedFetch]);

  const fetchRequests = useCallback(async (refresh = false) => {
    refresh ? setRefreshing(true) : setLoading(true);
    setError("");
    try {
      const separator = FEED_REQUEST_API.includes("?") ? "&" : "?";
      const payload = await apiRequest(`${FEED_REQUEST_API}${separator}_refresh=${Date.now()}`);
      const rows = unwrapRequests(payload);
      setRequests(rows);
      setMeta({
        inspector_id: payload?.inspector_id || "",
        district: payload?.district || "",
        allotted_blocks: Array.isArray(payload?.allotted_blocks) ? payload.allotted_blocks : [],
        count: payload?.count ?? rows.length
      });
    } catch (err) {
      setError(err.message || "Unable to fetch feed requests.");
      setRequests([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [apiRequest]);

  useEffect(() => {
    if (!authLoading) fetchRequests();
  }, [authLoading, user?.id, fetchRequests]);

  const openDecision = (item, status) => {
    setDecisionItem(item);
    setDecisionStatus(status);
    setRemark(status === "approved" ? "Feed request approved." : "Feed request not approved.");
  };

  const submitDecision = async event => {
    event.preventDefault();
    if (!decisionItem?.id || !decisionStatus) return;
    setUpdating(true);
    setError("");
    setSuccess("");
    try {
      await apiRequest(FEED_REQUEST_API, {
        method: "PUT",
        body: JSON.stringify({ id: decisionItem.id, status: decisionStatus, remark: remark.trim() })
      });
      setDecisionItem(null);
      setSuccess(decisionStatus === "approved" ? "Feed request approved successfully." : "Feed request marked as not approved.");
      await fetchRequests(true);
    } catch (err) {
      setError(err.message || "Unable to update feed request status.");
    } finally {
      setUpdating(false);
    }
  };

  const filteredRequests = useMemo(() => {
    const query = search.trim().toLowerCase();
    return requests.filter(item => {
      const matchesSearch = !query || [item.far_id, item.feed_name, item.fish_name, item.created_by, item.status, item.remark]
        .some(value => String(value || "").toLowerCase().includes(query));
      const matchesStatus = statusFilter === "all" || String(item.status || "pending").toLowerCase() === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [requests, search, statusFilter]);

  const counts = useMemo(() => ({
    total: requests.length,
    pending: requests.filter(x => String(x.status).toLowerCase() === "pending").length,
    approved: requests.filter(x => String(x.status).toLowerCase() === "approved").length,
    notApproved: requests.filter(x => ["rejected", "not_approved", "not approved"].includes(String(x.status).toLowerCase())).length
  }), [requests]);

  const statusBadge = status => {
    const value = String(status || "pending").toLowerCase();
    const rejected = ["rejected", "not_approved", "not approved"].includes(value);
    const label = rejected ? "Not Approved" : value.replaceAll("_", " ");
    const variant = value === "approved" ? "success" : rejected ? "danger" : value === "pending" ? "warning" : "secondary";
    return <Badge bg={variant} className={`feed-request-status ${value}`}>{label}</Badge>;
  };

  const toggleSidebar = () => setSidebarOpen(value => !value);

  return (
    <div className="dashboard-container inspector-feed-dashboard">
      <InspectorLeftNav sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} isMobile={isMobile} isTablet={isTablet} />
      <div className="main-content-dash">
        <InspectorHeader toggleSidebar={toggleSidebar} />
        <Container fluid className="dashboard-box mt-3 inspector-feed-page">
          <div className="inspector-feed-heading">
            <div className="inspector-feed-heading-icon"><FaClipboardCheck /></div>
            <div className="inspector-feed-heading-copy">
              <h1>FEED REQUESTS</h1>
              <p>मत्स्य बीज अनुरोध एवं अनुमोदन | Review and manage farmer feed requests</p>
            </div>
            <Button variant="outline-primary" size="sm" onClick={() => fetchRequests(true)} disabled={refreshing || loading}>
              {refreshing ? <Spinner size="sm" animation="border" /> : <FaRedoAlt />} Refresh
            </Button>
          </div>

          {error && <Alert variant="danger" dismissible className="feed-request-alert" onClose={() => setError("")}>{error}</Alert>}
          {success && <Alert variant="success" dismissible className="feed-request-alert" onClose={() => setSuccess("")}>{success}</Alert>}

          <Card className="inspector-feed-context-card">
            <Card.Body>
              <div className="feed-context-item"><span>Inspector ID</span><strong>{meta.inspector_id || "—"}</strong></div>
              <div className="feed-context-divider" />
              <div className="feed-context-item"><span>District</span><strong>{meta.district || "—"}</strong></div>
              <div className="feed-context-divider" />
              <div className="feed-context-item feed-blocks"><span>Allotted Blocks</span><strong>{meta.allotted_blocks.length ? meta.allotted_blocks.join(", ") : "—"}</strong></div>
            </Card.Body>
          </Card>

          <Row className="g-3 inspector-feed-stats">
            <Col sm={6} xl={3}><Card className="feed-stat-card"><Card.Body><div><span>Total Requests</span><strong>{counts.total}</strong></div><span className="feed-stat-icon total"><FaFish /></span></Card.Body></Card></Col>
            <Col sm={6} xl={3}><Card className="feed-stat-card"><Card.Body><div><span>Pending</span><strong>{counts.pending}</strong></div><span className="feed-stat-icon pending"><FaClipboardCheck /></span></Card.Body></Card></Col>
            <Col sm={6} xl={3}><Card className="feed-stat-card"><Card.Body><div><span>Approved</span><strong>{counts.approved}</strong></div><span className="feed-stat-icon approved"><FaCheck /></span></Card.Body></Card></Col>
            <Col sm={6} xl={3}><Card className="feed-stat-card"><Card.Body><div><span>Not Approved</span><strong>{counts.notApproved}</strong></div><span className="feed-stat-icon rejected"><FaTimesCircle /></span></Card.Body></Card></Col>
          </Row>

          <Card className="inspector-feed-table-card">
            <Card.Header className="inspector-feed-toolbar">
              <div><span className="inspector-feed-eyebrow">REQUEST REGISTER</span><h2>Farmer Feed Requests</h2><small>{filteredRequests.length} of {requests.length} requests</small></div>
              <div className="inspector-feed-filters">
                <div className="feed-search-wrap"><FaSearch /><Form.Control type="search" placeholder="Search farmer ID, feed, fish..." value={search} onChange={e => setSearch(e.target.value)} /></div>
                <Form.Select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} aria-label="Filter by status">
                  <option value="all">All Status</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Not Approved</option>
                </Form.Select>
              </div>
            </Card.Header>
            <div className="inspector-feed-table-wrap">
              <Table className="inspector-feed-table mb-0">
                <thead><tr><th>S.No.</th><th>Farmer ID</th><th>Feed Name</th><th>Fish Name</th><th>Feed Quantity</th><th>Requested By</th><th>Request Date</th><th>Status</th><th>Action</th></tr></thead>
                <tbody>
                  {loading || authLoading ? <tr><td colSpan={9} className="feed-request-table-state"><Spinner size="sm" animation="border" /> Loading feed requests...</td></tr> :
                    filteredRequests.length === 0 ? <tr><td colSpan={9} className="feed-request-table-state">No feed requests found for the selected filters.</td></tr> :
                    filteredRequests.map((item, index) => {
                      const isPending = String(item.status || "pending").toLowerCase() === "pending";
                      return <tr key={item.id}>
                        <td className="feed-row-number">{index + 1}</td>
                        <td><strong className="feed-farmer-id">{item.far_id || "—"}</strong></td>
                        <td><strong className="feed-feed-name">{item.feed_name || "—"}</strong></td>
                        <td><span className="feed-fish-name"><FaFish /> {item.fish_name || "—"}</span></td>
                        <td><strong className="feed-quantity-value">{Number(item.feed_quan || 0).toLocaleString("en-IN")}</strong><small className="feed-quantity-unit">Kg</small></td>
                        <td>{item.created_by || "—"}</td><td>{formatDate(item.created_at)}</td><td>{statusBadge(item.status)}</td>
                        <td>{isPending ? <div className="feed-row-actions">
                          <Button size="sm" className="feed-approve-btn" onClick={() => openDecision(item, "approved")}><FaCheck /> Approve</Button>
                          <Button size="sm" variant="outline-danger" className="feed-reject-btn" onClick={() => openDecision(item, "rejected")}><FaTimes /> Not Approved</Button>
                        </div> : <span className="feed-action-complete">Reviewed</span>}</td>
                      </tr>;
                    })}
                </tbody>
              </Table>
            </div>
            <Card.Footer className="inspector-feed-footer"><FaInfoCircle /> Requests are limited to the blocks allotted to your inspector account. Review each pending request before updating its status.</Card.Footer>
          </Card>
        </Container>
      </div>

      <Modal show={!!decisionItem} onHide={() => !updating && setDecisionItem(null)} centered className="feed-decision-modal">
        <Modal.Header closeButton><div><span className="inspector-feed-eyebrow">REQUEST REVIEW</span><Modal.Title>{decisionStatus === "approved" ? "Approve Feed Request" : "Mark as Not Approved"}</Modal.Title></div></Modal.Header>
        <Form onSubmit={submitDecision}>
          <Modal.Body>
            {decisionItem && <div className="feed-decision-summary">
              <div><span>Farmer ID</span><strong>{decisionItem.far_id || "—"}</strong></div>
              <div><span>Fish</span><strong>{decisionItem.feed_name} · {decisionItem.fish_name}</strong></div>
              <div><span>Requested Quantity</span><strong>{Number(decisionItem.feed_quan || 0).toLocaleString("en-IN")} Kg</strong></div>
            </div>}
            <Form.Group className="mt-3"><Form.Label>Remark</Form.Label><Form.Control as="textarea" rows={3} value={remark} onChange={e => setRemark(e.target.value)} maxLength={500} placeholder="Enter a remark for this decision..." /><Form.Text className="text-muted">This remark will be sent with the status update.</Form.Text></Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="outline-secondary" onClick={() => setDecisionItem(null)} disabled={updating}>Cancel</Button>
            <Button type="submit" className={decisionStatus === "approved" ? "feed-modal-approve" : "feed-modal-reject"} disabled={updating}>
              {updating ? <Spinner size="sm" animation="border" /> : decisionStatus === "approved" ? <><FaCheck /> Confirm Approval</> : <><FaTimes /> Confirm Not Approved</>}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </div>
  );
};

export default FeedRequest;
