import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Card, Container, Spinner, Table } from "react-bootstrap";
import DirectorLeftNav from "../DirectorLeftNav";
import DirectorTopnav from "../DirectorTopnav";
import { apiUrl } from "../../../../api";
import { useAuth } from "../../../../context/AuthContext";

const SCHEME_SUMMARY_API = "admin-scheme-summary/";

const unwrapItems = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.results)) return payload.results;
  return [];
};

const DirSectorScheme = ({
  schemeType,
  title,
  eyebrow,
  description,
  LeftNav = DirectorLeftNav,
  TopNav = DirectorTopnav,
}) => {
  const { authenticatedFetch } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const [records, setRecords] = useState([]);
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

  const fetchSchemes = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await authenticatedFetch(apiUrl(SCHEME_SUMMARY_API));
      const data = await res.json();
      if (!res.ok || !data?.status) throw new Error(data?.message || "Failed to fetch scheme summary.");
      const all = unwrapItems(data);
      const filter = String(schemeType || "").trim().toLowerCase();
      const filtered = filter
        ? all.filter((item) => String(item.scheme_type || "").trim().toLowerCase() === filter)
        : all;
      setRecords(filtered);
    } catch (err) {
      setError(err.message || "Unable to fetch scheme records.");
    } finally {
      setLoading(false);
    }
  }, [authenticatedFetch, schemeType]);

  useEffect(() => {
    fetchSchemes();
  }, [fetchSchemes]);

  const toggleSidebar = () => setSidebarOpen((p) => !p);

  const visibleRecords = useMemo(() => {
    const query = search.trim().toLowerCase();
    return records.filter((item) => {
      const searchMatches =
        !query ||
        [
          item.scheme_id,
          item.scheme_name,
          item.component_name,
          item.district,
          item.financial_year,
          item.unit,
        ].some((v) => String(v || "").toLowerCase().includes(query));
      return searchMatches;
    });
  }, [records, search]);

  return (
    <div className="dashboard-container ddsectordashboard">
      <LeftNav sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} isMobile={isMobile} isTablet={isTablet} />
      <div className="main-content-dash">
        <TopNav toggleSidebar={toggleSidebar} />
        <Container fluid className="dashboard-box mt-3 ddsectordashboard-page">
          <div className="ddsectordashboard-heading">
            <div>
              <span className="ddsectordashboard-eyebrow">SCHEME MANAGEMENT</span>
              <h1>{title}</h1>
              <p>{description}</p>
            </div>
            <button className="ddsectordashboard-refresh" onClick={fetchSchemes} disabled={loading}>
              {loading ? <Spinner size="sm" animation="border" /> : "↻"} Refresh
            </button>
          </div>

          {error && (
            <Alert variant="danger" dismissible className="ddsectordashboard-alert" onClose={() => setError(null)}>
              {error}
            </Alert>
          )}

          <div className="ddsectordashboard-summary">
            <Card className="ddsectordashboard-stat-card">
              <Card.Body>
                <span>Total Records</span>
                <strong>{records.length}</strong>
              </Card.Body>
            </Card>
          </div>

          <Card className="ddsectordashboard-list-card">
            <Card.Header className="ddsectordashboard-toolbar">
              <div>
                <span className="ddsectordashboard-section-label">SCHEME SUMMARY</span>
                <h2>Schemes</h2>
                <small>{visibleRecords.length} records shown</small>
              </div>
              <div className="ddsectordashboard-filters">
                <input
                  type="search"
                  className="ddsectordashboard-search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search scheme, component, district..."
                  aria-label="Search schemes"
                />
              </div>
            </Card.Header>

            <div className="ddsectordashboard-table-wrap">
              <Table className="ddsectordashboard-table mb-0">
                <thead>
                  <tr>
                    <th>S.No.</th>
                    <th>Scheme ID</th>
                    <th>Scheme Name</th>
                    <th>Scheme Type</th>
                    <th>Financial Year</th>
                    <th>District</th>
                    <th>Component</th>
                    <th>Unit</th>
                    <th>Available Target</th>
                    <th>Achieved Target</th>
                    <th>Allotted Budget</th>
                    <th>Expenditure Budget</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={12} className="ddsectordashboard-state">
                        <Spinner size="sm" animation="border" /> Loading scheme records...
                      </td>
                    </tr>
                  ) : visibleRecords.length === 0 ? (
                    <tr>
                      <td colSpan={12} className="ddsectordashboard-state">
                        No scheme records found for {schemeType || "selected type"}.
                      </td>
                    </tr>
                  ) : (
                    visibleRecords.map((item, index) => (
                      <tr key={item.s_no || item.scheme_id + "-" + index}>
                        <td>{index + 1}</td>
                        <td>{item.scheme_id || "—"}</td>
                        <td className="ddsectordashboard-name">{item.scheme_name || "—"}</td>
                        <td>{item.scheme_type || "—"}</td>
                        <td>{item.financial_year || "—"}</td>
                        <td>{item.district || "—"}</td>
                        <td>{item.component_name || "—"}</td>
                        <td>{item.unit || "—"}</td>
                        <td>{item.available_target ?? "—"}</td>
                        <td>{item.achieved_target ?? "—"}</td>
                        <td>{item.allotted_budget ?? "—"}</td>
                        <td>{item.expenditure_budget ?? "—"}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </Table>
            </div>

            <Card.Footer className="ddsectordashboard-footer">
              <span>Total: <strong>{records.length}</strong></span>
              <span>Shown: <strong>{visibleRecords.length}</strong></span>
            </Card.Footer>
          </Card>
        </Container>
      </div>
    </div>
  );
};

export default DirSectorScheme;
