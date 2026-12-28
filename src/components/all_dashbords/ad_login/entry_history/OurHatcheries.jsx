import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Button, Card, Col, Container, Form, Modal, Row, Spinner, Table } from "react-bootstrap";
import { FaEdit, FaFish, FaPlus, FaRedoAlt, FaSave, FaTimes, FaTrashAlt } from "react-icons/fa";
import ADLeftNav from "../ADLeftNav";
import AdHeader from "../AdHeader";
import { useAuth } from "../../../../context/AuthContext";
import { apiUrl } from "../../../../api";
import "./OurHatcheries.css";

const HATCHERY_LIST_API = apiUrl("district/hatchery/");
const HATCHERY_WRITE_API = apiUrl("hatchery/");
const DISTRICT_SUMMARY_API = apiUrl("district-dashboard-summary/");
const EMPTY_FORM = { district: "", hatchery_name: "" };

const getDistrictName = (user) => {
  const district = user?.district ?? user?.district_name ?? user?.username;
  if (typeof district === "string") return district.trim();
  if (district && typeof district === "object") {
    return String(district.district || district.name || "").trim();
  }
  return "";
};

const getErrorMessage = (data, fallback) =>
  typeof data === "string" ? data : data?.detail || data?.message || data?.error || fallback;

const unwrapHatcheries = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.results)) return payload.results;
  if (Array.isArray(payload?.districts)) return payload.districts;
  if (payload?.data && typeof payload.data === "object") return [payload.data];
  if (payload && typeof payload === "object" && payload.id) return [payload];
  return [];
};

const OurHatcheries = () => {
  const { user, authenticatedFetch, loading: authLoading } = useAuth();
  const userDistrict = getDistrictName(user);
  const [loggedInDistrict, setLoggedInDistrict] = useState(userDistrict);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const [hatcheries, setHatcheries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [districtLoading, setDistrictLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [activeFilter, setActiveFilter] = useState("all");
  const [editingHatchery, setEditingHatchery] = useState(null);
  const [hatcheryModalOpen, setHatcheryModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});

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
        "Cache-Control": "no-cache",
        ...options.headers
      }
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(getErrorMessage(data, `Request failed (${response.status}).`));
    if (data?.status === false || data?.success === false) {
      throw new Error(getErrorMessage(data, "The server could not complete the request."));
    }
    return data;
  }, [authenticatedFetch]);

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

  const fetchHatcheries = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setError("");
    try {
      const separator = HATCHERY_LIST_API.includes("?") ? "&" : "?";
      const hatcheryResult = await apiRequest(`${HATCHERY_LIST_API}${separator}_refresh=${Date.now()}`);
      setHatcheries(unwrapHatcheries(hatcheryResult));
    } catch (err) {
      setError(err.message || "Unable to fetch hatchery details.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [apiRequest]);

  useEffect(() => {
    if (!authLoading) {
      fetchHatcheries();
      fetchLoggedInDistrict();
    }
  }, [authLoading, user?.id, fetchHatcheries, fetchLoggedInDistrict]);

  const validate = (values = form) => {
    const errors = {};
    if (!values.district.trim()) errors.district = "District is required.";
    if (!values.hatchery_name.trim()) errors.hatchery_name = "Hatchery name is required.";
    else if (values.hatchery_name.trim().length < 3 || values.hatchery_name.trim().length > 150) {
      errors.hatchery_name = "Hatchery name must be between 3 and 150 characters.";
    }
    return errors;
  };

  const openEdit = (item) => {
    setEditingHatchery(item);
    setForm({
      district: loggedInDistrict || item.district || "",
      hatchery_name: item.hatchery_name || ""
    });
    setHatcheryModalOpen(true);
    setFieldErrors({});
    setError("");
    setSuccess("");
  };

  const closeEdit = () => {
    if (saving) return;
    setHatcheryModalOpen(false);
    setEditingHatchery(null);
    setForm(EMPTY_FORM);
    setFieldErrors({});
  };

  const openCreate = () => {
    setEditingHatchery(null);
    setForm({ ...EMPTY_FORM, district: loggedInDistrict });
    setFieldErrors({});
    setError("");
    setSuccess("");
    setHatcheryModalOpen(true);
  };

  const changeField = (field, value) => {
    setForm(previous => ({ ...previous, [field]: value }));
    setFieldErrors(previous => ({ ...previous, [field]: "" }));
  };

  const saveHatchery = async (event) => {
    event.preventDefault();
    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;
    if (!loggedInDistrict || districtLoading) {
      setError("The logged-in district is still loading or unavailable.");
      return;
    }
    if (editingHatchery && !editingHatchery.id) {
      setError("Hatchery ID is missing. This record cannot be updated.");
      return;
    }
    const payload = {
      district: (editingHatchery ? form.district : loggedInDistrict).trim(),
      hatchery_name: form.hatchery_name.trim(),
    };

    setSaving(true);
    setError("");
    setSuccess("");
    try {
      if (editingHatchery) {
        await apiRequest(HATCHERY_LIST_API, {
          method: "PUT",
          body: JSON.stringify({ id: editingHatchery.id, ...payload }),
        });
        setSuccess("Hatchery details updated successfully.");
      } else {
        await apiRequest(HATCHERY_WRITE_API, {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setSuccess("New hatchery added successfully.");
      }
      closeEdit();
      await fetchHatcheries(true);
    } catch (err) {
      setError(err.message || "Unable to save hatchery details.");
    } finally {
      setSaving(false);
    }
  };

  const removeHatchery = async () => {
    if (!deleteTarget?.id) return;
    setDeleting(true);
    setError("");
    setSuccess("");
    try {
      await apiRequest(HATCHERY_WRITE_API, {
        method: "DELETE",
        body: JSON.stringify({ hatchery_ids: [deleteTarget.id] }),
      });
      setDeleteTarget(null);
      if (String(editingHatchery?.id) === String(deleteTarget.id)) closeEdit();
      setSuccess("Hatchery deleted successfully.");
      await fetchHatcheries(true);
    } catch (err) {
      setError(err.message || "Unable to delete hatchery.");
    } finally {
      setDeleting(false);
    }
  };

  const filteredHatcheries = useMemo(() => {
    const query = search.trim().toLowerCase();
    return hatcheries.filter(item => {
      const status = String(item.status || "").toLowerCase();
      const active = Boolean(item.hatc_is_active);
      const statusMatch = statusFilter === "all" || status === statusFilter;
      const activeMatch = activeFilter === "all" ||
        (activeFilter === "active" && active) || (activeFilter === "inactive" && !active);
      const searchMatch = !query || [item.hatchery_name, item.district, item.block, item.hatchery_type]
        .some(value => String(value || "").toLowerCase().includes(query));
      return statusMatch && activeMatch && searchMatch;
    });
  }, [hatcheries, search, statusFilter, activeFilter]);

  const approvedCount = hatcheries.filter(item => String(item.status).toLowerCase() === "approved").length;
  const activeCount = hatcheries.filter(item => Boolean(item.hatc_is_active)).length;
  const totalArea = hatcheries.reduce((sum, item) => sum + (Number(item.area_in_hect) || 0), 0);

  return (
    <div className="dashboard-container hatchery-dashboard">
      <ADLeftNav sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} isMobile={isMobile} isTablet={isTablet} />
      <div className="main-content-dash">
        <AdHeader toggleSidebar={() => setSidebarOpen(value => !value)} />
        <Container fluid className="dashboard-box mt-3 hatchery-page">
          <div className="hatchery-page-heading">
            <div className="hatchery-title-group">
              <span className="hatchery-eyebrow">FISHERIES MANAGEMENT</span>
              <h1><FaFish /> Our Hatcheries</h1>
              <p>View hatchery information and maintain existing hatchery records.</p>
            </div>
            <div className="hatchery-heading-actions">
              <Button variant="primary" size="sm" className="hatchery-add-btn" onClick={openCreate} disabled={districtLoading || !loggedInDistrict || authLoading}>
                <FaPlus /> Add Hatchery
              </Button>
              <Button variant="outline-primary" size="sm" className="hatchery-refresh-btn"
                onClick={() => fetchHatcheries(true)} disabled={loading || refreshing || authLoading}>
                {refreshing ? <Spinner size="sm" animation="border" /> : <FaRedoAlt />} Refresh
              </Button>
            </div>
          </div>

          {error && <Alert variant="danger" dismissible className="hatchery-alert" onClose={() => setError("")}>{error}</Alert>}
          {success && <Alert variant="success" dismissible className="hatchery-alert" onClose={() => setSuccess("")}>{success}</Alert>}

          <Row className="g-3 hatchery-stat-row">
            <Col sm={6} xl={3}><Card className="hatchery-stat-card"><Card.Body><span>Total Hatcheries</span><strong>{hatcheries.length}</strong></Card.Body></Card></Col>
            <Col sm={6} xl={3}><Card className="hatchery-stat-card approved"><Card.Body><span>Approved</span><strong>{approvedCount}</strong></Card.Body></Card></Col>
            <Col sm={6} xl={3}><Card className="hatchery-stat-card active"><Card.Body><span>Active Hatcheries</span><strong>{activeCount}</strong></Card.Body></Card></Col>
            <Col sm={6} xl={3}><Card className="hatchery-stat-card area"><Card.Body><span>Total Area</span><strong>{totalArea.toFixed(2)} <small>ha</small></strong></Card.Body></Card></Col>
          </Row>

          <Card className="hatchery-list-card">
            <Card.Header className="hatchery-toolbar">
              <div><span className="hatchery-section-label">HATCHERY REGISTER</span><h2>Hatchery Details</h2><small>{filteredHatcheries.length} of {hatcheries.length} records</small></div>
              <div className="hatchery-filters">
                <Form.Control type="search" placeholder="Search hatchery, district or block..." value={search} onChange={e => setSearch(e.target.value)} />
                <Form.Select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                  <option value="all">All Approval Status</option><option value="approved">Approved</option><option value="pending">Pending</option><option value="unapproved">Unapproved</option>
                </Form.Select>
                <Form.Select value={activeFilter} onChange={e => setActiveFilter(e.target.value)}>
                  <option value="all">All Activity</option><option value="active">Active</option><option value="inactive">Inactive</option>
                </Form.Select>
              </div>
            </Card.Header>
            <div className="hatchery-table-wrap">
              <Table className="hatchery-table mb-0">
                <thead><tr><th>S.No.</th><th>Hatchery Name</th><th>District</th><th>Block</th><th>Type</th><th>Area (Hectare)</th><th>Approval Status</th><th>Activity</th><th>Action</th></tr></thead>
                <tbody>
                  {loading || authLoading ? (
                    <tr><td colSpan={9} className="hatchery-state"><Spinner size="sm" animation="border" /> Loading hatchery records...</td></tr>
                  ) : filteredHatcheries.length === 0 ? (
                    <tr><td colSpan={9} className="hatchery-state">No hatchery records found.</td></tr>
                  ) : filteredHatcheries.map((item, index) => {
                    const statusKey = String(item.status || "pending").trim().toLowerCase();
                    const statusClass = ["approved", "pending", "unapproved"].includes(statusKey) ? statusKey : "unknown";
                    const active = Boolean(item.hatc_is_active);
                    return <tr key={item.id}>
                      <td>{index + 1}</td><td className="hatchery-name-cell">{item.hatchery_name || "—"}</td>
                      <td>{item.district || "—"}</td><td>{item.block || "—"}</td><td>{item.hatchery_type || "—"}</td>
                      <td>{Number(item.area_in_hect || 0).toFixed(2)}</td>
                      <td><span className={`hatchery-status-badge ${statusClass}`}>{item.status || "Pending"}</span></td>
                      <td><span className={`hatchery-active-badge ${active ? "active" : "inactive"}`}>{active ? "Active" : "Inactive"}</span></td>
                      <td className="hatchery-action-cell">
                        <div className="hatchery-row-actions">
                          <Button size="sm" variant="outline-primary" className="hatchery-edit-btn" onClick={() => openEdit(item)} aria-label={`Edit ${item.hatchery_name}`}><FaEdit /></Button>
                          <Button size="sm" variant="outline-danger" className="hatchery-delete-row-btn" onClick={() => setDeleteTarget(item)} aria-label={`Delete ${item.hatchery_name}`}><FaTrashAlt /></Button>
                        </div>
                      </td>
                    </tr>;
                  })}
                </tbody>
              </Table>
            </div>
            <Card.Footer className="hatchery-footer">
              <span>Total records: <strong>{hatcheries.length}</strong></span><span>Approved: <strong>{approvedCount}</strong></span>
              <span>Active: <strong>{activeCount}</strong></span><span>Total area: <strong>{totalArea.toFixed(2)} ha</strong></span>
            </Card.Footer>
          </Card>
        </Container>
      </div>

      <Modal show={hatcheryModalOpen} onHide={closeEdit} centered size="md" className="hatchery-edit-modal">
        <Modal.Header closeButton><div><span className="hatchery-section-label">{editingHatchery ? "UPDATE RECORD" : "NEW RECORD"}</span><Modal.Title>{editingHatchery ? "Edit Hatchery Details" : "Add New Hatchery"}</Modal.Title></div></Modal.Header>
        <Form onSubmit={saveHatchery} noValidate>
          <Modal.Body>
            <Row className="g-3">
              <Col md={6}><Form.Group><Form.Label>Hatchery Name <b>*</b></Form.Label><Form.Control value={form.hatchery_name} onChange={e => changeField("hatchery_name", e.target.value)} isInvalid={!!fieldErrors.hatchery_name} maxLength={200} required placeholder="Enter hatchery name" /><Form.Control.Feedback type="invalid">{fieldErrors.hatchery_name}</Form.Control.Feedback></Form.Group></Col>
              <Col md={6}><Form.Group><Form.Label>District <b>*</b></Form.Label><Form.Control value={districtLoading ? "Loading district..." : form.district || loggedInDistrict} isInvalid={!districtLoading && !loggedInDistrict} disabled readOnly required /><Form.Control.Feedback type="invalid">The logged-in district is unavailable.</Form.Control.Feedback></Form.Group></Col>
            </Row>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="outline-secondary" className="hatchery-cancel-btn" onClick={closeEdit} disabled={saving}><FaTimes /> Cancel</Button>
            <Button type="submit" className="hatchery-save-btn" disabled={saving}>{saving ? <Spinner size="sm" animation="border" /> : editingHatchery ? <FaSave /> : <FaPlus />} {editingHatchery ? "Save Changes" : "Add Hatchery"}</Button>
          </Modal.Footer>
        </Form>
      </Modal>
      <Modal show={!!deleteTarget} onHide={() => !deleting && setDeleteTarget(null)} centered size="sm" className="hatchery-edit-modal">
        <Modal.Header closeButton><Modal.Title>Delete Hatchery</Modal.Title></Modal.Header>
        <Modal.Body>Delete <strong>{deleteTarget?.hatchery_name}</strong>? This action cannot be undone.</Modal.Body>
        <Modal.Footer>
          <Button variant="outline-secondary" onClick={() => setDeleteTarget(null)} disabled={deleting}>Cancel</Button>
          <Button variant="danger" onClick={removeHatchery} disabled={deleting}>{deleting ? <Spinner size="sm" animation="border" /> : <FaTrashAlt />} Delete</Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default OurHatcheries;
