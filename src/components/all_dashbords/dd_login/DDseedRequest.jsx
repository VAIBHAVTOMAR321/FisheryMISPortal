import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Badge, Card, Container, Spinner, Table } from "react-bootstrap";
import DDLeftnav from "./DDLeftnav";
import DDTopNav from "./DDTopNav";
import { apiUrl } from "../../../api";
import "./DDseedRequest.css";

const SEED_REQUESTS_API = "administrative-farmer-seed-requests/";

const unwrapItems = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.results)) return payload.results;
  return [];
};

const DDseedRequest = ({ LeftNav = DDLeftnav, TopNav = DDTopNav }) => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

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

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(apiUrl(SEED_REQUESTS_API));
      const data = await res.json();
      if (!res.ok || !data?.status) throw new Error(data?.message || "Failed to fetch seed requests.");
      setItems(unwrapItems(data));
    } catch (err) {
      setError(err.message || "Unable to fetch seed requests.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const toggleSidebar = () => setSidebarOpen((p) => !p);

  const visibleItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    return items.filter((item) => {
      const status = String(item.status || "").toLowerCase();
      const statusMatches = statusFilter === "all" || status === statusFilter;
      const searchMatches =
        !query ||
        [item.far_id, item.fish_name, item.fish_size, item.created_by].some((v) =>
          String(v || "").toLowerCase().includes(query)
        );
      return statusMatches && searchMatches;
    });
  }, [items, search, statusFilter]);

  const pendingCount = items.filter((i) => String(i.status).toLowerCase() === "pending").length;
  const approvedCount = items.filter((i) => String(i.status).toLowerCase() === "approved").length;

  return (
    <div className="dashboard-container ddseedrequest-dashboard">
      <LeftNav sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} isMobile={isMobile} isTablet={isTablet} />
      <div className="main-content-dash">
        <TopNav toggleSidebar={toggleSidebar} />
        <Container fluid className="dashboard-box mt-3 ddseedrequest-page">
          <div className="ddseedrequest-heading">
            <div>
              <span className="ddseedrequest-eyebrow">SEED REQUEST MANAGEMENT</span>
              <h1>Seed Requests</h1>
              <p>Farmer seed requests for review</p>
            </div>
            <button className="ddseedrequest-refresh" onClick={fetchRequests} disabled={loading}>
              {loading ? <Spinner size="sm" animation="border" /> : "↻"} Refresh
            </button>
          </div>

          {error && (
            <Alert variant="danger" dismissible className="ddseedrequest-alert" onClose={() => setError(null)}>
              {error}
            </Alert>
          )}

          <div className="ddseedrequest-summary">
            <Card className="ddseedrequest-stat-card">
              <Card.Body>
                <span>Total Requests</span>
                <strong>{items.length}</strong>
              </Card.Body>
            </Card>
            <Card className="ddseedrequest-stat-card pending">
              <Card.Body>
                <span>Pending</span>
                <strong>{pendingCount}</strong>
              </Card.Body>
            </Card>
            <Card className="ddseedrequest-stat-card approved">
              <Card.Body>
                <span>Approved</span>
                <strong>{approvedCount}</strong>
              </Card.Body>
            </Card>
          </div>

          <Card className="ddseedrequest-list-card">
            <Card.Header className="ddseedrequest-toolbar">
              <div>
                <span className="ddseedrequest-section-label">SEED REQUEST REGISTRATIONS</span>
                <h2>Seed Request List</h2>
                <small>{visibleItems.length} records shown</small>
              </div>
              <div className="ddseedrequest-filters">
                <input
                  type="search"
                  className="ddseedrequest-search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search farm ID, fish, size..."
                  aria-label="Search seed requests"
                />
                <select
                  className="ddseedrequest-select"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  aria-label="Filter by request status"
                >
                  <option value="all">All Statuses</option>
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                </select>
              </div>
            </Card.Header>

            <div className="ddseedrequest-table-wrap">
              <Table className="ddseedrequest-table mb-0">
                <thead>
                  <tr>
                    <th>S.No.</th>
                    <th>Farm ID</th>
                    <th>Fish Name</th>
                    <th>Fish Size</th>
                    <th>Quantity</th>
                    <th>Status</th>
                    <th>Remark</th>
                    <th>Created By</th>
                    <th>Entry Time</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={9} className="ddseedrequest-state">
                        <Spinner size="sm" animation="border" /> Loading seed requests...
                      </td>
                    </tr>
                  ) : visibleItems.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="ddseedrequest-state">
                        No seed request records found.
                      </td>
                    </tr>
                  ) : (
                    visibleItems.map((item, index) => {
                      const status = String(item.status || "pending").toLowerCase();
                      return (
                        <tr key={item.far_id + "-" + index}>
                          <td>{index + 1}</td>
                          <td className="ddseedrequest-name">{item.far_id || "—"}</td>
                          <td>{item.fish_name || "—"}</td>
                          <td>{item.fish_size || "—"}</td>
                          <td>{item.seed_quan || "—"}</td>
                          <td>
                            <Badge bg="light" className={`ddseedrequest-status ${
                                status === "pending" ? "is-pending" : "is-approved"
                              }`}
                            >
                              {status === "pending" ? "Pending" : "Approved"}
                            </Badge>
                          </td>
                          <td>{item.remark || "—"}</td>
                          <td>{item.created_by || "—"}</td>
                          <td>{item.entry_time || item.created_at || "—"}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </Table>
            </div>

            <Card.Footer className="ddseedrequest-footer">
              <span>Total: <strong>{items.length}</strong></span>
              <span>Pending: <strong>{pendingCount}</strong></span>
              <span>Approved: <strong>{approvedCount}</strong></span>
              <span>Shown: <strong>{visibleItems.length}</strong></span>
            </Card.Footer>
          </Card>
        </Container>
      </div>
    </div>
  );
};

export default DDseedRequest;
