import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Badge, Button, Card, Col, Container, Form, Row, Spinner, Table } from "react-bootstrap";
import {
  FaCalendarAlt, FaClipboardList, FaCloudSun, FaDownload, FaEye,
  FaFish, FaSearch, FaSyncAlt, FaThermometerHalf, FaTint
} from "react-icons/fa";
import FarmerHeader from "../FarmerHeader";
import FarmerLeftNav from "../FarmerLeftNav";
import { apiUrl } from "../../../../api";
import { useAuth } from "../../../../context/AuthContext";
import "./FarmerInspection.css";

const unwrap = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.results)) return payload.results;
  return [];
};

const valueOrDash = (value) => value === null || value === undefined || value === "" ? "—" : value;

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

const FarmerInspection = () => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [selectedRecord, setSelectedRecord] = useState(null);
  const { authenticatedFetch } = useAuth();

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

  const fetchInspections = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await authenticatedFetch(apiUrl("farmer/inspector-inspections/"), {
        method: "GET",
        credentials: "include",
        cache: "no-store",
        headers: { Accept: "application/json" }
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || payload?.success === false) {
        throw new Error(payload?.message || `Unable to fetch inspections (${response.status}).`);
      }
      setRecords(unwrap(payload));
    } catch (err) {
      setError(err.message || "Unable to load inspection records.");
      setRecords([]);
    } finally {
      setLoading(false);
    }
  }, [authenticatedFetch]);

  useEffect(() => {
    fetchInspections();
  }, [fetchInspections]);

  const filteredRecords = useMemo(() => {
    const query = search.trim().toLowerCase();
    return records.filter((record) => {
      const matchesQuery = !query || [
        record.farmer_name, record.far_id, record.created_by, record.updated_by,
        record.sunlight, record.ins_date
      ].filter(Boolean).join(" ").toLowerCase().includes(query);
      const matchesDate = !dateFilter || record.ins_date === dateFilter;
      return matchesQuery && matchesDate;
    });
  }, [records, search, dateFilter]);

  const latestRecord = useMemo(() => {
    return [...records].sort((a, b) => new Date(b.ins_date || b.created_at) - new Date(a.ins_date || a.created_at))[0];
  }, [records]);

  const exportCsv = () => {
    const columns = [
      ["S.no", (_, index) => index + 1],
      ["Inspection Date", r => r.ins_date],
      ["Farmer Name", r => r.farmer_name],
      ["Farmer ID", r => r.far_id],
      ["Temperature", r => r.temperature],
      ["pH of Water", r => r.phwater],
      ["Dissolved Oxygen", r => r.diss_oxygen],
      ["Dissolved CO2", r => r.diss_co2],
      ["Sunlight", r => r.sunlight],
      ["Ammonia", r => r.ammonia],
      ["Nitrate", r => r.nitrate],
      ["Dissolved Solids", r => r.diss_solids],
      ["Created By", r => r.created_by]
    ];
    const rows = [
      columns.map(c => c[0]),
      ...filteredRecords.map((record, index) => columns.map((column, colIndex) => {
        const raw = colIndex === 0 ? column[1](record, index) : column[1](record);
        return `"${String(raw ?? "").replace(/"/g, '""')}"`;
      }))
    ];
    const csv = rows.map(row => row.join(",")).join("\r\n");
    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "farmer-inspection-history.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const toggleSidebar = () => setSidebarOpen(v => !v);

  return (
    <div className="dashboard-container farmer-inspection-page">
      <FarmerLeftNav
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        isMobile={isMobile}
        isTablet={isTablet}
      />
      <div className="main-content-dash farmer-inspection-main">
        <FarmerHeader toggleSidebar={toggleSidebar} />
        <Container fluid className="dashboard-box fi-content">
          <div className="fi-heading">
            <div>
              <span className="fi-eyebrow">FARMER PORTAL</span>
              <h1>Inspection History</h1>
              <p>Review fish farm and hatchery inspection observations recorded by the inspector.</p>
            </div>
            <div className="fi-heading-actions">
              <Button className="fi-outline-btn" onClick={exportCsv} disabled={!filteredRecords.length}>
                <FaDownload /> Export
              </Button>
              <Button className="fi-refresh-btn" onClick={fetchInspections} disabled={loading} title="Refresh records">
                <FaSyncAlt />
              </Button>
            </div>
          </div>

          {error && <Alert variant="danger" dismissible onClose={() => setError("")} className="fi-alert">{error}</Alert>}

          <Row className="g-3 fi-stats">
            <Col xs={6} xl={3}>
              <div className="fi-stat-card">
                <span className="fi-stat-icon fi-blue"><FaClipboardList /></span>
                <div><small>Total Inspections</small><strong>{records.length}</strong></div>
              </div>
            </Col>
            <Col xs={6} xl={3}>
              <div className="fi-stat-card">
                <span className="fi-stat-icon fi-teal"><FaCalendarAlt /></span>
                <div><small>Latest Inspection</small><strong className="fi-stat-date">{latestRecord ? formatDate(latestRecord.ins_date) : "—"}</strong></div>
              </div>
            </Col>
            <Col xs={6} xl={3}>
              <div className="fi-stat-card">
                <span className="fi-stat-icon fi-purple"><FaThermometerHalf /></span>
                <div><small>Latest Temperature</small><strong>{latestRecord ? `${valueOrDash(latestRecord.temperature)} °C` : "—"}</strong></div>
              </div>
            </Col>
            <Col xs={6} xl={3}>
              <div className="fi-stat-card">
                <span className="fi-stat-icon fi-green"><FaTint /></span>
                <div><small>Latest pH Level</small><strong>{latestRecord ? valueOrDash(latestRecord.phwater) : "—"}</strong></div>
              </div>
            </Col>
          </Row>

          <Card className="fi-panel">
            <Card.Body>
              <div className="fi-toolbar">
                <div>
                  <h2>Inspection Records</h2>
                  <p>Water quality and farm condition readings</p>
                </div>
                <div className="fi-filters">
                  <div className="fi-search">
                    <FaSearch />
                    <Form.Control
                      value={search}
                      onChange={e => setSearch(e.target.value)}
                      placeholder="Search inspection, date, inspector..."
                      aria-label="Search inspections"
                    />
                  </div>
                  <Form.Control
                    type="date"
                    value={dateFilter}
                    onChange={e => setDateFilter(e.target.value)}
                    aria-label="Filter by inspection date"
                    className="fi-date-filter"
                  />
                  {(search || dateFilter) && (
                    <Button className="fi-clear-btn" onClick={() => { setSearch(""); setDateFilter(""); }}>Clear</Button>
                  )}
                </div>
              </div>

              {loading ? (
                <div className="fi-loading"><Spinner animation="border" size="sm" /> Loading inspection records...</div>
              ) : filteredRecords.length === 0 ? (
                <div className="fi-empty">
                  <span><FaFish /></span>
                  <h3>{records.length ? "No matching inspections" : "No inspection records yet"}</h3>
                  <p>{records.length ? "Try changing the search text or date filter." : "Inspection records submitted by your inspector will appear here."}</p>
                </div>
              ) : (
                <div className="fi-table-wrap">
                  <Table responsive className="fi-table align-middle">
                    <thead>
                      <tr>
                        <th>S.no</th><th>Inspection Date</th><th>Temperature</th><th>pH of Water</th>
                        <th>Oxygen Level</th><th>CO₂ Level</th><th>Sunlight</th><th>Ammonia</th>
                        <th>Nitrate</th><th>Dissolved Solids</th><th>Inspector</th><th>Details</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredRecords.map((record, index) => (
                        <tr key={record.id}>
                          <td className="fi-sno">{index + 1}</td>
                          <td className="fi-date">{formatDate(record.ins_date)}</td>
                          <td><Badge className="fi-value-badge fi-badge-blue">{valueOrDash(record.temperature)} °C</Badge></td>
                          <td><Badge className="fi-value-badge fi-badge-violet">{valueOrDash(record.phwater)}</Badge></td>
                          <td><Badge className="fi-value-badge fi-badge-teal">{valueOrDash(record.diss_oxygen)}</Badge></td>
                          <td><Badge className="fi-value-badge fi-badge-cyan">{valueOrDash(record.diss_co2)}</Badge></td>
                          <td><Badge className={`fi-value-badge ${String(record.sunlight || "").toLowerCase() === "high" ? "fi-badge-amber" : String(record.sunlight || "").toLowerCase() === "low" ? "fi-badge-slate" : "fi-badge-green"}`}>{valueOrDash(record.sunlight)}</Badge></td>
                          <td><Badge className="fi-value-badge fi-badge-orange">{valueOrDash(record.ammonia)}</Badge></td>
                          <td><Badge className="fi-value-badge fi-badge-indigo">{valueOrDash(record.nitrate)}</Badge></td>
                          <td><Badge className="fi-value-badge fi-badge-slate">{valueOrDash(record.diss_solids)}</Badge></td>
                          <td><span className="fi-inspector-name">{valueOrDash(record.updated_by || record.created_by)}</span></td>
                          <td><Button size="sm" className="fi-view-btn" onClick={() => setSelectedRecord(record)}><FaEye /> View</Button></td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </div>
              )}
              <div className="fi-table-footer">
                <span>Showing <strong>{filteredRecords.length}</strong> of <strong>{records.length}</strong> records</span>
                <span>Source: Inspector inspection records</span>
              </div>
            </Card.Body>
          </Card>
        </Container>
      </div>

      {selectedRecord && (
        <div className="fi-detail-overlay" role="presentation" onClick={() => setSelectedRecord(null)}>
          <section className="fi-detail-drawer" role="dialog" aria-modal="true" aria-label="Inspection details" onClick={e => e.stopPropagation()}>
            <div className="fi-drawer-head">
              <div><span className="fi-eyebrow">INSPECTION REPORT</span><h2>Inspection Details</h2><p>{formatDate(selectedRecord.ins_date)} · {valueOrDash(selectedRecord.far_id)}</p></div>
              <button type="button" onClick={() => setSelectedRecord(null)} aria-label="Close details">×</button>
            </div>
            <div className="fi-drawer-farmer"><span><FaFish /></span><div><small>Farmer</small><strong>{valueOrDash(selectedRecord.farmer_name)}</strong></div></div>
            <div className="fi-detail-grid">
              {[
                ["Temperature", `${valueOrDash(selectedRecord.temperature)} °C`],
                ["pH of Water", valueOrDash(selectedRecord.phwater)],
                ["Dissolved Oxygen", valueOrDash(selectedRecord.diss_oxygen)],
                ["Dissolved CO₂", valueOrDash(selectedRecord.diss_co2)],
                ["Sunlight", valueOrDash(selectedRecord.sunlight)],
                ["Ammonia", valueOrDash(selectedRecord.ammonia)],
                ["Nitrate", valueOrDash(selectedRecord.nitrate)],
                ["Dissolved Solids", valueOrDash(selectedRecord.diss_solids)]
              ].map(([label, value]) => <div key={label}><small>{label}</small><strong>{value}</strong></div>)}
            </div>
            <div className="fi-drawer-meta">
              <div><small>Created By</small><strong>{valueOrDash(selectedRecord.created_by)}</strong></div>
              <div><small>Updated By</small><strong>{valueOrDash(selectedRecord.updated_by)}</strong></div>
              <div><small>Created At</small><strong>{formatDate(selectedRecord.created_at)}</strong></div>
              <div><small>Updated At</small><strong>{formatDate(selectedRecord.updated_at)}</strong></div>
            </div>
            <Button className="fi-drawer-close" onClick={() => setSelectedRecord(null)}>Close Details</Button>
          </section>
        </div>
      )}
    </div>
  );
};

export default FarmerInspection;
