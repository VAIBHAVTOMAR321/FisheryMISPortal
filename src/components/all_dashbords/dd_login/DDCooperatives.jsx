import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Card, Container, Spinner, Table } from "react-bootstrap";
import DDLeftnav from "./DDLeftnav";
import DDTopNav from "./DDTopNav";
import { apiUrl } from "../../../api";
import "./DDCooperatives.css";

const COOPERATIVES_API = "administrative-society-info-fish/";

const unwrapItems = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.results)) return payload.results;
  return [];
};

const DDCooperatives = ({ LeftNav = DDLeftnav, TopNav = DDTopNav }) => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");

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

  const fetchCooperatives = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(apiUrl(COOPERATIVES_API));
      const data = await res.json();
      if (!res.ok || !data?.status) throw new Error(data?.message || "Failed to fetch cooperative records.");
      setItems(unwrapItems(data));
    } catch (err) {
      setError(err.message || "Unable to fetch cooperative records.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCooperatives();
  }, [fetchCooperatives]);

  const toggleSidebar = () => setSidebarOpen((p) => !p);

  const visibleItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    return items.filter((item) => {
      const searchMatches =
        !query ||
        [
          item.source_serial,
          item.ncd_id,
          item.society_name,
          item.state,
          item.district,
          item.status,
          item.source_sheet,
        ].some((v) => String(v || "").toLowerCase().includes(query));
      return searchMatches;
    });
  }, [items, search]);

  return (
    <div className="dashboard-container ddcooperatives-dashboard">
      <LeftNav sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} isMobile={isMobile} isTablet={isTablet} />
      <div className="main-content-dash">
        <TopNav toggleSidebar={toggleSidebar} />
        <Container fluid className="dashboard-box mt-3 ddcooperatives-page">
          <div className="ddcooperatives-heading">
            <div>
              <span className="ddcooperatives-eyebrow">COOPERATIVE MANAGEMENT</span>
              <h1>Cooperatives</h1>
              <p>Society information records</p>
            </div>
            <button className="ddcooperatives-refresh" onClick={fetchCooperatives} disabled={loading}>
              {loading ? <Spinner size="sm" animation="border" /> : "↻"} Refresh
            </button>
          </div>

          {error && (
            <Alert variant="danger" dismissible className="ddcooperatives-alert" onClose={() => setError(null)}>
              {error}
            </Alert>
          )}

          <div className="ddcooperatives-summary">
            <Card className="ddcooperatives-stat-card">
              <Card.Body>
                <span>Total Societies</span>
                <strong>{items.length}</strong>
              </Card.Body>
            </Card>
          </div>

          <Card className="ddcooperatives-list-card">
            <Card.Header className="ddcooperatives-toolbar">
              <div>
                <span className="ddcooperatives-section-label">SOCIETY RECORDS</span>
                <h2>Cooperative List</h2>
                <small>{visibleItems.length} records shown</small>
              </div>
              <div className="ddcooperatives-filters">
                <input
                  type="search"
                  className="ddcooperatives-search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search serial, name, district..."
                  aria-label="Search cooperatives"
                />
              </div>
            </Card.Header>

            <div className="ddcooperatives-table-wrap">
              <Table className="ddcooperatives-table mb-0">
                <thead>
                  <tr>
                    <th>S.No.</th>
                    <th>Source Serial</th>
                    <th>NCD ID</th>
                    <th>Society Name</th>
                    <th>State</th>
                    <th>District</th>
                    <th>Reg Date</th>
                    <th>Status</th>
                    <th>Source Sheet</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={9} className="ddcooperatives-state">
                        <Spinner size="sm" animation="border" /> Loading cooperative records...
                      </td>
                    </tr>
                  ) : visibleItems.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="ddcooperatives-state">
                        No cooperative records found.
                      </td>
                    </tr>
                  ) : (
                    visibleItems.map((item, index) => (
                      <tr key={item.id || index}>
                        <td>{index + 1}</td>
                        <td>{item.source_serial || "—"}</td>
                        <td>{item.ncd_id || "—"}</td>
                        <td className="ddcooperatives-name">{item.society_name || "—"}</td>
                        <td>{item.state || "—"}</td>
                        <td>{item.district || "—"}</td>
                        <td>{item.reg_date || "—"}</td>
                        <td>{item.status || "—"}</td>
                        <td>{item.source_sheet || "—"}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </Table>
            </div>

            <Card.Footer className="ddcooperatives-footer">
              <span>Total: <strong>{items.length}</strong></span>
              <span>Shown: <strong>{visibleItems.length}</strong></span>
            </Card.Footer>
          </Card>
        </Container>
      </div>
    </div>
  );
};

export default DDCooperatives;
