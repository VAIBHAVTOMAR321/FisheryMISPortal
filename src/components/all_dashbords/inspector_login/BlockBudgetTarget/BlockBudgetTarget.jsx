import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Container, Row, Col, Card, Spinner, Alert, Form } from "react-bootstrap";
import { FaSearch, FaFilter, FaSyncAlt, FaMapMarkerAlt, FaCalendarAlt, FaWallet, FaBullseye, FaSave, FaTimes, FaChevronDown, FaChevronUp, FaClipboardList } from "react-icons/fa";
import InspectorLeftNav from "../InspectorLeftNav";
import InspectorHeader from "../InspectorHeader";
import { apiUrl } from "../../../../api";
import { useAuth } from "../../../../context/AuthContext";
import "./BlockBudgetTarget.css";

const fmt = (v) => {
  if (v === null || v === undefined || v === "") return "—";
  const n = Number(v);
  return Number.isFinite(n) ? new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(n) : v;
};
const triple = (a) => ({ amount: a?.[0] ?? "", date: a?.[1] ?? "", remark: a?.[2] ?? "" });
const arrayOf = (v) => [String(v.amount ?? ""), String(v.date ?? ""), String(v.remark ?? "")];
const unique = (rows, key) => [...new Set(rows.map(x => x?.[key]).filter(Boolean))].sort();

const MultiSelectDropdown = ({ label, options, selected, onChange, placeholder }) => {
  const [open, setOpen] = useState(false);
  const toggleValue = (value) => {
    onChange(selected.includes(value)
      ? selected.filter(item => item !== value)
      : [...selected, value]);
  };
  return (
    <div className="bbt-multiselect">
      <button type="button" className={`bbt-multiselect-trigger ${open ? "is-open" : ""}`} onClick={() => setOpen(v => !v)}>
        <span className="bbt-multiselect-text">
          {selected.length ? `${selected.length} selected` : placeholder}
        </span>
        <span className="bbt-multiselect-chevron">{open ? "▴" : "▾"}</span>
      </button>
      {open && (
        <>
          <button type="button" className="bbt-dropdown-backdrop" aria-label="Close dropdown" onClick={() => setOpen(false)} />
          <div className="bbt-multiselect-menu">
            {options.length ? options.map(option => (
              <button type="button" key={option} className={`bbt-multiselect-option ${selected.includes(option) ? "selected" : ""}`} onClick={() => toggleValue(option)}>
                <span className="bbt-option-check">{selected.includes(option) ? "✓" : ""}</span>
                <span>{option}</span>
              </button>
            )) : <div className="bbt-no-options">No options available</div>}
            {selected.length > 0 && (
              <button type="button" className="bbt-multiselect-clear" onClick={() => onChange([])}>Clear selection</button>
            )}
          </div>
        </>
      )}
    </div>
  );
};

const BlockBudgetTarget = () => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const [rows, setRows] = useState([]);
  const [edits, setEdits] = useState({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [savingId, setSavingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [blocksSelected, setBlocksSelected] = useState([]);
  const [typesSelected, setTypesSelected] = useState([]);
  const [expandedId, setExpandedId] = useState(null);
  const { authenticatedFetch } = useAuth();

  useEffect(() => {
    const resize = () => {
      const w = window.innerWidth;
      setIsMobile(w < 768);
      setIsTablet(w >= 768 && w < 1024);
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  const fetchData = useCallback(async (refresh = false) => {
    refresh ? setRefreshing(true) : setLoading(true);
    setError(""); setSuccess("");
    try {
      const res = await authenticatedFetch(apiUrl("inspector/block-allotment/"), {
        method: "GET", credentials: "include", cache: "no-store",
        headers: { Accept: "application/json" }
      });
      if (!res.ok) throw new Error(`Unable to load allotments (${res.status}).`);
      const json = await res.json();
      if (!json?.status) throw new Error(json?.message || "Unable to load allotments.");
      const data = Array.isArray(json.data) ? json.data : [];
      setRows(data);
      setEdits(old => {
        const next = { ...old };
        data.forEach(item => {
          if (!next[item.id]) next[item.id] = {
            achievement: triple(item.achievement_list),
            expenditure: triple(item.expenditure_list)
          };
        });
        return next;
      });
    } catch (e) { setError(e.message || "Something went wrong."); }
    finally { setLoading(false); setRefreshing(false); }
  }, [authenticatedFetch]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const blocks = useMemo(() => unique(rows, "block"), [rows]);
  const schemeTypes = useMemo(() => unique(rows, "scheme_type"), [rows]);
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter(x => {
      const blockOk = !blocksSelected.length || blocksSelected.includes(x.block);
      const typeOk = !typesSelected.length || typesSelected.includes(x.scheme_type);
      const haystack = [x.block, x.district, x.financial_year, x.month, x.scheme_name, x.scheme_type, x.component_name, x.scheme_id, x.component_id, x.status].filter(Boolean).join(" ").toLowerCase();
      return blockOk && typeOk && (!q || haystack.includes(q));
    });
  }, [rows, search, blocksSelected, typesSelected]);

  const changeEdit = (id, group, field, value) => setEdits(old => ({
    ...old,
    [id]: { ...old[id], [group]: { ...old[id]?.[group], [field]: value } }
  }));

  const save = async (item) => {
    const edit = edits[item.id];
    if (!edit) return;
    setSavingId(item.id); setError(""); setSuccess("");
    const payload = {
      id: item.id,
      achievement_list: arrayOf(edit.achievement),
      expenditure_list: arrayOf(edit.expenditure)
    };
    try {
      const res = await authenticatedFetch(apiUrl("inspector/block-allotment/"), {
        method: "PUT", credentials: "include",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const result = await res.json().catch(() => ({}));
      if (!res.ok || result?.status === false) throw new Error(result?.message || `Save failed (${res.status}).`);
      setRows(old => old.map(x => x.id === item.id ? { ...x, achievement_list: payload.achievement_list, expenditure_list: payload.expenditure_list } : x));
      setSuccess(`Allotment for ${item.block} saved successfully.`);
    } catch (e) { setError(e.message || "Unable to save changes."); }
    finally { setSavingId(null); }
  };

  const clearFilters = () => { setSearch(""); setBlocksSelected([]); setTypesSelected([]); };
  const toggleSidebar = () => setSidebarOpen(v => !v);
  const selectValues = (event) => Array.from(event.target.selectedOptions, option => option.value);

  return (
    <div className="dashboard-container block-budget-page">
      <InspectorLeftNav sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} isMobile={isMobile} isTablet={isTablet} />
      <div className="main-content-dash block-budget-main">
        <InspectorHeader toggleSidebar={toggleSidebar} />
        <Container fluid className="dashboard-box block-budget-content">
          <div className="bbt-page-heading">
            <div>
              <span className="bbt-eyebrow">INSPECTOR PANEL</span>
              <h1>Block Budget &amp; Targets</h1>
              <p>Review block allotments and update achievement and expenditure details.</p>
            </div>
            <button className="bbt-refresh-btn" onClick={() => fetchData(true)} disabled={loading || refreshing} type="button">
              <FaSyncAlt className={refreshing ? "bbt-spin" : ""} /> {refreshing ? "Refreshing" : "Refresh"}
            </button>
          </div>

          {error && <Alert variant="danger" className="bbt-alert">{error}</Alert>}
          {success && <Alert variant="success" className="bbt-alert">{success}</Alert>}

          <Row className="g-3 bbt-summary-row">
            <Col xs={6} md={4}><Card className="bbt-summary-card"><Card.Body><span className="bbt-summary-icon"><FaClipboardList /></span><div><small>Total Allotments</small><strong>{rows.length}</strong></div></Card.Body></Card></Col>
            <Col xs={6} md={4}><Card className="bbt-summary-card"><Card.Body><span className="bbt-summary-icon bbt-green"><FaBullseye /></span><div><small>Blocks Covered</small><strong>{blocks.length}</strong></div></Card.Body></Card></Col>
            <Col xs={12} md={4}><Card className="bbt-summary-card"><Card.Body><span className="bbt-summary-icon bbt-purple"><FaWallet /></span><div><small>Filtered Records</small><strong>{filtered.length}</strong></div></Card.Body></Card></Col>
          </Row>

          <Card className="bbt-filter-card"><Card.Body>
            <div className="bbt-filter-title"><FaFilter /> Filters <span>Multi-select block and scheme type</span></div>
            <Row className="g-3 align-items-end">
              <Col xs={12} lg={4}>
                <Form.Label>Search allotments</Form.Label>
                <div className="bbt-search"><FaSearch /><Form.Control value={search} onChange={e => setSearch(e.target.value)} placeholder="Search scheme, component, block..." /></div>
              </Col>
              <Col xs={12} sm={6} lg={3}>
                <Form.Label>Block</Form.Label>
                <MultiSelectDropdown
                  options={blocks}
                  selected={blocksSelected}
                  onChange={setBlocksSelected}
                  placeholder="Select blocks"
                />
              </Col>
              <Col xs={12} sm={6} lg={3}>
                <Form.Label>Scheme Type</Form.Label>
                <MultiSelectDropdown
                  options={schemeTypes}
                  selected={typesSelected}
                  onChange={setTypesSelected}
                  placeholder="Select scheme types"
                />
              </Col>
              <Col xs={12} lg={2}><button type="button" className="bbt-clear" onClick={clearFilters}><FaTimes /> Clear filters</button></Col>
            </Row>
          </Card.Body></Card>

          <div className="bbt-results-title"><div><h2>Block Allotment Records</h2><p>{filtered.length} record(s) found</p></div></div>

          {loading ? <div className="bbt-loading"><Spinner animation="border" size="sm" /> Loading allotment records...</div> :
            filtered.length === 0 ? <div className="bbt-empty"><FaClipboardList /><strong>No allotment records found</strong><span>Try changing your search or filters.</span></div> :
            <div className="bbt-record-list">
              {filtered.map((item, i) => {
                const edit = edits[item.id] || { achievement: triple(item.achievement_list), expenditure: triple(item.expenditure_list) };
                const open = expandedId === item.id;
                return (
                  <Card className="bbt-record-card" key={item.id} style={{ animationDelay: `${Math.min(i, 8) * 45}ms` }}>
                    <div className="bbt-record-top">
                      <div className="bbt-record-name"><span className="bbt-index">{String(i + 1).padStart(2, "0")}</span><div><h3>{item.block || "—"}</h3><p><FaMapMarkerAlt /> {item.district || "—"} <i>•</i> {item.financial_year || "—"} <i>•</i> {item.month || "—"}</p></div></div>
                      <div className="bbt-record-actions"><span className={`bbt-status bbt-${String(item.status || "").toLowerCase()}`}>{item.status || "—"}</span><button className="bbt-expand" type="button" onClick={() => setExpandedId(open ? null : item.id)}>{open ? "Close" : "View / Edit"} {open ? <FaChevronUp /> : <FaChevronDown />}</button></div>
                    </div>
                    <div className="bbt-record-info">
                      <div className="bbt-info wide"><small>Scheme</small><strong>{item.scheme_name || "—"}</strong><span>{item.scheme_type || "—"}</span></div>
                      <div className="bbt-info wide"><small>Component</small><strong>{item.component_name || "—"}</strong><span>{item.component_unit || "Unit not specified"}</span></div>
                      <div className="bbt-info"><small>Physical Allotment</small><strong>{fmt(item.allot_physical_target)}</strong></div>
                      <div className="bbt-info"><small>Financial Allotment</small><strong>{fmt(item.allot_financial_target)}</strong></div>
                      <div className="bbt-info"><small>Bill Date</small><strong><FaCalendarAlt /> {item.bill_date || "—"}</strong></div>
                    </div>
                    {open && <div className="bbt-edit-panel">
                      <div className="bbt-edit-head"><div><h4>Achievement &amp; Expenditure</h4><p>Edit the value, date and remark for this allotment.</p></div><span>Record ID: {item.id}</span></div>
                      <Row className="g-3">
                        <Col xs={12} xl={6}><div className="bbt-edit-box"><h5><FaBullseye /> Achievement Details</h5><Row className="g-2">
                          <Col xs={12} sm={4}><Form.Label>Achieved value</Form.Label><Form.Control value={edit.achievement.amount} onChange={e => changeEdit(item.id, "achievement", "amount", e.target.value)} placeholder="Value" /></Col>
                          <Col xs={12} sm={4}><Form.Label>Date</Form.Label><Form.Control type="date" value={edit.achievement.date} onChange={e => changeEdit(item.id, "achievement", "date", e.target.value)} /></Col>
                          <Col xs={12} sm={4}><Form.Label>Remark</Form.Label><Form.Control value={edit.achievement.remark} onChange={e => changeEdit(item.id, "achievement", "remark", e.target.value)} placeholder="Remark" /></Col>
                        </Row></div></Col>
                        <Col xs={12} xl={6}><div className="bbt-edit-box"><h5><FaWallet /> Expenditure Details</h5><Row className="g-2">
                          <Col xs={12} sm={4}><Form.Label>Expenditure value</Form.Label><Form.Control value={edit.expenditure.amount} onChange={e => changeEdit(item.id, "expenditure", "amount", e.target.value)} placeholder="Value" /></Col>
                          <Col xs={12} sm={4}><Form.Label>Date</Form.Label><Form.Control type="date" value={edit.expenditure.date} onChange={e => changeEdit(item.id, "expenditure", "date", e.target.value)} /></Col>
                          <Col xs={12} sm={4}><Form.Label>Remark</Form.Label><Form.Control value={edit.expenditure.remark} onChange={e => changeEdit(item.id, "expenditure", "remark", e.target.value)} placeholder="Remark" /></Col>
                        </Row></div></Col>
                      </Row>
                      <div className="bbt-save-line"><span>Last updated: {item.updated_at ? new Date(item.updated_at).toLocaleString("en-IN") : "—"}</span><button type="button" className="bbt-save" onClick={() => save(item)} disabled={savingId === item.id}>{savingId === item.id ? <Spinner animation="border" size="sm" /> : <FaSave />} {savingId === item.id ? "Saving..." : "Save changes"}</button></div>
                    </div>}
                  </Card>
                );
              })}
            </div>
          }
        </Container>
      </div>
    </div>
  );
};
export default BlockBudgetTarget;
