import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Card, Container, Spinner, Table } from "react-bootstrap";
import { FaPhone, FaSyncAlt, FaUserTie } from "react-icons/fa";
import { apiUrl } from "../../../../api";
import { useAuth } from "../../../../context/AuthContext";
import SecretaryHeader from "../SecretaryHeader";
import SecretaryLeftNav from "../SecretaryLeftNav";
import "../../director_login/OurRegionalHead.css";

const DIRECTORS_API = apiUrl("director-list/");

const getDirectors = (payload) => {
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.results)) return payload.results;
  if (Array.isArray(payload)) return payload;
  return [];
};

const OurDirector = () => {
  const { authenticatedFetch, loading: authLoading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const [directors, setDirectors] = useState([]);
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

  const fetchDirectors = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await authenticatedFetch(DIRECTORS_API, {
        method: "GET",
        headers: { Accept: "application/json" },
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || payload?.status === false) {
        throw new Error(
          payload?.message || payload?.detail || `Request failed (${response.status}).`
        );
      }
      setDirectors(getDirectors(payload));
    } catch (fetchError) {
      setError(fetchError.message || "Unable to fetch director records.");
    } finally {
      setLoading(false);
    }
  }, [authenticatedFetch]);

  useEffect(() => {
    if (!authLoading) fetchDirectors();
  }, [authLoading, fetchDirectors]);

  const toggleSidebar = () => setSidebarOpen((open) => !open);
  const filteredDirectors = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return directors;
    return directors.filter((director) =>
      [director.direc_name, director.mobile].some((value) =>
        String(value || "").toLowerCase().includes(query)
      )
    );
  }, [directors, search]);

  return (
    <div className="dashboard-container regional-heads-dashboard">
      <SecretaryLeftNav
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        isMobile={isMobile}
        isTablet={isTablet}
      />
      <div className="main-content-dash">
        <SecretaryHeader toggleSidebar={toggleSidebar} />
        <Container fluid className="dashboard-box mt-3 regional-heads-page">
          <div className="regional-heads-heading">
            <div>
              <span className="regional-heads-eyebrow">DIRECTORATE</span>
              <h1>Our Director</h1>
              <p>Director contact directory</p>
            </div>
            <button
              type="button"
              className="regional-heads-refresh"
              onClick={fetchDirectors}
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
                <span>Directors</span>
                <strong>{directors.length}</strong>
              </Card.Body>
            </Card>
          </div>

          <Card className="regional-heads-list">
            <Card.Header className="regional-heads-toolbar">
              <div>
                <span className="regional-heads-section-label">DIRECTORATE</span>
                <h2>Director List</h2>
                <small>{filteredDirectors.length} records shown</small>
              </div>
              <input
                type="search"
                className="regional-heads-search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search name or mobile..."
                aria-label="Search directors"
              />
            </Card.Header>

            <div className="regional-heads-table-wrap">
              <Table className="regional-heads-table mb-0">
                <thead>
                  <tr>
                    <th>S.No.</th>
                    <th>Director</th>
                    <th>Mobile Number</th>
                  </tr>
                </thead>
                <tbody>
                  {loading || authLoading ? (
                    <tr>
                      <td colSpan={3} className="regional-heads-state">
                        <Spinner size="sm" animation="border" /> Loading directors...
                      </td>
                    </tr>
                  ) : filteredDirectors.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="regional-heads-state">
                        {search ? "No matching directors found." : "No directors found."}
                      </td>
                    </tr>
                  ) : (
                    filteredDirectors.map((director, index) => (
                      <tr key={`${director.direc_name || "director"}-${director.mobile || index}`}>
                        <td>{index + 1}</td>
                        <td className="regional-heads-name">
                          <FaUserTie aria-hidden="true" />
                          {director.direc_name || "—"}
                        </td>
                        <td>
                          {director.mobile ? (
                            <a className="regional-heads-phone" href={`tel:${director.mobile}`}>
                              <FaPhone aria-hidden="true" />
                              {director.mobile}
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
                Total: <strong>{directors.length}</strong>
              </span>
              <span>
                Shown: <strong>{filteredDirectors.length}</strong>
              </span>
            </Card.Footer>
          </Card>
        </Container>
      </div>
    </div>
  );
};

export default OurDirector;