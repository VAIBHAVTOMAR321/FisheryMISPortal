import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Card, Container, Spinner, Table } from "react-bootstrap";
import DDLeftnav from "../DDLeftnav";
import DDTopNav from "../DDTopNav";
import { apiUrl } from "../../../../api";
import "./DDSeedDistribution.css";

const SEED_DISTRIBUTION_API = "administrative-hatchery-seed-distribution/";

const unwrapItems = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.results)) return payload.results;
  return [];
};

const DDSeedDistribution = ({ LeftNav = DDLeftnav, TopNav = DDTopNav }) => {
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

  const fetchDistribution = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(apiUrl(SEED_DISTRIBUTION_API));
      const data = await res.json();
      if (!res.ok || !data?.status) throw new Error(data?.message || "Failed to fetch seed distribution records.");
      setItems(unwrapItems(data));
    } catch (err) {
      setError(err.message || "Unable to fetch seed distribution records.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDistribution();
  }, [fetchDistribution]);

  const toggleSidebar = () => setSidebarOpen((p) => !p);

  const visibleItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    return items.filter((item) => {
      const searchMatches =
        !query ||
        [
          item.hatchery_name,
          item.financial_year,
          item.month,
          item.species,
        ].some((v) => String(v || "").toLowerCase().includes(query));
      return searchMatches;
    });
  }, [items, search]);

  return (
    <div className="dashboard-container ddseeddistribution-dashboard">
      <LeftNav sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} isMobile={isMobile} isTablet={isTablet} />
      <div className="main-content-dash">
        <TopNav toggleSidebar={toggleSidebar} />
        <Container fluid className="dashboard-box mt-3 ddseeddistribution-page">
          <div className="ddseeddistribution-heading">
            <div>
              <span className="ddseeddistribution-eyebrow">SEED DISTRIBUTION REPORTS</span>
              <h1>Seed Distribution</h1>
              <p>Hatchery-wise seed distribution records</p>
            </div>
            <button className="ddseeddistribution-refresh" onClick={fetchDistribution} disabled={loading}>
              {loading ? <Spinner size="sm" animation="border" /> : "↻"} Refresh
            </button>
          </div>

          {error && (
            <Alert variant="danger" dismissible className="ddseeddistribution-alert" onClose={() => setError(null)}>
              {error}
            </Alert>
          )}

          <div className="ddseeddistribution-summary">
            <Card className="ddseeddistribution-stat-card">
              <Card.Body>
                <span>Total Records</span>
                <strong>{items.length}</strong>
              </Card.Body>
            </Card>
          </div>

          <Card className="ddseeddistribution-list-card">
            <Card.Header className="ddseeddistribution-toolbar">
              <div>
                <span className="ddseeddistribution-section-label">SEED DISTRIBUTION RECORDS</span>
                <h2>Seed Distribution List</h2>
                <small>{visibleItems.length} records shown</small>
              </div>
              <div className="ddseeddistribution-filters">
                <input
                  type="search"
                  className="ddseeddistribution-search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search hatchery, year, species..."
                  aria-label="Search seed distribution"
                />
              </div>
            </Card.Header>

            <div className="ddseeddistribution-table-wrap">
              <Table className="ddseeddistribution-table mb-0">
                <thead>
                  <tr>
                    <th>S.No.</th>
                    <th>Hatchery Name</th>
                    <th>Financial Year</th>
                    <th>Month</th>
                    <th>Species</th>
                    <th>Spawn Qty</th>
                    <th>Spawn Amt</th>
                    <th>Fry Qty</th>
                    <th>Fry Amt</th>
                    <th>Adv Fry Qty</th>
                    <th>Adv Fry Amt</th>
                    <th>Fingerling Qty</th>
                    <th>Fingerling Amt</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={13} className="ddseeddistribution-state">
                        <Spinner size="sm" animation="border" /> Loading seed distribution records...
                      </td>
                    </tr>
                  ) : visibleItems.length === 0 ? (
                    <tr>
                      <td colSpan={13} className="ddseeddistribution-state">
                        No seed distribution records found.
                      </td>
                    </tr>
                  ) : (
                    visibleItems.map((item, index) => (
                      <tr key={item.id || index}>
                        <td>{index + 1}</td>
                        <td className="ddseeddistribution-name">{item.hatchery_name || "—"}</td>
                        <td>{item.financial_year || "—"}</td>
                        <td>{item.month || "—"}</td>
                        <td>{item.species || "—"}</td>
                        <td>{item.spawn_quantity || "—"}</td>
                        <td>{item.spawn_amount || "—"}</td>
                        <td>{item.fry_quantity || "—"}</td>
                        <td>{item.fry_amount || "—"}</td>
                        <td>{item.advanced_fry_quantity || "—"}</td>
                        <td>{item.advanced_fry_amount || "—"}</td>
                        <td>{item.fingerling_quantity || "—"}</td>
                        <td>{item.fingerling_amount || "—"}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </Table>
            </div>

            <Card.Footer className="ddseeddistribution-footer">
              <span>Total: <strong>{items.length}</strong></span>
              <span>Shown: <strong>{visibleItems.length}</strong></span>
            </Card.Footer>
          </Card>
        </Container>
      </div>
    </div>
  );
};

export default DDSeedDistribution;
