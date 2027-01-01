import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Badge, Card, Container, Spinner, Table } from "react-bootstrap";
import DDLeftnav from "./DDLeftnav";
import DDTopNav from "./DDTopNav";
import { apiUrl } from "../../../api";
import "./DDFeedBack.css";

const FEEDBACK_API = "administrative-feedback-list/";

const unwrapItems = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.results)) return payload.results;
  return [];
};

const DDFeedBack = ({ LeftNav = DDLeftnav, TopNav = DDTopNav }) => {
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

  const fetchFeedback = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(apiUrl(FEEDBACK_API));
      const data = await res.json();
      if (!res.ok || !data?.status) throw new Error(data?.message || "Failed to fetch feedback.");
      setItems(unwrapItems(data));
    } catch (err) {
      setError(err.message || "Unable to fetch feedback records.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFeedback();
  }, [fetchFeedback]);

  const toggleSidebar = () => setSidebarOpen((p) => !p);

  const visibleItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    return items.filter((item) => {
      const searchMatches =
        !query ||
        [item.name, item.mobile, item.subject, item.message].some((v) =>
          String(v || "").toLowerCase().includes(query)
        );
      return searchMatches;
    });
  }, [items, search]);

  return (
    <div className="dashboard-container ddfeedback-dashboard">
      <LeftNav sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} isMobile={isMobile} isTablet={isTablet} />
      <div className="main-content-dash">
        <TopNav toggleSidebar={toggleSidebar} />
        <Container fluid className="dashboard-box mt-3 ddfeedback-page">
          <div className="ddfeedback-heading">
            <div>
              <span className="ddfeedback-eyebrow">FEEDBACK MANAGEMENT</span>
              <h1>Feedback List</h1>
              <p>User feedback and suggestions</p>
            </div>
            <button className="ddfeedback-refresh" onClick={fetchFeedback} disabled={loading}>
              {loading ? <Spinner size="sm" animation="border" /> : "↻"} Refresh
            </button>
          </div>

          {error && (
            <Alert variant="danger" dismissible className="ddfeedback-alert" onClose={() => setError(null)}>
              {error}
            </Alert>
          )}

          <div className="ddfeedback-summary">
            <Card className="ddfeedback-stat-card">
              <Card.Body>
                <span>Total Feedback</span>
                <strong>{items.length}</strong>
              </Card.Body>
            </Card>
          </div>

          <Card className="ddfeedback-list-card">
            <Card.Header className="ddfeedback-toolbar">
              <div>
                <span className="ddfeedback-section-label">USER FEEDBACK</span>
                <h2>Feedback List</h2>
                <small>{visibleItems.length} records shown</small>
              </div>
              <div className="ddfeedback-filters">
                <input
                  type="search"
                  className="ddfeedback-search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name, mobile, subject..."
                  aria-label="Search feedback"
                />
              </div>
            </Card.Header>

            <div className="ddfeedback-table-wrap">
              <Table className="ddfeedback-table mb-0">
                <thead>
                  <tr>
                    <th>S.No.</th>
                    <th>Name</th>
                    <th>Mobile</th>
                    <th>Subject</th>
                    <th>Message</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="ddfeedback-state">
                        <Spinner size="sm" animation="border" /> Loading feedback records...
                      </td>
                    </tr>
                  ) : visibleItems.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="ddfeedback-state">
                        No feedback records found.
                      </td>
                    </tr>
                  ) : (
                    visibleItems.map((item, index) => (
                      <tr key={item.id || index}>
                        <td>{index + 1}</td>
                        <td className="ddfeedback-name">{item.name || "—"}</td>
                        <td>{item.mobile || "—"}</td>
                        <td>{item.subject || "—"}</td>
                        <td>{item.message || "—"}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </Table>
            </div>

            <Card.Footer className="ddfeedback-footer">
              <span>Total: <strong>{items.length}</strong></span>
              <span>Shown: <strong>{visibleItems.length}</strong></span>
            </Card.Footer>
          </Card>
        </Container>
      </div>
    </div>
  );
};

export default DDFeedBack;
