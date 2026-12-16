import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Container, Row, Col, Card, Spinner, Alert, Form } from "react-bootstrap";
import { FaSyncAlt, FaClipboardList, FaBullseye, FaWallet, FaChartLine, FaMapMarkerAlt, FaLayerGroup, FaCalendarAlt, FaSearch, FaCheckCircle, FaHourglassHalf } from "react-icons/fa";
import InspectorLeftNav from "../InspectorLeftNav";
import InspectorHeader from "../InspectorHeader";
import { apiUrl } from "../../../../api";
import { useAuth } from "../../../../context/AuthContext";
import "./BudgetTargetStats.css";

const num = v => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
const fmt = v => new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(v || 0);
const first = list => Array.isArray(list) ? num(list[0]) : 0;

export default function BudgetTargetStats() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const { authenticatedFetch } = useAuth();

  useEffect(() => {
    const resize = () => { const w = window.innerWidth; setIsMobile(w < 768); setIsTablet(w >= 768 && w < 1024); };
    resize(); window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  const fetchStats = useCallback(async (refresh = false) => {
    refresh ? setRefreshing(true) : setLoading(true);
    setError("");
    try {
      const res = await authenticatedFetch(apiUrl("inspector/block-allotment/"), {
        method: "GET", credentials: "include", cache: "no-store", headers: { Accept: "application/json" }
      });
      if (!res.ok) throw new Error(`Unable to fetch allotment statistics (${res.status}).`);
      const json = await res.json();
      if (!json?.status) throw new Error(json?.message || "Unable to fetch statistics.");
      setRecords(Array.isArray(json.data) ? json.data : []);
    } catch (e) { setError(e.message || "Unable to load statistics."); }
    finally { setLoading(false); setRefreshing(false); }
  }, [authenticatedFetch]);

  useEffect(() => { fetchStats(); }, [fetchStats]);

  const stats = useMemo(() => {
    const physical = records.reduce((s, r) => s + num(r.allot_physical_target), 0);
    const achieved = records.reduce((s, r) => s + first(r.achievement_list), 0);
    const financial = records.reduce((s, r) => s + num(r.allot_financial_target), 0);
    const expenditure = records.reduce((s, r) => s + first(r.expenditure_list), 0);
    return {
      count: records.length,
      blocks: new Set(records.map(r => r.block).filter(Boolean)).size,
      physical, achieved, physicalBalance: Math.max(physical - achieved, 0),
      financial, expenditure, financialBalance: Math.max(financial - expenditure, 0),
      physicalRate: physical > 0 ? Math.min(achieved / physical * 100, 100) : 0,
      financialRate: financial > 0 ? Math.min(expenditure / financial * 100, 100) : 0
    };
  }, [records]);

  const blockStats = useMemo(() => {
    const groups = {};
    records.forEach(r => {
      const key = r.block || "Unspecified";
      if (!groups[key]) groups[key] = { block: key, count: 0, physical: 0, achieved: 0, financial: 0, expenditure: 0 };
      const g = groups[key]; g.count++; g.physical += num(r.allot_physical_target);
      g.achieved += first(r.achievement_list); g.financial += num(r.allot_financial_target);
      g.expenditure += first(r.expenditure_list);
    });
    return Object.values(groups).sort((a,b) => a.block.localeCompare(b.block));
  }, [records]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter(r => [r.block,r.district,r.financial_year,r.month,r.scheme_name,r.scheme_type,r.component_name,r.status,r.scheme_id,r.component_id].filter(Boolean).join(" ").toLowerCase().includes(q));
  }, [records, search]);

  const toggleSidebar = () => setSidebarOpen(v => !v);
  const statCard = (title, value, subtitle, icon, color) => (
    <Card className={`bts-stat-card bts-${color}`}><Card.Body>
      <div className="bts-stat-icon">{icon}</div><small>{title}</small><strong>{fmt(value)}</strong><span>{subtitle}</span>
    </Card.Body></Card>
  );

  return <div className="dashboard-container budget-stats-page">
    <InspectorLeftNav sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} isMobile={isMobile} isTablet={isTablet} />
    <div className="main-content-dash budget-stats-main">
      <InspectorHeader toggleSidebar={toggleSidebar} />
      <Container fluid className="dashboard-box budget-stats-content">
        <div className="bts-heading">
          <div><span className="bts-eyebrow">INSPECTOR PANEL · ANALYTICS</span><h1>Budget &amp; Target Statistics</h1><p>Overview of block allotments, physical achievement and financial expenditure.</p></div>
          <button type="button" className="bts-refresh" onClick={() => fetchStats(true)} disabled={loading || refreshing}><FaSyncAlt className={refreshing ? "bts-spin" : ""} /> {refreshing ? "Refreshing" : "Refresh"}</button>
        </div>
        {error && <Alert variant="danger" className="bts-alert">{error}</Alert>}
        {loading ? <div className="bts-loading"><Spinner animation="border" size="sm" /> Fetching budget and target statistics...</div> : <>
          <div className="bts-context-strip">
            <span><FaLayerGroup /> {stats.count} allotment records</span><span><FaMapMarkerAlt /> {stats.blocks} blocks covered</span>
            <span><FaCalendarAlt /> {new Date().toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"})}</span>
          </div>

          <section className="bts-section">
            <div className="bts-section-heading"><div><h2>Physical Target Overview</h2><p>Allotted target compared with recorded achievement</p></div></div>
            <Row className="g-3">
              <Col xs={12} sm={4}>{statCard("Total Physical Allotment",stats.physical,"Units allotted",<FaBullseye />,"blue")}</Col>
              <Col xs={12} sm={4}>{statCard("Physical Achievement",stats.achieved,"Units achieved",<FaCheckCircle />,"green")}</Col>
              <Col xs={12} sm={4}>{statCard("Remaining Physical Target",stats.physicalBalance,"Units remaining",<FaHourglassHalf />,"amber")}</Col>
            </Row>
            <div className="bts-progress-panel"><div className="bts-progress-label"><span>Physical progress</span><strong>{fmt(stats.physicalRate)}%</strong></div><div className="bts-progress-track"><div className="bts-progress-fill bts-physical-fill" style={{width:`${stats.physicalRate}%`}} /></div></div>
          </section>

          <section className="bts-section">
            <div className="bts-section-heading"><div><h2>Financial Budget Overview</h2><p>Allotted financial budget compared with recorded expenditure</p></div><span className="bts-unit-tag">API values · unit not specified</span></div>
            <Row className="g-3">
              <Col xs={12} sm={4}>{statCard("Total Financial Allotment",stats.financial,"Allotted amount",<FaWallet />,"indigo")}</Col>
              <Col xs={12} sm={4}>{statCard("Financial Expenditure",stats.expenditure,"Amount utilized",<FaChartLine />,"cyan")}</Col>
              <Col xs={12} sm={4}>{statCard("Remaining Financial Budget",stats.financialBalance,"Unutilized amount",<FaWallet />,"violet")}</Col>
            </Row>
            <div className="bts-progress-panel"><div className="bts-progress-label"><span>Financial utilization</span><strong>{fmt(stats.financialRate)}%</strong></div><div className="bts-progress-track"><div className="bts-progress-fill bts-financial-fill" style={{width:`${stats.financialRate}%`}} /></div></div>
          </section>

          <section className="bts-section">
            <div className="bts-section-heading"><div><h2>Block-wise Statistics</h2><p>Consolidated allotment and progress by block</p></div></div>
            <div className="bts-table-wrap"><table className="bts-table"><thead><tr><th>Block</th><th>Records</th><th>Physical Allotment</th><th>Achievement</th><th>Financial Allotment</th><th>Expenditure</th><th>Financial Balance</th></tr></thead>
              <tbody>{blockStats.map(b=><tr key={b.block}><td><strong>{b.block}</strong></td><td>{b.count}</td><td>{fmt(b.physical)}</td><td className="bts-positive">{fmt(b.achieved)}</td><td>{fmt(b.financial)}</td><td>{fmt(b.expenditure)}</td><td>{fmt(Math.max(b.financial-b.expenditure,0))}</td></tr>)}
              {!blockStats.length && <tr><td colSpan="7" className="bts-empty-cell">No block statistics available.</td></tr>}</tbody></table></div>
          </section>

          <section className="bts-section">
            <div className="bts-section-heading"><div><h2>Allotment Details</h2><p>Read-only records received from inspector block allotment API</p></div><div className="bts-search"><FaSearch /><Form.Control value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search scheme, component, block..." /></div></div>
            <div className="bts-record-grid">{visible.map(r=><Card className="bts-record-card" key={r.id}><Card.Body>
              <div className="bts-record-head"><div><strong>{r.block || "Block not specified"}</strong><small>{r.district || "—"} · {r.financial_year || "—"} · {r.month || "—"}</small></div><span className="bts-status">{r.status || "—"}</span></div>
              <div className="bts-record-field"><small>{r.scheme_type || "Scheme"}</small><strong>{r.scheme_name || "—"}</strong></div>
              <div className="bts-record-field"><small>Component</small><strong>{r.component_name || "—"}</strong></div>
              <div className="bts-record-metrics">
                <div><small>Physical target</small><b>{fmt(num(r.allot_physical_target))}</b></div><div><small>Achievement</small><b>{fmt(first(r.achievement_list))}</b></div>
                <div><small>Financial target</small><b>{fmt(num(r.allot_financial_target))}</b></div><div><small>Expenditure</small><b>{fmt(first(r.expenditure_list))}</b></div>
              </div>
              <div className="bts-record-footer"><span>Bill date: {r.bill_date || "—"}</span><span>Updated: {r.updated_at ? new Date(r.updated_at).toLocaleDateString("en-IN") : "—"}</span></div>
            </Card.Body></Card>)}{!visible.length && <div className="bts-no-records">No matching allotment records.</div>}</div>
          </section>
        </>}
      </Container>
    </div>
  </div>;
}
