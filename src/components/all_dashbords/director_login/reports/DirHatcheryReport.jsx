import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Badge, Card, Container, Spinner, Table } from "react-bootstrap";
import DirectorLeftNav from "../DirectorLeftNav";
import DirectorTopnav from "../DirectorTopnav";
import { apiUrl } from "../../../../api";
import "../../dd_login/our_reports/DDHatcheryReport.css";

const HATCHERY_API = "administrative-hatchery-list/";

const unwrapItems = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.results)) return payload.results;
  return [];
};

const DirHatcheryReport = ({ LeftNav = DirectorLeftNav, TopNav = DirectorTopnav }) => {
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

  const fetchHatcheries = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(apiUrl(HATCHERY_API));
      const data = await res.json();
      if (!res.ok || !data?.status) throw new Error(data?.message || "Failed to fetch hatchery records.");
      setItems(unwrapItems(data));
    } catch (err) {
      setError(err.message || "Unable to fetch hatchery records.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHatcheries();
  }, [fetchHatcheries]);

  const toggleSidebar = () => setSidebarOpen((p) => !p);

  const visibleItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    return items.filter((item) => {
      const status = String(item.status || "").toLowerCase();
      const statusMatches = statusFilter === "all" || status === statusFilter;
      const searchMatches =
        !query ||
        [
          item.district,
          item.block,
          item.hatchery_name,
          item.hatchery_type,
          item.created_by,
        ].some((v) => String(v || "").toLowerCase().includes(query));
      return statusMatches && searchMatches;
    });
  }, [items, search, statusFilter]);

  const approvedCount = items.filter((i) => String(i.status).toLowerCase() === "approved").length;
  const unapprovedCount = items.filter((i) => String(i.status).toLowerCase() === "unapproved").length;
  const activeCount = items.filter((i) => i.hatc_is_active === true).length;

  return (
    <div className="dashboard-container ddhatcheryreport-dashboard">
      <LeftNav sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} isMobile={isMobile} isTablet={isTablet} />
      <div className="main-content-dash">
        <TopNav toggleSidebar={toggleSidebar} />
        <Container fluid className="dashboard-box mt-3 ddhatcheryreport-page">
          <div className="ddhatcheryreport-heading">
            <div>
              <span className="ddhatcheryreport-eyebrow">HATCHERY MANAGEMENT</span>
              <h1>Hatchery List</h1>
              <p>District-wise hatchery records</p>
            </div>
            <button className="ddhatcheryreport-refresh" onClick={fetchHatcheries} disabled={loading}>
              {loading ? <Spinner size="sm" animation="border" /> : "↻"} Refresh
            </button>
          </div>

          {error && (
            <Alert variant="danger" dismissible className="ddhatcheryreport-alert" onClose={() => setError(null)}>
              {error}
            </Alert>
          )}

          <div className="ddhatcheryreport-summary">
            <Card className="ddhatcheryreport-stat-card">
              <Card.Body>
                <span>Total Hatcheries</span>
                <strong>{items.length}</strong>
              </Card.Body>
            </Card>
            <Card className="ddhatcheryreport-stat-card approved">
              <Card.Body>
                <span>Approved</span>
                <strong>{approvedCount}</strong>
              </Card.Body>
            </Card>
            <Card className="ddhatcheryreport-stat-card unapproved">
              <Card.Body>
                <span>Unapproved</span>
                <strong>{unapprovedCount}</strong>
              </Card.Body>
            </Card>
            <Card className="ddhatcheryreport-stat-card active">
              <Card.Body>
                <span>Active</span>
                <strong>{activeCount}</strong>
              </Card.Body>
            </Card>
          </div>

          <Card className="ddhatcheryreport-list-card">
            <Card.Header className="ddhatcheryreport-toolbar">
              <div>
                <span className="ddhatcheryreport-section-label">HATCHERY RECORDS</span>
                <h2>Hatchery List</h2>
                <small>{visibleItems.length} records shown</small>
              </div>
              <div className="ddhatcheryreport-filters">
                <input
                  type="search"
                  className="ddhatcheryreport-search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search district, hatchery name, type..."
                  aria-label="Search hatcheries"
                />
                <select
                  className="ddhatcheryreport-select"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  aria-label="Filter by hatchery status"
                >
                  <option value="all">All Statuses</option>
                  <option value="approved">Approved</option>
                  <option value="unapproved">Unapproved</option>
                </select>
              </div>
            </Card.Header>

            <div className="ddhatcheryreport-table-wrap">
              <Table className="ddhatcheryreport-table mb-0">
                <thead>
                  <tr>
                    <th>S.No.</th>
                    <th>District</th>
                    <th>Block</th>
                    <th>Hatchery Name</th>
                    <th>Type</th>
                    <th>Area (Hect)</th>
                    <th>Active</th>
                    <th>Status</th>
                    <th>Created By</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={9} className="ddhatcheryreport-state">
                        <Spinner size="sm" animation="border" /> Loading hatchery records...
                      </td>
                    </tr>
                  ) : visibleItems.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="ddhatcheryreport-state">
                        No hatchery records found.
                      </td>
                    </tr>
                  ) : (
                    visibleItems.map((item, index) => {
                      const status = String(item.status || "unapproved").toLowerCase();
                      const isApproved = status === "approved";
                      const isActive = item.hatc_is_active === true;
                      return (
                        <tr key={item.id || index}>
                          <td>{index + 1}</td>
                          <td>{item.district || "—"}</td>
                          <td>{item.block || "—"}</td>
                          <td className="ddhatcheryreport-name">{item.hatchery_name || "—"}</td>
                          <td>{item.hatchery_type || "—"}</td>
                          <td>{item.area_in_hect || "—"}</td>
                          <td>{isActive ? "Yes" : "No"}</td>
                          <td>
                            <Badge bg="light" className={`ddhatcheryreport-status ${isApproved ? "is-approved" : "is-unapproved"}`}>
                              {isApproved ? "Approved" : "Unapproved"}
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

            <Card.Footer className="ddhatcheryreport-footer">
              <span>Total: <strong>{items.length}</strong></span>
              <span>Approved: <strong>{approvedCount}</strong></span>
              <span>Unapproved: <strong>{unapprovedCount}</strong></span>
              <span>Active: <strong>{activeCount}</strong></span>
              <span>Shown: <strong>{visibleItems.length}</strong></span>
            </Card.Footer>
          </Card>
        </Container>
      </div>
    </div>
  );
};

export default DirHatcheryReport;
