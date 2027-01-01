import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Card, Container, Spinner, Table } from "react-bootstrap";
import DDLeftnav from "../DDLeftnav";
import DDTopNav from "../DDTopNav";
import { apiUrl } from "../../../../api";
import "./DDSeedProduction.css";

const SEED_PRODUCTION_API = "administrative-hatchery-seed-production/";

const unwrapItems = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.results)) return payload.results;
  return [];
};

const DDSeedProduction = ({ LeftNav = DDLeftnav, TopNav = DDTopNav }) => {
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

  const fetchProduction = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(apiUrl(SEED_PRODUCTION_API));
      const data = await res.json();
      if (!res.ok || !data?.status) throw new Error(data?.message || "Failed to fetch seed production records.");
      setItems(unwrapItems(data));
    } catch (err) {
      setError(err.message || "Unable to fetch seed production records.");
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
    <div className="dashboard-container ddseedproduction-dashboard">
      <LeftNav sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} isMobile={isMobile} isTablet={isTablet} />
      <div className="main-content-dash">
        <TopNav toggleSidebar={toggleSidebar} />
        <Container fluid className="dashboard-box mt-3 ddseedproduction-page">
          <div className="ddseedproduction-heading">
            <div>
              <span className="ddseedproduction-eyebrow">SEED PRODUCTION REPORTS</span>
              <h1>Seed Production</h1>
              <p>Hatchery-wise seed production records</p>
            </div>
            <button className="ddseedproduction-refresh" onClick={fetchProduction} disabled={loading}>
              {loading ? <Spinner size="sm" animation="border" /> : "↻"} Refresh
            </button>
          </div>

          {error && (
            <Alert variant="danger" dismissible className="ddseedproduction-alert" onClose={() => setError(null)}>
              {error}
            </Alert>
          )}

          <div className="ddseedproduction-summary">
            <Card className="ddseedproduction-stat-card">
              <Card.Body>
                <span>Total Records</span>
                <strong>{items.length}</strong>
              </Card.Body>
            </Card>
          </div>

          <Card className="ddseedproduction-list-card">
            <Card.Header className="ddseedproduction-toolbar">
              <div>
                <span className="ddseedproduction-section-label">SEED PRODUCTION RECORDS</span>
                <h2>Seed Production List</h2>
                <small>{visibleItems.length} records shown</small>
              </div>
              <div className="ddseedproduction-filters">
                <input
                  type="search"
                  className="ddseedproduction-search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search hatchery, year, species..."
                  aria-label="Search seed production"
                />
              </div>
            </Card.Header>

            <div className="ddseedproduction-table-wrap">
              <Table className="ddseedproduction-table mb-0">
                <thead>
                  <tr>
                    <th>S.No.</th>
                    <th>Hatchery Name</th>
                    <th>Financial Year</th>
                    <th>Month</th>
                    <th>Species</th>
                    <th>Male Nos</th>
                    <th>Male Wt</th>
                    <th>Female Nos</th>
                    <th>Female Wt</th>
                    <th>Received Eggs</th>
                    <th>Fertilized Eggs</th>
                    <th>Spawn Prod</th>
                    <th>Fry Prod</th>
                    <th>Adv Fry Prod</th>
                    <th>Fingerling Prod</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={15} className="ddseedproduction-state">
                        <Spinner size="sm" animation="border" /> Loading seed production records...
                      </td>
                    </tr>
                  ) : visibleItems.length === 0 ? (
                    <tr>
                      <td colSpan={15} className="ddseedproduction-state">
                        No seed production records found.
                      </td>
                    </tr>
                  ) : (
                    visibleItems.map((item, index) => (
                      <tr key={item.id || index}>
                        <td>{index + 1}</td>
                        <td className="ddseedproduction-name">{item.hatchery_name || "—"}</td>
                        <td>{item.financial_year || "—"}</td>
                        <td>{item.month || "—"}</td>
                        <td>{item.species || "—"}</td>
                        <td>{item.male_nos || "—"}</td>
                        <td>{item.male_weight || "—"}</td>
                        <td>{item.female_nos || "—"}</td>
                        <td>{item.female_weight || "—"}</td>
                        <td>{item.received_eggs || "—"}</td>
                        <td>{item.fertilized_eggs || "—"}</td>
                        <td>{item.spawn_production || "—"}</td>
                        <td>{item.fry_production || "—"}</td>
                        <td>{item.advance_fry_production || "—"}</td>
                        <td>{item.fingerling_production || "—"}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </Table>
            </div>

            <Card.Footer className="ddseedproduction-footer">
              <span>Total: <strong>{items.length}</strong></span>
              <span>Shown: <strong>{visibleItems.length}</strong></span>
            </Card.Footer>
          </Card>
        </Container>
      </div>
    </div>
  );
};

export default DDSeedProduction;
