import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert, Badge, Button, Card, Col, Container, Form, Row, Spinner, Table
} from "react-bootstrap";
import {
  FaFish, FaRedoAlt, FaSearch, FaWeightHanging, FaUsers,
  FaLayerGroup, FaCalendarAlt, FaChevronDown, FaChevronUp,
  FaFileAlt, FaChartPie
} from "react-icons/fa";
import ADLeftNav from "../ADLeftNav";
import AdHeader from "../AdHeader";
import { useAuth } from "../../../../context/AuthContext";
import { apiUrl } from "../../../../api";
import "./FishStock.css";

const FISH_STOCK_API = apiUrl("district/farmer-fish-stock/");

const unwrapFarmers = payload => {
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.results)) return payload.results;
  if (Array.isArray(payload)) return payload;
  return [];
};

const formatDate = value => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

const formatNumber = value => Number(value || 0).toLocaleString("en-IN", {
  maximumFractionDigits: 2
});

const FishStock = () => {
  const { user, authenticatedFetch, loading: authLoading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const [farmers, setFarmers] = useState([]);
  const [district, setDistrict] = useState("");
  const [apiCount, setApiCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [blockFilter, setBlockFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [fishFilter, setFishFilter] = useState("all");
  const [expandedFarmers, setExpandedFarmers] = useState([]);
  const [sortOrder, setSortOrder] = useState("newest");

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

  const fetchFishStock = useCallback(async (isRefresh = false) => {
    isRefresh ? setRefreshing(true) : setLoading(true);
    setError("");
    try {
      if (typeof authenticatedFetch !== "function") {
        throw new Error("Authentication is not ready. Please sign in again.");
      }
      const separator = FISH_STOCK_API.includes("?") ? "&" : "?";
      const response = await authenticatedFetch(`${FISH_STOCK_API}${separator}_=${Date.now()}`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
        headers: { Accept: "application/json", "Cache-Control": "no-cache" }
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || payload?.status === false || payload?.success === false) {
        throw new Error(payload?.message || payload?.detail || `Unable to fetch fish stock (${response.status}).`);
      }
      setFarmers(unwrapFarmers(payload));
      setDistrict(payload?.district || "");
      setApiCount(payload?.count ?? unwrapFarmers(payload).length);
    } catch (err) {
      setFarmers([]);
      setDistrict("");
      setApiCount(0);
      setError(err.message || "Unable to fetch district fish stock.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [authenticatedFetch]);

  useEffect(() => {
    if (!authLoading) fetchFishStock();
  }, [authLoading, user?.id, fetchFishStock]);

  const blocks = useMemo(
    () => [...new Set(farmers.map(f => f.block).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    [farmers]
  );
  const statuses = useMemo(
    () => [...new Set(farmers.map(f => String(f.status || "").toLowerCase()).filter(Boolean))].sort(),
    [farmers]
  );
  const fishNames = useMemo(
    () => [...new Set(farmers.flatMap(f => (f.fish_stock || []).map(s => s.fish_name).filter(Boolean)))].sort((a, b) => a.localeCompare(b)),
    [farmers]
  );

  const filteredFarmers = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = farmers.filter(farmer => {
      const stocks = Array.isArray(farmer.fish_stock) ? farmer.fish_stock : [];
      const matchesSearch = !q || [
        farmer.farmer_name, farmer.far_id, farmer.reg_no, farmer.mobile_num,
        farmer.block, farmer.district, farmer.grp_name, farmer.status,
        ...stocks.flatMap(s => [s.fish_name, s.fish_type, s.entry_date])
      ].some(value => String(value || "").toLowerCase().includes(q));
      const matchesBlock = blockFilter === "all" || farmer.block === blockFilter;
      const matchesStatus = statusFilter === "all" || String(farmer.status || "").toLowerCase() === statusFilter;
      const matchesFish = fishFilter === "all" || stocks.some(s => s.fish_name === fishFilter);
      return matchesSearch && matchesBlock && matchesStatus && matchesFish;
    });
    return filtered.sort((a, b) => {
      const aDate = new Date(a.updated_at || a.created_at || 0).getTime();
      const bDate = new Date(b.updated_at || b.created_at || 0).getTime();
      return sortOrder === "oldest" ? aDate - bDate : bDate - aDate;
    });
  }, [farmers, search, blockFilter, statusFilter, fishFilter, sortOrder]);

  const totals = useMemo(() => {
    const allStocks = farmers.flatMap(f => Array.isArray(f.fish_stock) ? f.fish_stock : []);
    return {
      farmers: farmers.length,
      entries: allStocks.length,
      quantity: allStocks.reduce((sum, s) => sum + Number(s.fish_quan || 0), 0),
      weight: allStocks.reduce((sum, s) => sum + Number(s.fish_weight || 0), 0)
    };
  }, [farmers]);

  const toggleFarmer = id => {
    setExpandedFarmers(current => current.includes(id)
      ? current.filter(value => value !== id)
      : [...current, id]);
  };

  const expandAll = () => {
    setExpandedFarmers(current => current.length === filteredFarmers.length
      ? []
      : filteredFarmers.map(f => f.id));
  };

  const statusBadge = status => {
    const value = String(status || "unknown").toLowerCase();
    const variant = value === "approved" ? "success" : value === "pending" ? "warning" :
      ["rejected", "not_approved", "not approved"].includes(value) ? "danger" : "secondary";
    return <Badge bg={variant} className={`fish-stock-status ${value}`}>{value.replaceAll("_", " ")}</Badge>;
  };

  const toggleSidebar = () => setSidebarOpen(value => !value);

  return (
    <div className="dashboard-container ad-fish-stock-dashboard">
      <ADLeftNav
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        isMobile={isMobile}
        isTablet={isTablet}
      />
      <div className="main-content-dash">
        <AdHeader toggleSidebar={toggleSidebar} />
        <Container fluid className="dashboard-box mt-3 ad-fish-stock-page">
          <div className="fish-stock-hero">
            <div className="fish-stock-hero-icon"><FaFish /></div>
            <div className="fish-stock-hero-copy">
              <h1>FISH STOCK OVERVIEW</h1>
              <p>Monitor farmer-wise fish stock entries, quantities and recorded weights.</p>
            </div>
            <div className="fish-stock-district">
              <small>District</small>
              <strong>{district || "—"}</strong>
            </div>
            <Button className="fish-stock-refresh" onClick={() => fetchFishStock(true)} disabled={loading || refreshing}>
              {refreshing ? <Spinner size="sm" animation="border" /> : <FaRedoAlt />} Refresh
            </Button>
          </div>

          {error && <Alert variant="danger" dismissible className="fish-stock-alert" onClose={() => setError("")}>{error}</Alert>}

          <Row className="g-3 fish-stock-summary">
            <Col sm={6} xl={3}>
              <Card className="fish-stock-stat"><Card.Body>
                <div><span>Farmers</span><strong>{totals.farmers}</strong><small>Farmers returned by API</small></div>
                <i className="blue"><FaUsers /></i>
              </Card.Body></Card>
            </Col>
            <Col sm={6} xl={3}>
              <Card className="fish-stock-stat"><Card.Body>
                <div><span>Stock Entries</span><strong>{totals.entries}</strong><small>Fish stock records</small></div>
                <i className="teal"><FaLayerGroup /></i>
              </Card.Body></Card>
            </Col>
            <Col sm={6} xl={3}>
              <Card className="fish-stock-stat"><Card.Body>
                <div><span>Total Fish Quantity</span><strong>{formatNumber(totals.quantity)}</strong><small>Combined quantity</small></div>
                <i className="gold"><FaFish /></i>
              </Card.Body></Card>
            </Col>
            <Col sm={6} xl={3}>
              <Card className="fish-stock-stat"><Card.Body>
                <div><span>Total Recorded Weight</span><strong>{formatNumber(totals.weight)} <small>kg</small></strong><small>Combined stock weight</small></div>
                <i className="purple"><FaWeightHanging /></i>
              </Card.Body></Card>
            </Col>
          </Row>

          <Card className="fish-stock-register">
            <Card.Header className="fish-stock-register-head">
              <div>
                <span className="fish-stock-kicker">DISTRICT REGISTER</span>
                <h2>Farmer Fish Stock Records</h2>
                <small>{filteredFarmers.length} farmers shown · {apiCount} returned by API</small>
              </div>
              <div className="fish-stock-tools">
                <div className="fish-stock-search">
                  <FaSearch />
                  <Form.Control value={search} onChange={e => setSearch(e.target.value)} placeholder="Search farmer, ID, mobile, fish..." />
                </div>
                <Button variant="outline-secondary" size="sm" onClick={expandAll} disabled={!filteredFarmers.length}>
                  {expandedFarmers.length === filteredFarmers.length ? <FaChevronUp /> : <FaChevronDown />}
                  {expandedFarmers.length === filteredFarmers.length ? "Collapse all" : "Expand all"}
                </Button>
              </div>
            </Card.Header>

            <div className="fish-stock-filterbar">
              <div className="fish-stock-filter">
                <label>Block</label>
                <Form.Select value={blockFilter} onChange={e => setBlockFilter(e.target.value)}>
                  <option value="all">All Blocks</option>
                  {blocks.map(block => <option key={block} value={block}>{block}</option>)}
                </Form.Select>
              </div>
              <div className="fish-stock-filter">
                <label>Farmer Status</label>
                <Form.Select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                  <option value="all">All Statuses</option>
                  {statuses.map(status => <option key={status} value={status}>{status.replaceAll("_", " ")}</option>)}
                </Form.Select>
              </div>
              <div className="fish-stock-filter">
                <label>Fish Name</label>
                <Form.Select value={fishFilter} onChange={e => setFishFilter(e.target.value)}>
                  <option value="all">All Fish</option>
                  {fishNames.map(name => <option key={name} value={name}>{name}</option>)}
                </Form.Select>
              </div>
              <div className="fish-stock-filter">
                <label>Sort by</label>
                <Form.Select value={sortOrder} onChange={e => setSortOrder(e.target.value)}>
                  <option value="newest">Recently Updated</option>
                  <option value="oldest">Oldest Updated</option>
                </Form.Select>
              </div>
              <Button size="sm" variant="link" className="fish-stock-clear" onClick={() => {
                setSearch(""); setBlockFilter("all"); setStatusFilter("all"); setFishFilter("all"); setSortOrder("newest");
              }}>Clear filters</Button>
            </div>

            <div className="fish-stock-table-wrap">
              <Table responsive={false} className="fish-stock-table mb-0">
                <thead>
                  <tr>
                    <th className="fish-stock-expand-col"></th>
                    <th>S.No.</th>
                    <th>Farmer Name</th>
                    <th>Farmer ID</th>
                    <th>Registration No.</th>
                    <th>Mobile</th>
                    <th>Block</th>
                    <th>Fish Entries</th>
                    <th>Status</th>
                    <th>Last Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {loading || authLoading ? (
                    <tr><td colSpan={10} className="fish-stock-state"><Spinner size="sm" animation="border" /> Fetching district fish stock...</td></tr>
                  ) : filteredFarmers.length === 0 ? (
                    <tr><td colSpan={10} className="fish-stock-state">No farmer fish stock records match your filters.</td></tr>
                  ) : filteredFarmers.map((farmer, index) => {
                    const stocks = Array.isArray(farmer.fish_stock) ? farmer.fish_stock : [];
                    const expanded = expandedFarmers.includes(farmer.id);
                    return (
                      <React.Fragment key={farmer.id}>
                        <tr className={expanded ? "farmer-row expanded" : "farmer-row"}>
                          <td>
                            <button type="button" className="fish-stock-expand" onClick={() => toggleFarmer(farmer.id)} aria-label={expanded ? "Collapse fish records" : "Expand fish records"}>
                              {expanded ? <FaChevronUp /> : <FaChevronDown />}
                            </button>
                          </td>
                          <td>{index + 1}</td>
                          <td><strong className="fish-stock-farmer-name">{farmer.farmer_name || "—"}</strong></td>
                          <td><strong className="fish-stock-farmer-id">{farmer.far_id || "—"}</strong></td>
                          <td>{farmer.reg_no || "—"}</td>
                          <td>{farmer.mobile_num || "—"}</td>
                          <td>{farmer.block || "—"}</td>
                          <td><span className="fish-stock-entry-count">{stocks.length}</span></td>
                          <td>{statusBadge(farmer.status)}</td>
                          <td>{formatDate(farmer.updated_at || farmer.created_at)}</td>
                        </tr>
                        {expanded && (
                          <tr className="fish-stock-detail-row">
                            <td colSpan={10}>
                              <div className="fish-stock-detail">
                                <div className="fish-stock-detail-top">
                                  <div><span>Farmer</span><strong>{farmer.farmer_name || "—"}</strong></div>
                                  <div><span>District</span><strong>{farmer.district || district || "—"}</strong></div>
                                  <div><span>Group Name</span><strong>{farmer.grp_name || "—"}</strong></div>
                                  <div><span>Group Registration</span><strong>{farmer.grp_reg_no || "—"}</strong></div>
                                  <div><span>Group Members</span><strong>{farmer.grp_mem_no || "—"}</strong></div>
                                </div>
                                <div className="fish-stock-detail-title"><FaFish /> Fish stock entries <span>{stocks.length} records</span></div>
                                {stocks.length ? (
                                  <div className="fish-stock-nested-wrap">
                                    <Table className="fish-stock-nested-table mb-0">
                                      <thead><tr><th>Entry ID</th><th>Fish Name</th><th>Fish Type</th><th>Quantity</th><th>Weight (Kg)</th><th>Entry Date</th><th>Created By</th><th>Updated By</th></tr></thead>
                                      <tbody>{stocks.map(stock => (
                                        <tr key={stock.id}>
                                          <td>#{stock.id}</td>
                                          <td><strong>{stock.fish_name || "—"}</strong></td>
                                          <td>{stock.fish_type || "—"}</td>
                                          <td>{formatNumber(stock.fish_quan)}</td>
                                          <td>{formatNumber(stock.fish_weight)}</td>
                                          <td>{formatDate(stock.entry_date)}</td>
                                          <td>{stock.created_by || "—"}</td>
                                          <td>{stock.updated_by || "—"}</td>
                                        </tr>
                                      ))}</tbody>
                                    </Table>
                                  </div>
                                ) : <div className="fish-stock-no-entries">No fish stock entries recorded for this farmer.</div>}
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </Table>
            </div>
            <Card.Footer className="fish-stock-footer">
              <span><FaCalendarAlt /> Data is fetched from the district fish stock API.</span>
              <span><FaFileAlt /> Farmer and stock details are shown from the returned records.</span>
            </Card.Footer>
          </Card>
        </Container>
      </div>
    </div>
  );
};

export default FishStock;
