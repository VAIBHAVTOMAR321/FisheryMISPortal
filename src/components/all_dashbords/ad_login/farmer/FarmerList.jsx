import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Badge, Button, Card, Container, Form, Spinner, Table } from "react-bootstrap";
import { FaRedoAlt, FaSearch, FaUsers } from "react-icons/fa";
import ADLeftNav from "../ADLeftNav";
import AdHeader from "../AdHeader";
import { useAuth } from "../../../../context/AuthContext";
import { apiUrl } from "../../../../api";
import "./FarmerList.css";

const FARMERS_API = apiUrl("farmers-district-list/");

const FarmerList = () => {
  const { user, authenticatedFetch, loading: authLoading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const [farmers, setFarmers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [blockFilter, setBlockFilter] = useState("all");

  useEffect(() => {
    const resize = () => {
      const width = window.innerWidth;
      setIsMobile(width < 768);
      setIsTablet(width >= 768 && width < 1024);
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  const fetchFarmers = useCallback(async (refresh = false) => {
    if (typeof authenticatedFetch !== "function") return;
    refresh ? setRefreshing(true) : setLoading(true);
    setError("");
    try {
      const url = `${FARMERS_API}${FARMERS_API.includes("?") ? "&" : "?"}_refresh=${Date.now()}`;
      const response = await authenticatedFetch(url, {
        method: "GET", credentials: "include", cache: "no-store",
        headers: { Accept: "application/json", "Cache-Control": "no-cache" },
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result?.detail || result?.message || `Unable to fetch farmers (${response.status}).`);
      const list = Array.isArray(result) ? result : Array.isArray(result?.data) ? result.data : Array.isArray(result?.results) ? result.results : [];
      setFarmers(list);
    } catch (err) {
      setError(err.message || "Unable to load farmer list.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [authenticatedFetch]);

  useEffect(() => {
    if (!authLoading) fetchFarmers();
  }, [authLoading, fetchFarmers, user?.id]);

  const blocks = useMemo(() => [...new Set(farmers.map(f => f.block).filter(Boolean))].sort((a,b) => a.localeCompare(b)), [farmers]);
  const filteredFarmers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return farmers.filter(f => {
      const searchMatch = !q || [f.farmer_name, f.reg_no, f.mobile_num, f.block, f.district]
        .some(v => String(v ?? "").toLowerCase().includes(q));
      return searchMatch &&
        (statusFilter === "all" || String(f.status ?? "").toLowerCase() === statusFilter) &&
        (blockFilter === "all" || f.block === blockFilter);
    });
  }, [farmers, search, statusFilter, blockFilter]);

  const counts = useMemo(() => ({
    total: farmers.length,
    approved: farmers.filter(f => String(f.status).toLowerCase() === "approved").length,
    unapproved: farmers.filter(f => String(f.status).toLowerCase() === "unapproved").length,
  }), [farmers]);

  return (
    <div className="dashboard-container farmer-dashboard">
      <ADLeftNav sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} isMobile={isMobile} isTablet={isTablet} />
      <div className="main-content-dash">
        <AdHeader toggleSidebar={() => setSidebarOpen(v => !v)} />
        <Container fluid className="dashboard-box farmer-page">
          <div className="farmer-page-heading">
            <div><span className="farmer-eyebrow">FISHERIES MANAGEMENT</span><h1>Farmer List</h1><p>District farmer and society registration records</p></div>
            <Button variant="outline-primary" size="sm" className="farmer-refresh-btn" onClick={() => fetchFarmers(true)} disabled={loading || refreshing}>
              {refreshing ? <Spinner size="sm" animation="border" /> : <FaRedoAlt />} Refresh
            </Button>
          </div>
          {error && <Alert variant="danger" dismissible onClose={() => setError("")} className="farmer-alert">{error}</Alert>}

          <div className="farmer-summary-grid">
            <Card className="farmer-summary-card"><Card.Body><span>Total Farmers</span><strong>{counts.total}</strong></Card.Body></Card>
            <Card className="farmer-summary-card"><Card.Body><span>Approved</span><strong className="farmer-approved-count">{counts.approved}</strong></Card.Body></Card>
            <Card className="farmer-summary-card"><Card.Body><span>Unapproved</span><strong className="farmer-unapproved-count">{counts.unapproved}</strong></Card.Body></Card>
          </div>

          <Card className="farmer-table-card">
            <Card.Header className="farmer-table-toolbar">
              <div className="farmer-table-title"><FaUsers /><div><h2>Registered Farmers</h2><small>{filteredFarmers.length} of {farmers.length} records</small></div></div>
              <div className="farmer-filters">
                <div className="farmer-search-wrap"><FaSearch /><Form.Control type="search" placeholder="Search name, reg. no., mobile..." value={search} onChange={e => setSearch(e.target.value)} /></div>
                <Form.Select value={blockFilter} onChange={e => setBlockFilter(e.target.value)} aria-label="Filter by block">
                  <option value="all">All Blocks</option>{blocks.map(block => <option key={block} value={block}>{block}</option>)}
                </Form.Select>
                <Form.Select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} aria-label="Filter by status">
                  <option value="all">All Statuses</option><option value="approved">Approved</option><option value="unapproved">Unapproved</option>
                </Form.Select>
              </div>
            </Card.Header>
            <div className="farmer-table-scroll">
              <Table className="farmer-table mb-0" responsive={false}>
                <thead><tr><th className="farmer-sno">S.No.</th><th>Society / Farmer Name</th><th>Reg. No.</th><th>Mobile No.</th><th>Block</th><th>Status</th></tr></thead>
                <tbody>
                  {loading ? <tr><td colSpan={6} className="farmer-state-cell"><Spinner size="sm" animation="border" /> Loading farmer records...</td></tr>
                    : filteredFarmers.length === 0 ? <tr><td colSpan={6} className="farmer-state-cell">No farmer records found for the selected filters.</td></tr>
                    : filteredFarmers.map((farmer, index) => {
                      const status = String(farmer.status || "unknown").toLowerCase();
                      return <tr key={farmer.id}>
                        <td className="farmer-sno">{index + 1}</td>
                        <td className="farmer-name">{farmer.farmer_name || "—"}</td>
                        <td>{farmer.reg_no || "—"}</td><td className="farmer-mobile">{farmer.mobile_num || "—"}</td>
                        <td>{farmer.block || "—"}</td>
                        <td><Badge className={`farmer-status farmer-status-${status.replace(/[^a-z0-9-]/g, "")}`}>{status === "unknown" ? "Unknown" : status.charAt(0).toUpperCase() + status.slice(1)}</Badge></td>
                      </tr>;
                    })}
                </tbody>
              </Table>
            </div>
            <Card.Footer className="farmer-table-footer"><span>Showing {filteredFarmers.length} farmer(s)</span><span>District: {farmers[0]?.district || "—"}</span></Card.Footer>
          </Card>
        </Container>
      </div>
    </div>
  );
};

export default FarmerList;
