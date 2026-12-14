import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert, Badge, Button, Card, Col, Container, Form, Row, Spinner, Table,
} from "react-bootstrap";
import {
  FaArrowLeft, FaChevronDown, FaChevronUp, FaEye, FaRedoAlt, FaSave, FaWallet,
} from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import ADLeftNav from "../ADLeftNav";
import AdHeader from "../AdHeader";
import { useAuth } from "../../../../context/AuthContext";
import { apiUrl } from "../../../../api";
import "./DistrictSectorBudget.css";

const API_URL = apiUrl("single-district-allotment/");

const toNumber = (value) => {
  const number = Number.parseFloat(value);
  return Number.isFinite(number) ? number : 0;
};
const formatNumber = (value) =>
  toNumber(value).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const formatLakhs = (rupees) => formatNumber(toNumber(rupees) / 100000);

// single-district-allotment API returns the remaining balance per component
// as avail_phy_allo (units) / avail_fin_allo (rupees). Prefer those values
// for the "Available" columns; fall back to target - allotted for older
// records that do not carry them.
const hasAvailValue = (value) =>
  value !== null && value !== undefined && String(value).trim() !== "";
const getPhysicalAvailable = (record) =>
  hasAvailValue(record?.avail_phy_allo)
    ? toNumber(record.avail_phy_allo)
    : Math.max(0, toNumber(record?.allot_physical_target) - toNumber(record?.dist_physical_allot));
const getFinancialAvailable = (record) =>
  hasAvailValue(record?.avail_fin_allo)
    ? toNumber(record.avail_fin_allo)
    : Math.max(0, toNumber(record?.allot_financial_target) - toNumber(record?.dist_financial_allot));

const getErrorMessage = (data, fallback) =>
  typeof data === "string" ? data : data?.detail || data?.message || fallback;

const hasSavedValue = (list) =>
  Array.isArray(list) && list.length > 0 && list[0] !== null && String(list[0]).trim() !== "";

const makeEntryDraft = (record) => ({
  achievementValue: record.dist_achievement_list?.[0] ?? "",
  achievementDate: record.dist_achievement_list?.[1] ?? "",
  achievementRemark: record.dist_achievement_list?.[2] ?? "",
  expenditureValue: record.dist_expenditure_list?.[0] ?? "",
  expenditureDate: record.dist_expenditure_list?.[1] ?? "",
  expenditureRemark: record.dist_expenditure_list?.[2] ?? "",
});

const DistrictSectorBudget = () => {
  const { user, authenticatedFetch, loading: authLoading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const [rows, setRows] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [entryDrafts, setEntryDrafts] = useState({});
  const [expandedId, setExpandedId] = useState(null);
  const [viewId, setViewId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [savingId, setSavingId] = useState(null);
  const [savingEntryId, setSavingEntryId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const navigate = useNavigate();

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

  const requestApi = useCallback(async (url, options = {}) => {
    if (typeof authenticatedFetch !== "function") {
      throw new Error("Authentication is still initializing. Please try again.");
    }
    const response = await authenticatedFetch(url, {
      ...options,
      credentials: "include",
      cache: "no-store",
      headers: {
        Accept: "application/json",
        "Cache-Control": "no-cache",
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
      },
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(getErrorMessage(data, `Request failed (${response.status}).`));
    return data;
  }, [authenticatedFetch]);

  const fetchRows = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError("");
    try {
      const separator = API_URL.includes("?") ? "&" : "?";
      const data = await requestApi(`${API_URL}${separator}_refresh=${Date.now()}`);
      const records = Array.isArray(data) ? data
        : Array.isArray(data?.results) ? data.results
        : Array.isArray(data?.data) ? data.data : [];
      setRows(records);
      setDrafts((old) => {
        const next = { ...old };
        records.forEach((record) => {
          const id = String(record.id);
          if (!next[id]) {
            next[id] = {
              physical: String(record.dist_physical_allot ?? "0"),
              financial: String(record.dist_financial_allot ?? "0"),
            };
          }
        });
        return next;
      });
      setEntryDrafts((old) => {
        const next = { ...old };
        records.forEach((record) => {
          next[String(record.id)] = makeEntryDraft(record);
        });
        return next;
      });
    } catch (err) {
      setError(err.message || "Unable to fetch district allotment data.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [requestApi]);

  useEffect(() => {
    if (!authLoading) fetchRows();
  }, [authLoading, fetchRows, user?.id]);

  const totals = useMemo(() => rows.reduce((acc, row) => {
    acc.physicalTarget += toNumber(row.allot_physical_target);
    acc.physicalAllotted += toNumber(row.dist_physical_allot);
    acc.physicalAvailable += getPhysicalAvailable(row);
    acc.financialTarget += toNumber(row.allot_financial_target);
    acc.financialAllotted += toNumber(row.dist_financial_allot);
    acc.financialAvailable += getFinancialAvailable(row);
    return acc;
  }, { physicalTarget: 0, physicalAllotted: 0, physicalAvailable: 0, financialTarget: 0, financialAllotted: 0, financialAvailable: 0 }), [rows]);

  const updateDraft = (id, field, value) => {
    setDrafts((old) => ({ ...old, [id]: { ...(old[id] || {}), [field]: value } }));
  };
  const updateEntryDraft = (id, field, value) => {
    setEntryDrafts((old) => ({ ...old, [id]: { ...(old[id] || {}), [field]: value } }));
  };

  const saveAllotment = async (record) => {
    const id = String(record.id);
    if (hasSavedValue(record.dist_expenditure_list)) {
      setError("Allotment is locked because expenditure has already been submitted for this component.");
      return;
    }
    const draft = drafts[id] || {};
    const physical = draft.physical ?? "0";
    const financial = draft.financial ?? "0";
    if (physical === "" || financial === "") return setError("Please enter both physical and financial allotment values.");
    if (toNumber(physical) < 0 || toNumber(financial) < 0) return setError("Allotment values cannot be negative.");
    if (toNumber(physical) > toNumber(record.allot_physical_target)) return setError("Physical allotment cannot exceed the district physical target.");
    if (toNumber(financial) > toNumber(record.allot_financial_target)) return setError("Financial allotment cannot exceed the district financial budget.");

    setSavingId(id); setError(""); setSuccess("");
    try {
      const data = await requestApi(API_URL, {
        method: "PUT",
        body: JSON.stringify({
          id: record.id,
          dist_physical_allot: toNumber(physical),
          dist_financial_allot: toNumber(financial),
        }),
      });
      setRows((old) => old.map((item) => String(item.id) === id
        ? { ...item, ...data, dist_physical_allot: String(data?.dist_physical_allot ?? physical),
          dist_financial_allot: String(data?.dist_financial_allot ?? financial) }
        : item));
      setSuccess(`Allotment saved for ${record.component_name || "this component"}.`);
      await fetchRows(true);
    } catch (err) {
      setError(err.message || "Unable to save allotment.");
    } finally {
      setSavingId(null);
    }
  };

  const saveAchievementExpenditure = async (record) => {
    const id = String(record.id);
    if (hasSavedValue(record.dist_expenditure_list)) {
      setError("Achievement and expenditure are locked because expenditure has already been submitted.");
      return;
    }
    const draft = entryDrafts[id] || makeEntryDraft(record);
    const physicalAllot = toNumber(record.dist_physical_allot);
    const financialAllot = toNumber(record.dist_financial_allot);
    if (draft.achievementValue.trim() && !draft.achievementDate) return setError("Please select the achievement date.");
    if (draft.expenditureValue.trim() && !draft.expenditureDate) return setError("Please select the expenditure date.");
    if (draft.achievementValue.trim() && toNumber(draft.achievementValue) < 0) return setError("Achievement cannot be negative.");
    if (draft.expenditureValue.trim() && toNumber(draft.expenditureValue) < 0) return setError("Expenditure cannot be negative.");
    if (draft.achievementValue.trim() && toNumber(draft.achievementValue) > physicalAllot) return setError(`Achievement cannot exceed physical allotment (${formatNumber(physicalAllot)} ${record.component_unit || "Units"}).`);
    if (draft.expenditureValue.trim() && toNumber(draft.expenditureValue) > financialAllot) return setError(`Expenditure cannot exceed financial allotment (₹ ${formatNumber(financialAllot)}).`);

    const achievementList = draft.achievementValue.trim()
      ? [draft.achievementValue.trim(), draft.achievementDate, draft.achievementRemark.trim()]
      : [];
    const expenditureList = draft.expenditureValue.trim()
      ? [draft.expenditureValue.trim(), draft.expenditureDate, draft.expenditureRemark.trim()]
      : [];

    setSavingEntryId(id); setError(""); setSuccess("");
    try {
      const data = await requestApi(API_URL, {
        method: "PUT",
        body: JSON.stringify({
          id: record.id,
          dist_achievement_list: achievementList,
          dist_expenditure_list: expenditureList,
        }),
      });
      setRows((old) => old.map((item) => String(item.id) === id
        ? {
            ...item,
            ...(data && typeof data === "object" ? data : {}),
            dist_achievement_list: data?.dist_achievement_list ?? achievementList,
            dist_expenditure_list: data?.dist_expenditure_list ?? expenditureList,
          }
        : item));
      setSuccess(`Achievement and expenditure saved for ${record.component_name || "this component"}.`);
      await fetchRows(true);
      if (expenditureList.length) setExpandedId(null);
    } catch (err) {
      setError(err.message || "Unable to save achievement and expenditure.");
    } finally {
      setSavingEntryId(null);
    }
  };

  return (
    <div className="dashboard-container dsector-dashboard">
      <ADLeftNav sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} isMobile={isMobile} isTablet={isTablet} />
      <div className="main-content-dash">
        <AdHeader toggleSidebar={() => setSidebarOpen((value) => !value)} />
        <Container fluid className="dashboard-box dsector-page">
          <div className="dsector-heading">
            <div>
              <span className="dsector-eyebrow">DISTRICT FINANCE MANAGEMENT</span>
              <h1>Budget Allotment: District Sector Scheme</h1>
              <p>Allocate physical targets, financial budgets, achievement and expenditure component-wise.</p>
            </div>
            <div className="dsector-heading-actions">
              <Button variant="outline-primary" size="sm" onClick={() => fetchRows(true)} disabled={refreshing || loading} className="dsector-refresh-btn">
                {refreshing ? <Spinner size="sm" animation="border" /> : <FaRedoAlt />}<span>Refresh</span>
              </Button>
              <Button variant="outline-secondary" size="sm" onClick={() => navigate(-1)} className="dsector-refresh-btn">
                <FaArrowLeft /><span>Back</span>
              </Button>
            </div>
          </div>

          {error && <Alert variant="danger" dismissible onClose={() => setError("")} className="dsector-alert">{error}</Alert>}
          {success && <Alert variant="success" dismissible onClose={() => setSuccess("")} className="dsector-alert">{success}</Alert>}

          <Row className="g-2 dsector-summary-row">
            <Col xs={6} xl={3}><Card className="dsector-summary-card"><Card.Body>
              <span className="dsector-summary-label">Components</span><strong>{rows.length}</strong><small>Available for allotment</small>
            </Card.Body></Card></Col>
            <Col xs={6} xl={3}><Card className="dsector-summary-card"><Card.Body>
              <span className="dsector-summary-label">Physical Target</span><strong>{formatNumber(totals.physicalTarget)}</strong><small>Across listed components</small>
            </Card.Body></Card></Col>
            <Col xs={6} xl={3}><Card className="dsector-summary-card"><Card.Body>
              <span className="dsector-summary-label">Financial Budget</span><strong>₹ {formatLakhs(totals.financialTarget)} L</strong><small>District budget in lakhs</small>
            </Card.Body></Card></Col>
            <Col xs={6} xl={3}><Card className="dsector-summary-card dsector-summary-highlight"><Card.Body>
              <span className="dsector-summary-label">Financial Allotted</span><strong>₹ {formatLakhs(totals.financialAllotted)} L</strong><small>Across listed components</small>
            </Card.Body></Card></Col>
          </Row>

          <Card className="dsector-table-card">
            <Card.Header className="dsector-table-toolbar">
              <div><span className="dsector-table-kicker">ALLOTMENT REGISTER</span><h2>Scheme-wise Physical &amp; Financial Allocation</h2></div>
              <Badge bg="light" text="dark" className="dsector-count-badge">{rows.length} components</Badge>
            </Card.Header>
            <div className="dsector-table-scroll">
              <Table responsive={false} className="dsector-table mb-0">
                <thead>
                  <tr>
                    <th rowSpan={2} className="dsector-sno-col">S.No.</th>
                    <th rowSpan={2} className="dsector-scheme-col">Scheme</th>
                    <th rowSpan={2} className="dsector-component-col">Component</th>
                    <th rowSpan={2} className="dsector-unit-col">Unit</th>
                    <th colSpan={2} className="dsector-physical-group">Physical Target</th>
                    <th colSpan={2} className="dsector-financial-group">Financial Budget (₹ Lakh)</th>
                    <th colSpan={2} className="dsector-action-col">Actions</th>
                  </tr>
                  <tr>
                    <th>Available</th><th>Allot</th><th>Available</th><th>Allot</th>
                    <th className="dsector-action-subhead">Entry</th>
                    <th className="dsector-view-subhead">Achievement / Expenditure</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? <tr><td colSpan={10} className="dsector-state-cell"><Spinner animation="border" size="sm" /> Loading component budgets...</td></tr>
                    : rows.length === 0 ? <tr><td colSpan={10} className="dsector-state-cell">No district-sector component budgets found.</td></tr>
                    : rows.map((record, index) => {
                      const id = String(record.id);
                      const draft = drafts[id] || { physical: "0", financial: "0" };
                      const entry = entryDrafts[id] || makeEntryDraft(record);
                      const saving = savingId === id;
                      const savingEntry = savingEntryId === id;
                      const expenditureLocked = hasSavedValue(record.dist_expenditure_list);
                      const expanded = expandedId === id;
                      const viewing = viewId === id;
                      return (
                        <React.Fragment key={record.id}>
                          <tr>
                            <td className="dsector-sno-cell">{index + 1}</td>
                            <td className="dsector-scheme-cell">{record.scheme_name || "—"}</td>
                            <td className="dsector-component-cell"><strong>{record.component_name || "—"}</strong></td>
                            <td className="dsector-unit-cell">{record.component_unit || "—"}</td>
                            <td className="dsector-available-physical">{formatNumber(getPhysicalAvailable(record))}<small>{record.component_unit || "Units"}</small></td>
                            <td className="dsector-input-cell">
                              <Form.Control type="number" min="0" max={toNumber(record.allot_physical_target)} step="0.01"
                                value={draft.physical} onChange={(event) => updateDraft(id, "physical", event.target.value)}
                                disabled={saving || expenditureLocked} aria-label={`Physical allotment for ${record.component_name}`} />
                              <small>Target: {formatNumber(record.allot_physical_target)}</small>
                            </td>
                            <td className="dsector-available-financial">{formatLakhs(getFinancialAvailable(record))}<small>Lakh</small></td>
                            <td className="dsector-input-cell">
                              <Form.Control type="number" min="0" max={toNumber(record.allot_financial_target)} step="0.01"
                                value={draft.financial} onChange={(event) => updateDraft(id, "financial", event.target.value)}
                                disabled={saving || expenditureLocked} aria-label={`Financial allotment for ${record.component_name}`} />
                              <small>Budget: ₹ {formatNumber(record.allot_financial_target)}</small>
                              <Button size="sm" className="dsector-inline-save-btn" onClick={() => saveAllotment(record)}
                                disabled={saving || expenditureLocked}>
                                {saving ? <Spinner size="sm" animation="border" /> : <><FaSave /> Save Allotment</>}
                              </Button>
                            </td>
                            <td className="dsector-action-cell">
                              {expenditureLocked ? (
                                <Badge bg="success" className="dsector-locked-badge">Completed &amp; Locked</Badge>
                              ) : (
                                <Button size="sm" className="dsector-entry-toggle"
                                  onClick={() => {
                                    setError(""); setSuccess("");
                                    setViewId(null);
                                    setExpandedId(expanded ? null : id);
                                    if (!expanded) setEntryDrafts((old) => ({ ...old, [id]: makeEntryDraft(record) }));
                                  }}>
                                  {expanded ? <><FaChevronUp /> Close</> : <><FaChevronDown /> Fill Achievement &amp; Expenditure</>}
                                </Button>
                              )}
                            </td>
                            <td className="dsector-view-cell">
                              <Button size="sm" variant="outline-primary" className="dsector-view-btn"
                                onClick={() => {
                                  setError(""); setSuccess("");
                                  setExpandedId(null);
                                  setViewId(viewing ? null : id);
                                }}
                                aria-label={`View achievement and expenditure for ${record.component_name || "this component"}`}>
                                {viewing ? <FaChevronUp /> : <FaEye />}
                                <span>{viewing ? "Close" : "View"}</span>
                              </Button>
                            </td>
                          </tr>
                          {expanded && !expenditureLocked && (
                            <tr className="dsector-entry-row">
                              <td colSpan={10}>
                                <div className="dsector-entry-panel">
                                  <div className="dsector-entry-heading">
                                    <div><strong>{record.scheme_name || "Scheme"}</strong><span>{record.component_name || "Component"} · {record.component_unit || ""}</span></div>
                                    <Badge bg="warning" text="dark">Entry for this component</Badge>
                                  </div>
                                  <Row className="g-3">
                                    <Col lg={6}>
                                      <div className="dsector-entry-section achievement-section">
                                        <h3>Achievement</h3>
                                        <div className="dsector-entry-fields">
                                          <Form.Group><Form.Label>Value <small className="text-muted">(Max: {formatNumber(toNumber(record.dist_physical_allot))} {record.component_unit || "Units"})</small></Form.Label><Form.Control type="number" min="0" max={toNumber(record.dist_physical_allot)} step="0.01"
                                            value={entry.achievementValue} onChange={(e) => updateEntryDraft(id, "achievementValue", e.target.value)} disabled={savingEntry} placeholder="Enter achievement" /></Form.Group>
                                          <Form.Group><Form.Label>Date</Form.Label><Form.Control type="date"
                                            value={entry.achievementDate} onChange={(e) => updateEntryDraft(id, "achievementDate", e.target.value)} disabled={savingEntry} /></Form.Group>
                                          <Form.Group><Form.Label>Remark</Form.Label><Form.Control type="text"
                                            value={entry.achievementRemark} onChange={(e) => updateEntryDraft(id, "achievementRemark", e.target.value)} disabled={savingEntry} placeholder="Optional remark" /></Form.Group>
                                        </div>
                                      </div>
                                    </Col>
                                    <Col lg={6}>
                                      <div className="dsector-entry-section expenditure-section">
                                        <h3>Expenditure</h3>
                                        <div className="dsector-entry-fields">
                                          <Form.Group><Form.Label>Value <small className="text-muted">(Max: ₹ {formatNumber(toNumber(record.dist_financial_allot))})</small></Form.Label><Form.Control type="number" min="0" max={toNumber(record.dist_financial_allot)} step="0.01"
                                            value={entry.expenditureValue} onChange={(e) => updateEntryDraft(id, "expenditureValue", e.target.value)} disabled={savingEntry} placeholder="Enter expenditure" /></Form.Group>
                                          <Form.Group><Form.Label>Date</Form.Label><Form.Control type="date"
                                            value={entry.expenditureDate} onChange={(e) => updateEntryDraft(id, "expenditureDate", e.target.value)} disabled={savingEntry} /></Form.Group>
                                          <Form.Group><Form.Label>Remark</Form.Label><Form.Control type="text"
                                            value={entry.expenditureRemark} onChange={(e) => updateEntryDraft(id, "expenditureRemark", e.target.value)} disabled={savingEntry} placeholder="Optional remark" /></Form.Group>
                                        </div>
                                      </div>
                                    </Col>
                                  </Row>
                                  <div className="dsector-entry-footer">
                                    <small>Once an expenditure value is saved, allotment, achievement and expenditure become locked for this component.</small>
                                    <Button size="sm" className="dsector-entry-save-btn" onClick={() => saveAchievementExpenditure(record)} disabled={savingEntry}>
                                      {savingEntry ? <Spinner size="sm" animation="border" /> : <><FaSave /> Save Achievement &amp; Expenditure</>}
                                    </Button>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                          {viewing && (
                            <tr className="dsector-view-row">
                              <td colSpan={10}>
                                <div className="dsector-entry-panel dsector-view-panel">
                                  <div className="dsector-entry-heading">
                                    <div>
                                      <strong>{record.scheme_name || "Scheme"}</strong>
                                      <span>{record.component_name || "Component"} · {record.component_unit || ""}</span>
                                    </div>
                                    <Badge bg="success">Saved entries</Badge>
                                  </div>
                                  <Row className="g-3">
                                    {[
                                      { title: "Achievement", list: record.dist_achievement_list, currency: false },
                                      { title: "Expenditure", list: record.dist_expenditure_list, currency: true },
                                    ].map(({ title, list, currency }) => {
                                      const values = Array.isArray(list) ? list : [];
                                      const saved = hasSavedValue(values);
                                      return (
                                        <Col lg={6} key={title}>
                                          <section className={`dsector-entry-section ${title === "Achievement" ? "achievement-section" : "expenditure-section"}`}>
                                            <h3>{title}</h3>
                                            {saved ? (
                                              <dl className="dsector-view-detail-grid">
                                                <dt>Value</dt>
                                                <dd>
                                                  {currency ? `₹ ${formatNumber(values[0])}` : formatNumber(values[0])}
                                                  {!currency && ` ${record.component_unit || "Units"}`}
                                                </dd>
                                                <dt>Date</dt>
                                                <dd>{values[1] || "—"}</dd>
                                                <dt>Remark</dt>
                                                <dd>{values[2] || "—"}</dd>
                                              </dl>
                                            ) : (
                                              <p className="dsector-view-empty">No {title.toLowerCase()} entered yet.</p>
                                            )}
                                          </section>
                                        </Col>
                                      );
                                    })}
                                  </Row>
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                </tbody>
                {!loading && rows.length > 0 && <tfoot><tr>
                  <th colSpan={4} className="text-end">TOTAL</th>
                  <th>{formatNumber(totals.physicalAvailable)}</th>
                  <th>{formatNumber(totals.physicalAllotted)}</th>
                  <th>{formatLakhs(totals.financialAvailable)}</th>
                  <th>{formatLakhs(totals.financialAllotted)}</th><th colSpan={2}>—</th>
                </tr></tfoot>}
              </Table>
            </div>
            <Card.Footer className="dsector-table-footer">
              <span><FaWallet /> Financial allotment is submitted in rupees; financial budget balances display in lakhs.</span>
              <span>Each component is saved independently.</span>
            </Card.Footer>
          </Card>
        </Container>
      </div>
    </div>
  );
};

export default DistrictSectorBudget;
