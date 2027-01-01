import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Badge, Card, Container, Spinner, Table } from "react-bootstrap";
import DDLeftnav from "./DDLeftnav";
import DDTopNav from "./DDTopNav";
import { apiUrl } from "../../../api";
import "./DDFishStock.css";

const FISH_STOCK_API = "administrative-farmer-fish-stock/";

const unwrapItems = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.results)) return payload.results;
  return [];
};

const DDFishStock = ({ LeftNav = DDLeftnav, TopNav = DDTopNav }) => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const [farmers, setFarmers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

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

  const fetchStock = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(apiUrl(FISH_STOCK_API));
      const data = await res.json();
      if (!res.ok || !data?.status) throw new Error(data?.message || "Failed to fetch fish stock.");
      setFarmers(unwrapItems(data));
    } catch (err) {
      setError(err.message || "Unable to fetch fish stock records.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStock();
  }, [fetchStock]);

  const toggleSidebar = () => setSidebarOpen((p) => !p);

  const stockItems = useMemo(() => {
    const rows = [];
    farmers.forEach((farmer) => {
      const stocks = Array.isArray(farmer.fish_stock) ? farmer.fish_stock : [];
      if (stocks.length === 0) {
        rows.push({ farmer, stock: null });
      } else {
        stocks.forEach((stock) => rows.push({ farmer, stock }));
      }
    });
    return rows;
  }, [farmers]);

  const visibleRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    return stockItems.filter(({ farmer, stock }) => {
      const fStatus = String(farmer.status || "").toLowerCase();
      const statusMatches = statusFilter === "all" || fStatus === statusFilter;
      const searchMatches =
        !query ||
        [
          farmer.farmer_name,
          farmer.reg_no,
          farmer.far_id,
          farmer.district,
          farmer.block,
          stock && stock.fish_name,
          stock && stock.fish_type,
        ].some((v) => String(v || "").toLowerCase().includes(query));
      return statusMatches && searchMatches;
    });
  }, [stockItems, search, statusFilter]);

  const totalStock = visibleRows.reduce((sum, { stock }) => sum + (stock ? Number(stock.fish_quan || 0) : 0), 0);
  const approvedCount = farmers.filter((f) => String(f.status).toLowerCase() === "approved").length;
  const unapprovedCount = farmers.filter((f) => String(f.status).toLowerCase() === "unapproved").length;

  return (
    <div className="dashboard-container ddfishstock-dashboard">
      <LeftNav sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} isMobile={isMobile} isTablet={isTablet} />
      <div className="main-content-dash">
        <TopNav toggleSidebar={toggleSidebar} />
        <Container fluid className="dashboard-box mt-3 ddfishstock-page">
          <div className="ddfishstock-heading">
            <div>
              <span className="ddfishstock-eyebrow">FISH STOCK MANAGEMENT</span>
              <h1>Fish Stock</h1>
              <p>Farmer-wise fish stock records</p>
            </div>
            <button className="ddfishstock-refresh" onClick={fetchStock} disabled={loading}>
              {loading ? <Spinner size="sm" animation="border" /> : "↻"} Refresh
            </button>
          </div>

          {error && (
            <Alert variant="danger" dismissible className="ddfishstock-alert" onClose={() => setError(null)}>
              {error}
            </Alert>
          )}

          <div className="ddfishstock-summary">
            <Card className="ddfishstock-stat-card">
              <Card.Body>
                <span>Total Farmers</span>
                <strong>{farmers.length}</strong>
              </Card.Body>
            </Card>
            <Card className="ddfishstock-stat-card approved">
              <Card.Body>
                <span>Approved Farmers</span>
                <strong>{approvedCount}</strong>
              </Card.Body>
            </Card>
            <Card className="ddfishstock-stat-card unapproved">
              <Card.Body>
                <span>Unapproved Farmers</span>
                <strong>{unapprovedCount}</strong>
              </Card.Body>
            </Card>
            <Card className="ddfishstock-stat-card stock">
              <Card.Body>
                <span>Total Fish Qty</span>
                <strong>{totalStock}</strong>
              </Card.Body>
            </Card>
          </div>

          <Card className="ddfishstock-list-card">
            <Card.Header className="ddfishstock-toolbar">
              <div>
                <span className="ddfishstock-section-label">FISH STOCK RECORDS</span>
                <h2>Fish Stock List</h2>
                <small>{visibleRows.length} records shown</small>
              </div>
              <div className="ddfishstock-filters">
                <input
                  type="search"
                  className="ddfishstock-search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search farmer, farm ID, fish..."
                  aria-label="Search fish stock"
                />
                <select
                  className="ddfishstock-select"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  aria-label="Filter by farmer approval status"
                >
                  <option value="all">All Statuses</option>
                  <option value="approved">Approved</option>
                  <option value="unapproved">Unapproved</option>
                </select>
              </div>
            </Card.Header>

            <div className="ddfishstock-table-wrap">
              <Table className="ddfishstock-table mb-0">
                <thead>
                  <tr>
                    <th>S.No.</th>
                    <th>Farmer Name</th>
                    <th>Farm ID</th>
                    <th>Block</th>
                    <th>District</th>
                    <th>Fish Name</th>
                    <th>Fish Type</th>
                    <th>Quantity</th>
                    <th>Weight</th>
                    <th>Entry Date</th>
                    <th>Farmer Status</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={11} className="ddfishstock-state">
                        <Spinner size="sm" animation="border" /> Loading fish stock records...
                      </td>
                    </tr>
                  ) : visibleRows.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="ddfishstock-state">
                        No fish stock records found.
                      </td>
                    </tr>
                  ) : (
                    visibleRows.map(({ farmer, stock }, index) => {
                      const fStatus = String(farmer.status || "unapproved").toLowerCase();
                      const isApproved = fStatus === "approved";
                      return (
                        <tr key={stock ? stock.id : farmer.far_id + "-" + index}>
                          <td>{index + 1}</td>
                          <td className="ddfishstock-name">{farmer.farmer_name || "—"}</td>
                          <td>{farmer.far_id || "—"}</td>
                          <td>{farmer.block || "—"}</td>
                          <td>{farmer.district || "—"}</td>
                          <td>{stock ? stock.fish_name || "—" : "—"}</td>
                          <td>{stock ? stock.fish_type || "—" : "—"}</td>
                          <td>{stock ? stock.fish_quan || "—" : "—"}</td>
                          <td>{stock ? stock.fish_weight || "—" : "—"}</td>
                          <td>{stock ? stock.entry_date || "—" : "—"}</td>
                          <td>
                            <Badge bg="light" className={`ddfishstock-status ${isApproved ? "is-approved" : "is-unapproved"}`}>
                              {isApproved ? "Approved" : "Unapproved"}
                            </Badge>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </Table>
            </div>

            <Card.Footer className="ddfishstock-footer">
              <span>Farmers: <strong>{farmers.length}</strong></span>
              <span>Stock Records: <strong>{visibleRows.length}</strong></span>
              <span>Total Qty: <strong>{totalStock}</strong></span>
            </Card.Footer>
          </Card>
        </Container>
      </div>
    </div>
  );
};

export default DDFishStock;
