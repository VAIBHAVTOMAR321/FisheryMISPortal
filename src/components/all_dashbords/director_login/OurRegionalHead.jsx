import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Card, Container, Spinner, Table } from "react-bootstrap";
import { FaMapMarkedAlt, FaPhone, FaSyncAlt, FaUserTie } from "react-icons/fa";
import { apiUrl } from "../../../api";
import { useAuth } from "../../../context/AuthContext";
import DirectorLeftNav from "./DirectorLeftNav";
import DirectorTopnav from "./DirectorTopnav";
import "./OurRegionalHead.css";

const REGIONAL_HEADS_API = apiUrl("deputy-director-list/");

const getRegionalHeads = (payload) => {
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.results)) return payload.results;
  if (Array.isArray(payload)) return payload;
  return [];
};

const OurRegionalHead = ({ LeftNav = DirectorLeftNav, TopNav = DirectorTopnav }) => {
  const { authenticatedFetch, loading: authLoading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const [heads, setHeads] = useState([]);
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

  const fetchRegionalHeads = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await authenticatedFetch(REGIONAL_HEADS_API, {
        method: "GET",
        headers: { Accept: "application/json" },
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || payload?.status === false) {
        throw new Error(
          payload?.message || payload?.detail || `Request failed (${response.status}).`
        );
      }
      setHeads(getRegionalHeads(payload));
    } catch (fetchError) {
      setError(fetchError.message || "Unable to fetch regional head records.");
    } finally {
      setLoading(false);
    }
  }, [authenticatedFetch]);

  useEffect(() => {
    if (!authLoading) fetchRegionalHeads();
  }, [authLoading, fetchRegionalHeads]);

  const toggleSidebar = () => setSidebarOpen((open) => !open);
  const filteredHeads = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return heads;
    return heads.filter((head) =>
      [head.direc_name, head.mobile].some((value) =>
        String(value || "").toLowerCase().includes(query)
      )
    );
  }, [heads, search]);

  return (
    <div className="dashboard-container regional-heads-dashboard">
      <LeftNav
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        isMobile={isMobile}
        isTablet={isTablet}
      />
      <div className="main-content-dash">
        <TopNav toggleSidebar={toggleSidebar} />
        <Container fluid className="dashboard-box mt-3 regional-heads-page">
          <div className="regional-heads-heading">
            <div>
              <span className="regional-heads-eyebrow">DIRECTORATE</span>
              <h1>Our Regional Heads</h1>
              <p>Deputy Director contact directory</p>
            </div>
            <button
              type="button"
              className="regional-heads-refresh"
              onClick={fetchRegionalHeads}
              disabled={loading || authLoading}
            >
              {loading ? <Spinner size="sm" animation="border" /> : <FaSyncAlt />}
              Refresh
            </button>
          </div>

          {error && (
            <Alert
              variant="danger"
              dismissible
              className="regional-heads-alert"
              onClose={() => setError(null)}
            >
              {error}
            </Alert>
          )}

          <div className="regional-heads-summary">
            <Card className="regional-heads-stat">
              <Card.Body>
                <span>Regional Heads</span>
                <strong>{heads.length}</strong>
              </Card.Body>
            </Card>
          </div>

          <Card className="regional-heads-list">
            <Card.Header className="regional-heads-toolbar">
              <div>
                <span className="regional-heads-section-label">DEPUTY DIRECTORS</span>
                <h2>Regional Head List</h2>
                <small>{filteredHeads.length} records shown</small>
              </div>
              <input
                type="search"
                className="regional-heads-search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search name or mobile..."
                aria-label="Search regional heads"
              />
            </Card.Header>

            <div className="regional-heads-table-wrap">
              <Table className="regional-heads-table mb-0">
                <thead>
                  <tr>
                    <th>S.No.</th>
                    <th>Deputy Director</th>
                    <th>Mobile Number</th>
                  </tr>
                </thead>
                <tbody>
                  {loading || authLoading ? (
                    <tr>
                      <td colSpan={3} className="regional-heads-state">
                        <Spinner size="sm" animation="border" /> Loading regional heads...
                      </td>
                    </tr>
                  ) : filteredHeads.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="regional-heads-state">
                        {search ? "No matching regional heads found." : "No regional heads found."}
                      </td>
                    </tr>
                  ) : (
                    filteredHeads.map((head, index) => (
                      <tr key={`${head.direc_name || "regional-head"}-${head.mobile || index}`}>
                        <td>{index + 1}</td>
                        <td className="regional-heads-name">
                          <FaUserTie aria-hidden="true" />
                          {head.direc_name || "—"}
                        </td>
                        <td>
                          {head.mobile ? (
                            <a className="regional-heads-phone" href={`tel:${head.mobile}`}>
                              <FaPhone aria-hidden="true" />
                              {head.mobile}
                            </a>
                          ) : (
                            "—"
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </Table>
            </div>
            <Card.Footer className="regional-heads-footer">
              <span>
                Total: <strong>{heads.length}</strong>
              </span>
              <span>
                Shown: <strong>{filteredHeads.length}</strong>
              </span>
            </Card.Footer>
          </Card>
        </Container>
      </div>
    </div>
  );
};

export default OurRegionalHead;
