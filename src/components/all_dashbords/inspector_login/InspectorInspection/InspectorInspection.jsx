import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert, Badge, Button, Card, Col, Container, Form, Modal, Row, Spinner, Table
} from "react-bootstrap";
import {
  FaArrowLeft, FaCalendarAlt, FaCheckCircle, FaClipboardList, FaEdit, FaEye,
  FaFish, FaPlus, FaSearch, FaSyncAlt, FaTrash, FaUsers
} from "react-icons/fa";
import InspectorLeftNav from "../InspectorLeftNav";
import InspectorHeader from "../InspectorHeader";
import { apiUrl } from "../../../../api";
import { useAuth } from "../../../../context/AuthContext";
import "./InspectorInspection.css";

const EMPTY_INSPECTION = {
  ins_date: new Date().toISOString().slice(0, 10), temperature: "", phwater: "",
  diss_oxygen: "", diss_co2: "", sunlight: "", ammonia: "", nitrate: "", diss_solids: ""
};

const unwrap = (json) => {
  if (Array.isArray(json)) return json;
  if (Array.isArray(json?.data)) return json.data;
  if (Array.isArray(json?.results)) return json.results;
  return [];
};
const display = (value) => value === null || value === undefined || value === "" ? "—" : value;
const dateLabel = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

export default function InspectorInspection() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const [farmers, setFarmers] = useState([]);
  const [inspections, setInspections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [inspectionLoading, setInspectionLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedFarmer, setSelectedFarmer] = useState(null);
  const [inspectionModal, setInspectionModal] = useState(false);
  const [editingInspection, setEditingInspection] = useState(null);
  const [inspectionForm, setInspectionForm] = useState(EMPTY_INSPECTION);
  const [deleteTarget, setDeleteTarget] = useState(null);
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

  const request = useCallback(async (endpoint, options = {}) => {
    const response = await authenticatedFetch(apiUrl(endpoint), {
      credentials: "include",
      ...options,
      headers: { Accept: "application/json", ...(options.headers || {}) }
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || payload?.status === false) {
      throw new Error(payload?.message || `Request failed (${response.status})`);
    }
    return payload;
  }, [authenticatedFetch]);

  const loadFarmers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await request("inspector/farmers/", { method: "GET", cache: "no-store" });
      setFarmers(unwrap(result));
    } catch (e) {
      setError(e.message || "Unable to load farmers.");
    } finally {
      setLoading(false);
    }
  }, [request]);

  const loadInspections = useCallback(async (farmer) => {
    if (!farmer) return;
    setInspectionLoading(true);
    setError("");
    try {
      const result = await request("inspector-inspection/", { method: "GET", cache: "no-store" });
      const all = unwrap(result);
      setInspections(all.filter(item => String(item.far_id) === String(farmer.far_id)));
    } catch (e) {
      setError(e.message || "Unable to load inspection records.");
      setInspections([]);
    } finally {
      setInspectionLoading(false);
    }
  }, [request]);

  useEffect(() => { loadFarmers(); }, [loadFarmers]);

  const filteredFarmers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return farmers.filter(f => {
      const matchesSearch = !q || [f.farmer_name, f.reg_no, f.far_id, f.mobile_num, f.grp_name, f.district, f.block]
        .filter(Boolean).join(" ").toLowerCase().includes(q);
      const matchesStatus = statusFilter === "all" || String(f.status || "").toLowerCase() === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [farmers, search, statusFilter]);

  const openFarmer = (farmer) => {
    setSelectedFarmer(farmer);
    setNotice("");
    setInspectionModal(false);
    loadInspections(farmer);
  };

  const startAddInspection = () => {
    setEditingInspection(null);
    setInspectionForm({ ...EMPTY_INSPECTION, ins_date: new Date().toISOString().slice(0, 10) });
    setInspectionModal(true);
  };

  const startEditInspection = (record) => {
    setEditingInspection(record);
    setInspectionForm({
      ins_date: record.ins_date || "",
      temperature: record.temperature ?? "",
      phwater: record.phwater ?? "",
      diss_oxygen: record.diss_oxygen ?? "",
      diss_co2: record.diss_co2 ?? "",
      sunlight: record.sunlight ?? "",
      ammonia: record.ammonia ?? "",
      nitrate: record.nitrate ?? "",
      diss_solids: record.diss_solids ?? ""
    });
    setInspectionModal(true);
  };

  const saveInspection = async (event) => {
    event.preventDefault();
    if (!selectedFarmer?.far_id) {
      setError("The selected farmer does not have a Farmer ID (far_id). An inspection cannot be linked.");
      return;
    }
    setSaving(true); setError(""); setNotice("");
    const body = {
      ...(editingInspection ? { id: editingInspection.id } : {}),
      far_id: selectedFarmer.far_id,
      farmer_name: selectedFarmer.farmer_name,
      ...inspectionForm
    };
    try {
      const result = await request("inspector-inspection/", {
        method: editingInspection ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      setNotice(result?.message || (editingInspection ? "Inspection updated successfully." : "Inspection created successfully."));
      setInspectionModal(false);
      await loadInspections(selectedFarmer);
    } catch (e) { setError(e.message || "Unable to save inspection."); }
    finally { setSaving(false); }
  };

  const approveFarmer = async (farmer) => {
    if (!farmer?.id) return;
    setSaving(true); setError(""); setNotice("");
    try {
      const result = await request("inspector/farmers/", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: farmer.id, status: "approved" })
      });
      setNotice(result?.message || `${farmer.farmer_name} approved successfully.`);
      await loadFarmers();
      if (selectedFarmer?.id === farmer.id) {
        const refreshed = farmers.find(item => item.id === farmer.id);
        if (refreshed) setSelectedFarmer({ ...refreshed, status: "approved" });
      }
    } catch (e) {
      setError(e.message || "Unable to approve farmer.");
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true); setError(""); setNotice("");
    try {
      await request("inspector-inspection/", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: [deleteTarget.record.id] })
      });
      setNotice("Inspection deleted successfully.");
      setDeleteTarget(null);
      await loadInspections(selectedFarmer);
    } catch (e) {
      setError(e.message || "Unable to delete inspection.");
    } finally {
      setSaving(false);
    }
  };

  const toggleSidebar = () => setSidebarOpen(v => !v);
  const sunlightValue = String(inspectionForm.sunlight ?? "");
  const hasLegacySunlightValue = sunlightValue.trim() !== "" &&
    !["available", "not available"].includes(sunlightValue.trim().toLowerCase());

  return (
    <div className="dashboard-container inspector-inspection-page">
      <InspectorLeftNav sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} isMobile={isMobile} isTablet={isTablet} />
      <div className="main-content-dash inspector-inspection-main">
        <InspectorHeader toggleSidebar={toggleSidebar} />
        <Container fluid className="dashboard-box ii-content">
          {error && <Alert variant="danger" dismissible onClose={() => setError("")} className="ii-alert">{error}</Alert>}
          {notice && <Alert variant="success" dismissible onClose={() => setNotice("")} className="ii-alert">{notice}</Alert>}

          {!selectedFarmer ? (
            <>
              <div className="ii-page-heading">
                <div>
                  <span className="ii-eyebrow">FIELD OPERATIONS</span>
                  <h1>Farmer Inspection</h1>
                  <p>Select a registered farmer to review or record fish farm / hatchery inspection details.</p>
                </div>
                <div className="ii-heading-actions">
                  <Button className="ii-icon-btn" onClick={loadFarmers} disabled={loading} title="Refresh farmer list"><FaSyncAlt /></Button>
                </div>
              </div>

              <Row className="g-3 ii-summary-row">
                <Col xs={6} md={4}><div className="ii-mini-stat"><span className="ii-mini-icon"><FaUsers /></span><div><small>Total Farmers</small><strong>{farmers.length}</strong></div></div></Col>
                <Col xs={6} md={4}><div className="ii-mini-stat"><span className="ii-mini-icon ii-teal"><FaClipboardList /></span><div><small>Shown in List</small><strong>{filteredFarmers.length}</strong></div></div></Col>
                <Col xs={12} md={4}><div className="ii-mini-stat"><span className="ii-mini-icon ii-green"><FaCheckCircle /></span><div><small>Approved Farmers</small><strong>{farmers.filter(f => String(f.status || "").toLowerCase() === "approved").length}</strong></div></div></Col>
              </Row>

              <Card className="ii-panel">
                <Card.Body>
                  <div className="ii-panel-toolbar">
                    <div><h2>Farmer List</h2><p>Farmer directory and inspection access</p></div>
                    <div className="ii-filters">
                      <div className="ii-search"><FaSearch /><Form.Control value={search} onChange={e => setSearch(e.target.value)} placeholder="Search name, group, mobile, block..." /></div>
                      <Form.Select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} aria-label="Filter by farmer status">
                        <option value="all">All statuses</option><option value="approved">Approved</option><option value="unapproved">Unapproved</option>
                      </Form.Select>
                    </div>
                  </div>
                  {loading ? <div className="ii-loading"><Spinner animation="border" size="sm" /> Loading farmers...</div> :
                    <div className="ii-table-wrap"><Table responsive className="ii-table align-middle">
                      <thead><tr><th>S.no</th><th>Farmer / Group Name</th><th>Mobile Num</th><th>District</th><th>Block</th><th>Status</th><th>Inspection</th><th>Approval</th></tr></thead>
                      <tbody>
                        {filteredFarmers.map((farmer, index) => <tr key={farmer.id}>
                          <td className="ii-sno">{index + 1}</td>
                          <td><div className="ii-farmer-name">{display(farmer.farmer_name)}</div><small className="ii-subtext">{display(farmer.grp_name)} · {display(farmer.far_id || farmer.reg_no)}</small></td>
                          <td className="ii-strong">{display(farmer.mobile_num)}</td><td className="ii-strong">{display(farmer.district)}</td><td className="ii-strong">{display(farmer.block)}</td>
                          <td><Badge className={`ii-status ${String(farmer.status).toLowerCase() === "approved" ? "is-approved" : "is-pending"}`}>{display(farmer.status)}</Badge></td>
                          <td><Button className="ii-view-btn" onClick={() => openFarmer(farmer)}><FaEye /> <span>Open</span></Button></td>
                          <td>{String(farmer.status || "").toLowerCase() === "approved"
                            ? <Badge className="ii-status is-approved"><FaCheckCircle /> Approved</Badge>
                            : <Button className="ii-approve-btn" onClick={() => approveFarmer(farmer)} disabled={saving}><FaCheckCircle /> Approve</Button>}</td>
                        </tr>)}
                        {!filteredFarmers.length && <tr><td colSpan="8" className="ii-empty">No farmers found for the selected filters.</td></tr>}
                      </tbody>
                    </Table></div>
                  }
                </Card.Body>
              </Card>
            </>
          ) : (
            <>
              <div className="ii-detail-top">
                <Button variant="light" className="ii-back-btn" onClick={() => { setSelectedFarmer(null); setInspections([]); setError(""); }}><FaArrowLeft /> Back to Farmers</Button>
                <Button className="ii-primary-btn" onClick={startAddInspection}><FaPlus /> Add Inspection</Button>
              </div>
              <div className="ii-farmer-banner">
                <div className="ii-avatar"><FaFish /></div>
                <div className="ii-banner-info"><span className="ii-eyebrow">FARM / HATCHERY INSPECTION</span><h1>{display(selectedFarmer.farmer_name)}</h1><p>{display(selectedFarmer.far_id || selectedFarmer.reg_no)} <span>•</span> {display(selectedFarmer.grp_name)}</p></div>
                <div className="ii-banner-meta"><div><small>District / Block</small><strong>{display(selectedFarmer.district)} / {display(selectedFarmer.block)}</strong></div><div><small>Mobile</small><strong>{display(selectedFarmer.mobile_num)}</strong></div></div>
              </div>
              <div className="ii-history-heading"><div><h2>Inspection History</h2><p>Recorded water quality and fish farm conditions</p></div><Badge className="ii-count-badge">{inspections.length} Records</Badge></div>
              {inspectionLoading ? <div className="ii-loading"><Spinner animation="border" size="sm" /> Loading inspection history...</div> :
                inspections.length === 0 ? <div className="ii-empty-state"><span><FaClipboardList /></span><h3>No inspections recorded yet</h3><p>Start by adding the first inspection for this farmer.</p><Button className="ii-primary-btn" onClick={startAddInspection}><FaPlus /> Add First Inspection</Button></div> :
                <div className="ii-history-table-wrap">
                  <Table responsive className="ii-history-table align-middle">
                    <thead><tr>
                      <th>S.no</th><th>Inspection Date</th><th>Temperature</th><th>pH of Water</th>
                      <th>Oxygen Level</th><th>CO₂ Level</th><th>Sunlight</th><th>Ammonia</th>
                      <th>Nitrate</th><th>Dissolved Solids</th><th>Actions</th>
                    </tr></thead>
                    <tbody>{inspections.map((item, index) => <tr key={item.id}>
                      <td className="ii-sno">{index + 1}</td>
                      <td className="ii-date-cell">{dateLabel(item.ins_date)}</td>
                      <td><Badge className="ii-value-badge ii-badge-blue">{display(item.temperature)} °C</Badge></td>
                      <td><Badge className="ii-value-badge ii-badge-violet">{display(item.phwater)}</Badge></td>
                      <td><Badge className="ii-value-badge ii-badge-teal">{display(item.diss_oxygen)}</Badge></td>
                      <td><Badge className="ii-value-badge ii-badge-cyan">{display(item.diss_co2)}</Badge></td>
                      <td><Badge className={`ii-value-badge ${String(item.sunlight || "").toLowerCase() === "high" ? "ii-badge-amber" : String(item.sunlight || "").toLowerCase() === "low" ? "ii-badge-slate" : "ii-badge-green"}`}>{display(item.sunlight)}</Badge></td>
                      <td><Badge className="ii-value-badge ii-badge-orange">{display(item.ammonia)}</Badge></td>
                      <td><Badge className="ii-value-badge ii-badge-indigo">{display(item.nitrate)}</Badge></td>
                      <td><Badge className="ii-value-badge ii-badge-slate">{display(item.diss_solids)}</Badge></td>
                      <td><div className="ii-row-actions"><button title="Edit inspection" onClick={() => startEditInspection(item)}><FaEdit /></button><button className="ii-delete-action" title="Delete inspection" onClick={() => setDeleteTarget({ kind: "inspection", record: item })}><FaTrash /></button></div></td>
                    </tr>)}</tbody>
                  </Table>
                </div>
              }
            </>
          )}
        </Container>
      </div>

      <Modal show={inspectionModal} onHide={() => setInspectionModal(false)} centered size="lg" className="ii-modal">
        <Form onSubmit={saveInspection}>
          <Modal.Header closeButton><div><span className="ii-eyebrow">FARM / HATCHERY EVALUATION</span><Modal.Title>{editingInspection ? "Update Inspection" : "New Inspection"}</Modal.Title></div></Modal.Header>
          <Modal.Body>
            <div className="ii-modal-farmer"><small>Inspection for</small><strong>{selectedFarmer?.farmer_name}</strong><span>{selectedFarmer?.far_id || selectedFarmer?.reg_no}</span></div>
            <Row className="g-3">
              <Col xs={12} md={6}><Form.Group><Form.Label>Inspection Date</Form.Label><Form.Control required type="date" value={inspectionForm.ins_date} onChange={e => setInspectionForm(v => ({...v, ins_date:e.target.value}))} /></Form.Group></Col>
              <Col xs={12} md={6}><Form.Group><Form.Label>Temperature (°C)</Form.Label><Form.Control required type="number" step="any" placeholder="Enter temperature" value={inspectionForm.temperature} onChange={e => setInspectionForm(v => ({...v,temperature:e.target.value}))} /></Form.Group></Col>
              <Col xs={12} md={6}><Form.Group><Form.Label>pH of Water</Form.Label><Form.Control required type="number" min="0" max="14" step="any" placeholder="pH range 0–14" value={inspectionForm.phwater} onChange={e => setInspectionForm(v => ({...v,phwater:e.target.value}))} /></Form.Group></Col>
              <Col xs={12} md={6}><Form.Group><Form.Label>Dissolved Oxygen</Form.Label><Form.Control required type="number" step="any" placeholder="Enter dissolved oxygen" value={inspectionForm.diss_oxygen} onChange={e => setInspectionForm(v => ({...v,diss_oxygen:e.target.value}))} /></Form.Group></Col>
              <Col xs={12} md={6}><Form.Group><Form.Label>Dissolved CO₂</Form.Label><Form.Control required type="number" step="any" placeholder="Enter dissolved carbon dioxide" value={inspectionForm.diss_co2} onChange={e => setInspectionForm(v => ({...v,diss_co2:e.target.value}))} /></Form.Group></Col>
              <Col xs={12} md={6}><Form.Group><Form.Label>Sunlight</Form.Label><Form.Select required value={sunlightValue} onChange={e => setInspectionForm(v => ({...v,sunlight:e.target.value}))}><option value="">Select availability</option><option value="Available">Available</option><option value="Not available">Not available</option>{hasLegacySunlightValue && <option value={sunlightValue} disabled>{sunlightValue} (existing value)</option>}</Form.Select></Form.Group></Col>
              <Col xs={12} md={4}><Form.Group><Form.Label>Ammonia</Form.Label><Form.Control required type="number" step="any" placeholder="Enter ammonia" value={inspectionForm.ammonia} onChange={e => setInspectionForm(v => ({...v,ammonia:e.target.value}))} /></Form.Group></Col>
              <Col xs={12} md={4}><Form.Group><Form.Label>Nitrate</Form.Label><Form.Control required type="number" step="any" placeholder="Enter nitrate" value={inspectionForm.nitrate} onChange={e => setInspectionForm(v => ({...v,nitrate:e.target.value}))} /></Form.Group></Col>
              <Col xs={12} md={4}><Form.Group><Form.Label>Total Dissolved Solids</Form.Label><Form.Control required type="number" step="any" placeholder="Enter dissolved solids" value={inspectionForm.diss_solids} onChange={e => setInspectionForm(v => ({...v,diss_solids:e.target.value}))} /></Form.Group></Col>
            </Row>
          </Modal.Body>
          <Modal.Footer><Button variant="light" onClick={() => setInspectionModal(false)}>Cancel</Button><Button className="ii-primary-btn" type="submit" disabled={saving}>{saving ? <Spinner size="sm" animation="border" /> : editingInspection ? "Update Inspection" : "Submit Inspection"}</Button></Modal.Footer>
        </Form>
      </Modal>

      <Modal show={!!deleteTarget} onHide={()=>setDeleteTarget(null)} centered className="ii-modal">
        <Modal.Header closeButton><Modal.Title>Confirm Delete</Modal.Title></Modal.Header>
        <Modal.Body className="ii-delete-body">Are you sure you want to delete this inspection record? This action cannot be undone.</Modal.Body>
        <Modal.Footer><Button variant="light" onClick={()=>setDeleteTarget(null)}>Cancel</Button><Button variant="danger" onClick={confirmDelete} disabled={saving}>{saving?<Spinner size="sm" animation="border"/>:"Delete"}</Button></Modal.Footer>
      </Modal>
    </div>
  );
}
