import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Badge, Button, Card, Col, Container, Form, Modal, Row, Spinner, Table } from "react-bootstrap";
import { FaEdit, FaPlus, FaRedoAlt, FaSave, FaSearch, FaTimes, FaTrashAlt, FaUsers } from "react-icons/fa";
import ADLeftNav from "../ADLeftNav";
import AdHeader from "../AdHeader";
import { useAuth } from "../../../../context/AuthContext";
import { apiUrl } from "../../../../api";
import "./FarmerList.css";

const FARMERS_LIST_API = apiUrl("farmers-district-list/");
const FARMERS_WRITE_API = apiUrl("farmers/");
const DISTRICT_SUMMARY_API = apiUrl("district-dashboard-summary/");
const BLOCKS_API = apiUrl("block-names/");
const EMPTY_FORM = {
  farmer_name: "",
  reg_no: "",
  password: "",
  mobile_num: "",
  district: "",
  block: "",
  adhar_num: "",
  grp_name: "",
  grp_reg_no: "",
  grp_mem_no: "",
  far_address: "",
  remark: "",
};

const unwrapList = (result) => {
  if (Array.isArray(result)) return result;
  if (Array.isArray(result?.data)) return result.data;
  if (Array.isArray(result?.results)) return result.results;
  return [];
};

const getDistrictName = (user) => {
  const district = user?.district ?? user?.district_name ?? user?.username;
  if (typeof district === "string") return district.trim();
  if (district && typeof district === "object") {
    return String(district.district || district.name || "").trim();
  }
  return "";
};

const FarmerList = () => {
  const { user, authenticatedFetch, loading: authLoading } = useAuth();
  const userDistrict = getDistrictName(user);
  const [loggedInDistrict, setLoggedInDistrict] = useState(userDistrict);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const [farmers, setFarmers] = useState([]);
  const [blocks, setBlocks] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [districtLoading, setDistrictLoading] = useState(true);
  const [blockLoading, setBlockLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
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

  const apiRequest = useCallback(async (url, options = {}) => {
    if (typeof authenticatedFetch !== "function") {
      throw new Error("Authentication is not ready. Please sign in again.");
    }
    const response = await authenticatedFetch(url, {
      ...options,
      credentials: "include",
      cache: "no-store",
      headers: {
        Accept: "application/json",
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
      },
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || result?.status === false || result?.success === false) {
      throw new Error(
        result?.detail || result?.message || result?.error ||
        `Request failed (${response.status}).`,
      );
    }
    return result;
  }, [authenticatedFetch]);

  const fetchFarmers = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setError("");
    try {
      const result = await apiRequest(`${FARMERS_LIST_API}?_refresh=${Date.now()}`);
      setFarmers(unwrapList(result));
    } catch (err) {
      setError(err.message || "Unable to load farmer list.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [apiRequest]);

  const fetchLoggedInDistrict = useCallback(async () => {
    setDistrictLoading(true);
    try {
      const result = await apiRequest(DISTRICT_SUMMARY_API);
      const districtFromSummary = getDistrictName({
        district: result?.data?.district ?? result?.district,
        district_name: result?.data?.district_name ?? result?.district_name,
      });
      const district = districtFromSummary || userDistrict;
      if (!district) throw new Error("The logged-in district could not be determined.");
      setLoggedInDistrict(district);
    } catch (err) {
      if (userDistrict) {
        setLoggedInDistrict(userDistrict);
      } else {
        setLoggedInDistrict("");
        setError(err.message || "Unable to load the logged-in district.");
      }
    } finally {
      setDistrictLoading(false);
    }
  }, [apiRequest, userDistrict]);

  const fetchBlocks = useCallback(async (district) => {
    if (!district) {
      setBlocks([]);
      return;
    }
    setBlockLoading(true);
    try {
      const result = await apiRequest(`${BLOCKS_API}?district=${encodeURIComponent(district)}`);
      setBlocks(unwrapList(result).map((item) => item.project_name || item.block).filter(Boolean));
    } catch (err) {
      setBlocks([]);
      setError(err.message || "Unable to load blocks.");
    } finally {
      setBlockLoading(false);
    }
  }, [apiRequest]);

  useEffect(() => {
    if (!authLoading) {
      fetchFarmers();
      fetchLoggedInDistrict();
    }
  }, [authLoading, fetchFarmers, fetchLoggedInDistrict, user?.id]);

  useEffect(() => {
    if (formOpen && form.district) fetchBlocks(form.district);
    else setBlocks([]);
  }, [formOpen, form.district, fetchBlocks]);

  const openCreate = () => {
    setForm({ ...EMPTY_FORM, district: loggedInDistrict });
    setEditingId(null);
    setFieldErrors({});
    setError("");
    setSuccess("");
    setFormOpen(true);
  };

  const closeForm = () => {
    if (saving) return;
    setFormOpen(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
    setBlocks([]);
    setFieldErrors({});
  };

  const editFarmer = (farmer) => {
    setEditingId(farmer.id);
    setForm({
      farmer_name: farmer.farmer_name || "",
      reg_no: farmer.reg_no || "",
      password: "",
      mobile_num: farmer.mobile_num || "",
      district: loggedInDistrict || farmer.district || "",
      block: farmer.block || "",
      adhar_num: farmer.adhar_num || "",
      grp_name: farmer.grp_name || "",
      grp_reg_no: farmer.grp_reg_no || "",
      grp_mem_no: farmer.grp_mem_no || "",
      far_address: farmer.far_address || "",
      remark: farmer.remark || "",
    });
    setFieldErrors({});
    setError("");
    setSuccess("");
    setFormOpen(true);
  };

  const changeField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: "" }));
  };

  const validate = () => {
    const errors = {};
    const values = form;
    const groupProvided = Boolean(values.grp_name.trim() || values.grp_reg_no.trim() || values.grp_mem_no);
    if (!values.farmer_name.trim() || values.farmer_name.trim().length < 2 || values.farmer_name.trim().length > 100) {
      errors.farmer_name = "Enter a farmer name between 2 and 100 characters.";
    }
    if (!/^[A-Za-z0-9][A-Za-z0-9/-]{3,39}$/.test(values.reg_no.trim())) {
      errors.reg_no = "Enter a valid registration number (4–40 characters).";
    }
    if (!/^[6-9]\d{9}$/.test(values.mobile_num.trim())) {
      errors.mobile_num = "Enter a valid 10-digit mobile number.";
    }
    if (!values.district) errors.district = "Select a district.";
    if (!values.block) errors.block = "Select a block.";
    if (!editingId && !values.password) errors.password = "Password is required for a new farmer.";
    if (values.password && (
      values.password.length < 8 ||
      !/[A-Z]/.test(values.password) ||
      !/[a-z]/.test(values.password) ||
      !/\d/.test(values.password) ||
      !/[^A-Za-z0-9]/.test(values.password)
    )) {
      errors.password = "Use 8+ characters with uppercase, lowercase, a number, and a symbol.";
    }
    if (values.adhar_num && !/^[2-9]\d{11}$/.test(values.adhar_num)) {
      errors.adhar_num = "Enter a valid 12-digit Aadhaar number.";
    }
    if (groupProvided && !values.grp_name.trim()) errors.grp_name = "Group name is required with group details.";
    if (groupProvided && !values.grp_reg_no.trim()) errors.grp_reg_no = "Group registration number is required with group details.";
    if (groupProvided && (!/^\d+$/.test(values.grp_mem_no) || Number(values.grp_mem_no) < 1)) {
      errors.grp_mem_no = "Enter a valid group member count.";
    }
    if (values.grp_name.length > 150) errors.grp_name = "Group name cannot exceed 150 characters.";
    if (values.grp_reg_no.length > 50) errors.grp_reg_no = "Group registration number cannot exceed 50 characters.";
    if (values.far_address.trim() && (values.far_address.trim().length < 5 || values.far_address.length > 250)) {
      errors.far_address = "Address must be 5–250 characters.";
    }
    if (values.remark.length > 500) errors.remark = "Remark cannot exceed 500 characters.";
    setFieldErrors(errors);
    return errors;
  };

  const saveFarmer = async (event) => {
    event.preventDefault();
    if (!loggedInDistrict || districtLoading) {
      setError("The logged-in district is still loading or unavailable.");
      return;
    }
    if (Object.keys(validate()).length) {
      setError("Please correct the highlighted fields before saving.");
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    const payload = { ...form };
    ["farmer_name", "reg_no", "mobile_num", "district", "block", "adhar_num", "grp_name", "grp_reg_no", "grp_mem_no", "far_address", "remark"]
      .forEach((key) => { payload[key] = String(payload[key] || "").trim(); });
    payload.district = editingId ? form.district.trim() : loggedInDistrict;
    if (!payload.password) delete payload.password;
    if (editingId) payload.id = editingId;

    try {
      await apiRequest(FARMERS_WRITE_API, {
        method: editingId ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });
      setSuccess(editingId ? "Farmer updated successfully." : "Farmer added successfully.");
      setFormOpen(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
      setFieldErrors({});
      await fetchFarmers(true);
    } catch (err) {
      setError(err.message || "Unable to save farmer.");
    } finally {
      setSaving(false);
    }
  };

  const deleteFarmer = async () => {
    if (!deleteTarget?.id) return;
    setDeleting(true);
    setError("");
    setSuccess("");
    try {
      await apiRequest(FARMERS_WRITE_API, {
        method: "DELETE",
        body: JSON.stringify({ farmer_ids: [deleteTarget.id] }),
      });
      setDeleteTarget(null);
      if (String(editingId) === String(deleteTarget.id)) closeForm();
      setSuccess("Farmer deleted successfully.");
      await fetchFarmers(true);
    } catch (err) {
      setError(err.message || "Unable to delete farmer.");
    } finally {
      setDeleting(false);
    }
  };

  const availableBlocks = useMemo(() => [...new Set(farmers.map(f => f.block).filter(Boolean))].sort((a,b) => a.localeCompare(b)), [farmers]);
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
            <div className="farmer-heading-actions">
              <Button variant="primary" size="sm" className="farmer-add-btn" onClick={openCreate} disabled={districtLoading || !loggedInDistrict || authLoading}>
                <FaPlus /> Add Farmer
              </Button>
              <Button variant="outline-primary" size="sm" className="farmer-refresh-btn" onClick={() => fetchFarmers(true)} disabled={loading || refreshing}>
                {refreshing ? <Spinner size="sm" animation="border" /> : <FaRedoAlt />} Refresh
              </Button>
            </div>
          </div>
          {error && <Alert variant="danger" dismissible onClose={() => setError("")} className="farmer-alert">{error}</Alert>}
          {success && <Alert variant="success" dismissible onClose={() => setSuccess("")} className="farmer-alert">{success}</Alert>}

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
                  <option value="all">All Blocks</option>{availableBlocks.map(block => <option key={block} value={block}>{block}</option>)}
                </Form.Select>
                <Form.Select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} aria-label="Filter by status">
                  <option value="all">All Statuses</option><option value="approved">Approved</option><option value="unapproved">Unapproved</option>
                </Form.Select>
              </div>
            </Card.Header>
            <div className="farmer-table-scroll">
              <Table className="farmer-table mb-0" responsive={false}>
                <thead><tr><th className="farmer-sno">S.No.</th><th>Society / Farmer Name</th><th>Reg. No.</th><th>Mobile No.</th><th>Block</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  {loading || authLoading ? <tr><td colSpan={7} className="farmer-state-cell"><Spinner size="sm" animation="border" /> Loading farmer records...</td></tr>
                    : filteredFarmers.length === 0 ? <tr><td colSpan={7} className="farmer-state-cell">No farmer records found for the selected filters.</td></tr>
                    : filteredFarmers.map((farmer, index) => {
                      const status = String(farmer.status || "unknown").toLowerCase();
                      return <tr key={farmer.id}>
                        <td className="farmer-sno">{index + 1}</td>
                        <td className="farmer-name">{farmer.farmer_name || "—"}</td>
                        <td>{farmer.reg_no || "—"}</td><td className="farmer-mobile">{farmer.mobile_num || "—"}</td>
                        <td>{farmer.block || "—"}</td>
                        <td><Badge className={`farmer-status farmer-status-${status.replace(/[^a-z0-9-]/g, "")}`}>{status === "unknown" ? "Unknown" : status.charAt(0).toUpperCase() + status.slice(1)}</Badge></td>
                        <td><div className="farmer-row-actions">
                          <Button size="sm" variant="outline-primary" onClick={() => editFarmer(farmer)} aria-label={`Edit ${farmer.farmer_name}`}><FaEdit /></Button>
                          <Button size="sm" variant="outline-danger" onClick={() => setDeleteTarget(farmer)} aria-label={`Delete ${farmer.farmer_name}`}><FaTrashAlt /></Button>
                        </div></td>
                      </tr>;
                    })}
                </tbody>
              </Table>
            </div>
            <Card.Footer className="farmer-table-footer"><span>Showing {filteredFarmers.length} farmer(s)</span><span>District: {farmers[0]?.district || "—"}</span></Card.Footer>
          </Card>
        </Container>
      </div>
      <Modal show={formOpen} onHide={closeForm} centered size="xl" className="farmer-entry-modal">
        <Modal.Header closeButton>
          <div>
            <span className="farmer-eyebrow">{editingId ? "UPDATE RECORD" : "NEW REGISTRATION"}</span>
            <Modal.Title>{editingId ? "Edit Farmer Information" : "Add New Farmer"}</Modal.Title>
          </div>
        </Modal.Header>
        <Form onSubmit={saveFarmer} noValidate>
          <Modal.Body>
            <section className="farmer-entry-section">
              <h3>Farmer details</h3>
              <Row className="g-3">
                <Col md={6} xl={4}><Form.Group><Form.Label>Farmer Name <b>*</b></Form.Label><Form.Control value={form.farmer_name} onChange={(event) => changeField("farmer_name", event.target.value)} isInvalid={!!fieldErrors.farmer_name} maxLength={100} /><Form.Control.Feedback type="invalid">{fieldErrors.farmer_name}</Form.Control.Feedback></Form.Group></Col>
                <Col md={6} xl={4}><Form.Group><Form.Label>Registration Number <b>*</b></Form.Label><Form.Control value={form.reg_no} onChange={(event) => changeField("reg_no", event.target.value.toUpperCase())} isInvalid={!!fieldErrors.reg_no} maxLength={40} /><Form.Control.Feedback type="invalid">{fieldErrors.reg_no}</Form.Control.Feedback></Form.Group></Col>
                <Col md={6} xl={4}><Form.Group><Form.Label>Mobile Number <b>*</b></Form.Label><Form.Control type="tel" inputMode="numeric" value={form.mobile_num} onChange={(event) => changeField("mobile_num", event.target.value.replace(/\D/g, "").slice(0, 10))} isInvalid={!!fieldErrors.mobile_num} maxLength={10} /><Form.Control.Feedback type="invalid">{fieldErrors.mobile_num}</Form.Control.Feedback></Form.Group></Col>
                <Col md={6} xl={4}><Form.Group><Form.Label>District <b>*</b></Form.Label><Form.Control value={districtLoading ? "Loading district..." : form.district || loggedInDistrict} isInvalid={!districtLoading && !loggedInDistrict} disabled readOnly required /><Form.Control.Feedback type="invalid">The logged-in district is unavailable.</Form.Control.Feedback></Form.Group></Col>
                <Col md={6} xl={4}><Form.Group><Form.Label>Block <b>*</b></Form.Label><Form.Select value={form.block} onChange={(event) => changeField("block", event.target.value)} isInvalid={!!fieldErrors.block} disabled={!form.district || blockLoading}><option value="">{blockLoading ? "Loading blocks..." : "Select block"}</option>{blocks.map((block) => <option key={block} value={block}>{block}</option>)}</Form.Select><Form.Control.Feedback type="invalid">{fieldErrors.block}</Form.Control.Feedback></Form.Group></Col>
                <Col md={6} xl={4}><Form.Group><Form.Label>Aadhaar Number</Form.Label><Form.Control inputMode="numeric" value={form.adhar_num} onChange={(event) => changeField("adhar_num", event.target.value.replace(/\D/g, "").slice(0, 12))} isInvalid={!!fieldErrors.adhar_num} maxLength={12} /><Form.Control.Feedback type="invalid">{fieldErrors.adhar_num}</Form.Control.Feedback></Form.Group></Col>
                <Col md={6} xl={4}><Form.Group><Form.Label>Password {editingId ? "(leave blank to keep current)" : <b>*</b>}</Form.Label><Form.Control type="password" autoComplete="new-password" value={form.password} onChange={(event) => changeField("password", event.target.value)} isInvalid={!!fieldErrors.password} required={!editingId} /><Form.Text>Use at least 8 characters with uppercase, lowercase, a number, and a symbol.</Form.Text><Form.Control.Feedback type="invalid">{fieldErrors.password}</Form.Control.Feedback></Form.Group></Col>
              </Row>
            </section>
            <section className="farmer-entry-section">
              <h3>Society / group details</h3>
              <Row className="g-3">
                <Col md={6} xl={4}><Form.Group><Form.Label>Society / Group Name</Form.Label><Form.Control value={form.grp_name} onChange={(event) => changeField("grp_name", event.target.value)} isInvalid={!!fieldErrors.grp_name} maxLength={150} /><Form.Control.Feedback type="invalid">{fieldErrors.grp_name}</Form.Control.Feedback></Form.Group></Col>
                <Col md={6} xl={4}><Form.Group><Form.Label>Group Registration Number</Form.Label><Form.Control value={form.grp_reg_no} onChange={(event) => changeField("grp_reg_no", event.target.value.toUpperCase())} isInvalid={!!fieldErrors.grp_reg_no} maxLength={50} /><Form.Control.Feedback type="invalid">{fieldErrors.grp_reg_no}</Form.Control.Feedback></Form.Group></Col>
                <Col md={6} xl={4}><Form.Group><Form.Label>Group Members</Form.Label><Form.Control type="number" min="1" step="1" value={form.grp_mem_no} onChange={(event) => changeField("grp_mem_no", event.target.value)} isInvalid={!!fieldErrors.grp_mem_no} /><Form.Control.Feedback type="invalid">{fieldErrors.grp_mem_no}</Form.Control.Feedback></Form.Group></Col>
                <Col md={8}><Form.Group><Form.Label>Farmer Address</Form.Label><Form.Control as="textarea" rows={2} value={form.far_address} onChange={(event) => changeField("far_address", event.target.value)} isInvalid={!!fieldErrors.far_address} maxLength={250} /><Form.Control.Feedback type="invalid">{fieldErrors.far_address}</Form.Control.Feedback></Form.Group></Col>
                <Col md={4}><Form.Group><Form.Label>Remark</Form.Label><Form.Control as="textarea" rows={2} value={form.remark} onChange={(event) => changeField("remark", event.target.value)} isInvalid={!!fieldErrors.remark} maxLength={500} /><Form.Control.Feedback type="invalid">{fieldErrors.remark}</Form.Control.Feedback></Form.Group></Col>
              </Row>
            </section>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="outline-secondary" onClick={closeForm} disabled={saving}><FaTimes /> Cancel</Button>
            <Button type="submit" className="farmer-entry-save" disabled={saving || authLoading}>{saving ? <Spinner size="sm" animation="border" /> : editingId ? <FaSave /> : <FaPlus />}{editingId ? " Save Changes" : " Add Farmer"}</Button>
          </Modal.Footer>
        </Form>
      </Modal>
      <Modal show={!!deleteTarget} onHide={() => !deleting && setDeleteTarget(null)} centered size="sm">
        <Modal.Header closeButton><Modal.Title>Delete Farmer</Modal.Title></Modal.Header>
        <Modal.Body>Delete <strong>{deleteTarget?.farmer_name}</strong>? This action cannot be undone.</Modal.Body>
        <Modal.Footer>
          <Button variant="outline-secondary" onClick={() => setDeleteTarget(null)} disabled={deleting}>Cancel</Button>
          <Button variant="danger" onClick={deleteFarmer} disabled={deleting}>{deleting ? <Spinner size="sm" animation="border" /> : <FaTrashAlt />} Delete</Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default FarmerList;
