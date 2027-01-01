import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Badge, Card, Container, Spinner, Table } from "react-bootstrap";
import DDLeftnav from "../DDLeftnav";
import DDTopNav from "../DDTopNav";
import { apiUrl } from "../../../../api";
import "./DDFishProduction.css";

const FISH_PRODUCTION_API = "administrative-fish-production-list/";

const unwrapItems = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.results)) return payload.results;
  return [];
};

const DDFishProduction = ({ LeftNav = DDLeftnav, TopNav = DDTopNav }) => {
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

  const fetchProduction = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(apiUrl(FISH_PRODUCTION_API));
      const data = await res.json();
      if (!res.ok || !data?.status) throw new Error(data?.message || "Failed to fetch fish production records.");
      setItems(unwrapItems(data));
    } catch (err) {
      setError(err.message || "Unable to fetch fish production records.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProduction();
  }, [fetchProduction]);

  const toggleSidebar = () => setSidebarOpen((p) => !p);

  const visibleItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    return items.filter((item) => {
      const status = String(item.status || "").toLowerCase();
      const statusMatches = statusFilter === "all" || status === statusFilter;
      const searchMatches =
        !query ||
        [
          item.dist,
          item.block,
          item.month,
          item.year,
          item.resource_name,
          item.created_by,
        ].some((v) => String(v || "").toLowerCase().includes(query));
      return statusMatches && searchMatches;
    });
  }, [items, search, statusFilter]);

  const pendingCount = items.filter((i) => String(i.status).toLowerCase() === "pending").length;

  return (
    <div className="dashboard-container ddfishproduction-dashboard">
      <LeftNav sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} isMobile={isMobile} isTablet={isTablet} />
      <div className="main-content-dash">
        <TopNav toggleSidebar={toggleSidebar} />
        <Container fluid className="dashboard-box mt-3 ddfishproduction-page">
          <div className="ddfishproduction-heading">
            <div>
              <span className="ddfishproduction-eyebrow">FISH PRODUCTION REPORTS</span>
              <h1>Fish Production</h1>
              <p>District-wise fish production records</p>
            </div>
            <button className="ddfishproduction-refresh" onClick={fetchProduction} disabled={loading}>
              {loading ? <Spinner size="sm" animation="border" /> : "↻"} Refresh
            </button>
          </div>

          {error && (
            <Alert variant="danger" dismissible className="ddfishproduction-alert" onClose={() => setError(null)}>
              {error}
            </Alert>
          )}

          <div className="ddfishproduction-summary">
            <Card className="ddfishproduction-stat-card">
              <Card.Body>
                <span>Total Records</span>
                <strong>{items.length}</strong>
              </Card.Body>
            </Card>
            <Card className="ddfishproduction-stat-card pending">
              <Card.Body>
                <span>Pending</span>
                <strong>{pendingCount}</strong>
              </Card.Body>
            </Card>
          </div>

          <Card className="ddfishproduction-list-card">
            <Card.Header className="ddfishproduction-toolbar">
              <div>
                <span className="ddfishproduction-section-label">PRODUCTION RECORDS</span>
                <h2>Fish Production List</h2>
                <small>{visibleItems.length} records shown</small>
              </div>
              <div className="ddfishproduction-filters">
                <input
                  type="search"
                  className="ddfishproduction-search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search district, block, resource..."
                  aria-label="Search fish production"
                />
                <select
                  className="ddfishproduction-select"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  aria-label="Filter by production status"
                >
                  <option value="all">All Statuses</option>
                  <option value="pending">Pending</option>
                </select>
              </div>
            </Card.Header>

            <div className="ddfishproduction-table-wrap">
              <Table className="ddfishproduction-table mb-0">
                <thead>
                  <tr>
                    <th>S.No.</th>
                    <th>District</th>
                    <th>Block</th>
                    <th>Month</th>
                    <th>Year</th>
                    <th>Resource</th>
                    <th>Nos</th>
                    <th>Unit Prod</th>
                    <th>Quan Unit</th>
                    <th>Pang</th>
                    <th>Carp</th>
                    <th>Trout</th>
                    <th>Status</th>
                    <th>Created By</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={14} className="ddfishproduction-state">
                        <Spinner size="sm" animation="border" /> Loading fish production records...
                      </td>
                    </tr>
                  ) : visibleItems.length === 0 ? (
                    <tr>
                      <td colSpan={14} className="ddfishproduction-state">
                        No fish production records found.
                      </td>
                    </tr>
                  ) : (
                    visibleItems.map((item, index) => {
                      const status = String(item.status || "pending").toLowerCase();
                      return (
                        <tr key={item.id || index}>
                          <td>{index + 1}</td>
                          <td>{item.dist || "—"}</td>
                          <td>{item.block || "—"}</td>
                          <td>{item.month || "—"}</td>
                          <td>{item.year || "—"}</td>
                          <td>{item.resource_name || "—"}</td>
                          <td>{item.nos || "—"}</td>
                          <td>{item.unit_prod || "—"}</td>
                          <td>{item.quan_unit || "—"}</td>
                          <td>{item.pang || "—"}</td>
                          <td>{item.carp || "—"}</td>
                          <td>{item.trout || "—"}</td>
                          <td>
                            <Badge bg="light" className={`ddfishproduction-status ${status === "pending" ? "is-pending" : "is-approved"}`}>
                              {status === "pending" ? "Pending" : "Approved"}
                            </Badge>
                          </td>
                          <td>{item.created_by || "—"}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </Table>
            </div>

            <Card.Footer className="ddfishproduction-footer">
              <span>Total: <strong>{items.length}</strong></span>
              <span>Pending: <strong>{pendingCount}</strong></span>
              <span>Shown: <strong>{visibleItems.length}</strong></span>
            </Card.Footer>
          </Card>
        </Container>
      </div>
    </div>
  );
};

export default DDFishProduction;
