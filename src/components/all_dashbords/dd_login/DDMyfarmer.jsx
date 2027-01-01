import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Badge, Card, Container, Spinner, Table } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import DDLeftnav from "./DDLeftnav";
import DDTopNav from "./DDTopNav";
import { apiUrl } from "../../../api";
import "./DDMyfarmer.css";

const FARMERS_API = "administrative-farmer-list/";

const unwrapFarmers = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.results)) return payload.results;
  return [];
};

const DDMyfarmer = ({ LeftNav = DDLeftnav, TopNav = DDTopNav }) => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const [farmers, setFarmers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const navigate = useNavigate();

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

  const fetchFarmers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(apiUrl(FARMERS_API));
      const data = await res.json();
      if (!res.ok || !data?.status) throw new Error(data?.message || "Failed to fetch farmers.");
      setFarmers(unwrapFarmers(data));
    } catch (err) {
      setError(err.message || "Unable to fetch farmer records.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFarmers();
  }, [fetchFarmers]);

  const toggleSidebar = () => setSidebarOpen((p) => !p);

  const visibleFarmers = useMemo(() => {
    const query = search.trim().toLowerCase();
    return farmers.filter((f) => {
      const status = String(f.status || "").toLowerCase();
      const statusMatches = statusFilter === "all" || status === statusFilter;
      const searchMatches =
        !query ||
        [f.farmer_name, f.reg_no, f.mobile_num, f.block, f.district, f.far_id].some((v) =>
          String(v || "").toLowerCase().includes(query)
        );
      return statusMatches && searchMatches;
    });
  }, [farmers, search, statusFilter]);

  const approvedCount = farmers.filter((f) => String(f.status).toLowerCase() === "approved").length;
  const unapprovedCount = farmers.filter((f) => String(f.status).toLowerCase() === "unapproved").length;

  return (
    <div className="dashboard-container ddmyfarmer-dashboard">
      <LeftNav sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} isMobile={isMobile} isTablet={isTablet} />
      <div className="main-content-dash">
        <TopNav toggleSidebar={toggleSidebar} />
        <Container fluid className="dashboard-box mt-3 ddmyfarmer-page">
          <div className="ddmyfarmer-heading">
            <div>
              <span className="ddmyfarmer-eyebrow">FARMER MANAGEMENT</span>
              <h1>My Farmers</h1>
              <p>Administrative farmer registrations</p>
            </div>
            <button className="ddmyfarmer-refresh" onClick={fetchFarmers} disabled={loading}>
              {loading ? <Spinner size="sm" animation="border" /> : "↻"} Refresh
            </button>
          </div>

          {error && (
            <Alert variant="danger" dismissible className="ddmyfarmer-alert" onClose={() => setError(null)}>
              {error}
            </Alert>
          )}

          <div className="ddmyfarmer-summary">
            <Card className="ddmyfarmer-stat-card">
              <Card.Body>
                <span>Total Farmers</span>
                <strong>{farmers.length}</strong>
              </Card.Body>
            </Card>
            <Card className="ddmyfarmer-stat-card approved">
              <Card.Body>
                <span>Approved</span>
                <strong>{approvedCount}</strong>
              </Card.Body>
            </Card>
            <Card className="ddmyfarmer-stat-card unapproved">
              <Card.Body>
                <span>Unapproved</span>
                <strong>{unapprovedCount}</strong>
              </Card.Body>
            </Card>
          </div>

          <Card className="ddmyfarmer-list-card">
            <Card.Header className="ddmyfarmer-toolbar">
              <div>
                <span className="ddmyfarmer-section-label">FARMER REGISTRATIONS</span>
                <h2>Farmer List</h2>
                <small>{visibleFarmers.length} records shown</small>
              </div>
              <div className="ddmyfarmer-filters">
                <input
                  type="search"
                  className="ddmyfarmer-search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name, reg. no., mobile..."
                  aria-label="Search farmers"
                />
                <select
                  className="ddmyfarmer-select"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  aria-label="Filter by approval status"
                >
                  <option value="all">All Statuses</option>
                  <option value="approved">Approved</option>
                  <option value="unapproved">Unapproved</option>
                </select>
              </div>
            </Card.Header>

            <div className="ddmyfarmer-table-wrap">
              <Table className="ddmyfarmer-table mb-0">
                <thead>
                  <tr>
                    <th>S.No.</th>
                    <th>Farmer Name</th>
                    <th>Reg. No.</th>
                    <th>Farmer ID</th>
                    <th>Mobile Number</th>
                    <th>Block</th>
                    <th>District</th>
                    <th>Status</th>
                    <th>Aadhaar</th>
                    <th>Group Name</th>
                    <th>Group Reg. No.</th>
                    <th>Group Mem. No.</th>
                    <th>Address</th>
                    <th>Remark</th>
                    <th>Created By</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={15} className="ddmyfarmer-state">
                        <Spinner size="sm" animation="border" /> Loading farmer records...
                      </td>
                    </tr>
                  ) : visibleFarmers.length === 0 ? (
                    <tr>
                      <td colSpan={15} className="ddmyfarmer-state">
                        No farmer records found.
                      </td>
                    </tr>
                  ) : (
                    visibleFarmers.map((f, index) => {
                      const status = String(f.status || "unapproved").toLowerCase();
                      const isApproved = status === "approved";
                      return (
                        <tr key={f.far_id || index}>
                          <td>{index + 1}</td>
                          <td className="ddmyfarmer-name">{f.farmer_name || "—"}</td>
                          <td>{f.reg_no || "—"}</td>
                          <td>{f.far_id || "—"}</td>
                          <td>{f.mobile_num || "—"}</td>
                          <td>{f.block || "—"}</td>
                          <td>{f.district || "—"}</td>
                          <td>
                            <Badge bg="light" className={`ddmyfarmer-status ${isApproved ? "is-approved" : "is-unapproved"}`}>
                              {isApproved ? "Approved" : status === "unapproved" ? "Unapproved" : status}
                            </Badge>
                          </td>
                          <td>{f.adhar_num || "—"}</td>
                          <td>{f.grp_name || "—"}</td>
                          <td>{f.grp_reg_no || "—"}</td>
                          <td>{f.grp_mem_no || "—"}</td>
                          <td>{f.far_address || "—"}</td>
                          <td>{f.remark || "—"}</td>
                          <td>{f.created_by || "—"}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </Table>
            </div>

            <Card.Footer className="ddmyfarmer-footer">
              <span>Total: <strong>{farmers.length}</strong></span>
              <span>Approved: <strong>{approvedCount}</strong></span>
              <span>Unapproved: <strong>{unapprovedCount}</strong></span>
              <span>Shown: <strong>{visibleFarmers.length}</strong></span>
            </Card.Footer>
          </Card>
        </Container>
      </div>
    </div>
  );
};

export default DDMyfarmer;
