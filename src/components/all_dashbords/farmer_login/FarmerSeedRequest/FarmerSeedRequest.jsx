import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Badge, Button, Card, Col, Container, Form, Modal, Row, Spinner, Table } from "react-bootstrap";
import { FaEdit, FaFish, FaInfoCircle, FaListUl, FaPlus, FaRedoAlt, FaSeedling, FaSave } from "react-icons/fa";
import FarmerHeader from "../FarmerHeader";
import FarmerLeftNav from "../FarmerLeftNav";
import { useAuth } from "../../../../context/AuthContext";
import { apiUrl } from "../../../../api";
import "./FarmerSeedRequest.css";

const SEED_REQUEST_API = apiUrl("farmer-seed-request/");
const FISH_LIST_API = apiUrl("fish-list/");
const EMPTY_FORM = { fish_name: "", fish_size: "", seed_quan: "" };

const getErrorMessage = (data, fallback) =>
  typeof data === "string" ? data : data?.detail || data?.message || data?.error || fallback;

const unwrap = payload => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.results)) return payload.results;
  if (payload?.data && typeof payload.data === "object") return [payload.data];
  if (payload && typeof payload === "object" && payload.id) return [payload];
  return [];
};

const FarmerSeedRequest = () => {
  const { user, authenticatedFetch, loading: authLoading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const [fishList, setFishList] = useState([]);
  const [requests, setRequests] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(true);
  const [loadingFish, setLoadingFish] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");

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
    if (!response.ok || data?.success === false || data?.status === false) {
      throw new Error(getErrorMessage(data, `Request failed (${response.status}).`));
    }
    return data;
  }, [authenticatedFetch]);

  const fetchFish = useCallback(async () => {
    setLoadingFish(true);
    try {
      const payload = await apiRequest(`${FISH_LIST_API}${FISH_LIST_API.includes("?") ? "&" : "?"}_=${Date.now()}`);
      setFishList(unwrap(payload).filter(fish => fish.is_active !== false));
    } catch (err) {
      setFishList([]);
      setError(err.message || "Unable to load fish list.");
    } finally {
      setLoadingFish(false);
    }
  }, [apiRequest]);

  const fetchRequests = useCallback(async (refresh = false) => {
    refresh ? setRefreshing(true) : setLoading(true);
    try {
      const payload = await apiRequest(`${SEED_REQUEST_API}${SEED_REQUEST_API.includes("?") ? "&" : "?"}_=${Date.now()}`);
      setRequests(unwrap(payload));
    } catch (err) {
      setRequests([]);
      setError(err.message || "Unable to fetch seed requests.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [apiRequest]);

  useEffect(() => {
    if (!authLoading) {
      fetchFish();
      fetchRequests();
    }
  }, [authLoading, user?.id, fetchFish, fetchRequests]);

  const changeForm = (field, value) => setForm(prev => ({ ...prev, [field]: value }));

  const validate = values => {
    const errors = {};
    if (!values.fish_name) errors.fish_name = "Please select a fish.";
    if (!values.fish_size.trim()) errors.fish_size = "Fish size is required.";
    if (values.seed_quan === "" || !Number.isInteger(Number(values.seed_quan)) || Number(values.seed_quan) <= 0) {
      errors.seed_quan = "Enter a whole quantity greater than zero.";
    }
    return errors;
  };

  const submitRequest = async event => {
    event.preventDefault();
    const errors = validate(form);
    if (Object.keys(errors).length) {
      setError(Object.values(errors)[0]);
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      await apiRequest(SEED_REQUEST_API, {
        method: "POST",
        body: JSON.stringify({
          fish_name: form.fish_name,
          fish_size: form.fish_size.trim(),
          seed_quan: Number(form.seed_quan)
        })
      });
      setForm(EMPTY_FORM);
      setSuccess("Seed request submitted successfully. Its initial status is Pending.");
      await fetchRequests(true);
    } catch (err) {
      setError(err.message || "Unable to submit seed request.");
    } finally {
      setSaving(false);
    }
  };

  const openEdit = request => {
    setEditing(request);
    setEditForm({
      fish_name: request.fish_name || "",
      fish_size: request.fish_size || "",
      seed_quan: String(request.seed_quan ?? "")
    });
  };

  const saveEdit = async event => {
    event.preventDefault();
    const errors = validate(editForm);
    if (Object.keys(errors).length) {
      setError(Object.values(errors)[0]);
      return;
    }
    setUpdating(true);
    setError("");
    setSuccess("");
    try {
      await apiRequest(SEED_REQUEST_API, {
        method: "PUT",
        body: JSON.stringify({
          id: editing.id,
          fish_name: editForm.fish_name,
          fish_size: editForm.fish_size.trim(),
          seed_quan: Number(editForm.seed_quan)
        })
      });
      setEditing(null);
      setSuccess("Seed request updated successfully.");
      await fetchRequests(true);
    } catch (err) {
      setError(err.message || "Unable to update seed request.");
    } finally {
      setUpdating(false);
    }
  };

  const filteredRequests = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return requests;
    return requests.filter(item =>
      [item.fish_name, item.fish_size, item.far_id, item.status, item.remark]
        .some(value => String(value || "").toLowerCase().includes(query))
    );
  }, [requests, search]);

  const farmerId = requests.find(item => item.far_id)?.far_id || user?.far_id || user?.farmer_id || "";
  const toggleSidebar = () => setSidebarOpen(value => !value);

  const statusBadge = status => {
    const value = String(status || "pending").toLowerCase();
    const variant = value === "approved" || value === "allotted" ? "success" :
      value === "rejected" ? "danger" : value === "pending" ? "warning" : "secondary";
    return <Badge bg={variant} className={`farmer-seed-status ${value}`}>{value}</Badge>;
  };

  return (
    <div className="dashboard-container farmer-seed-dashboard">
      <FarmerLeftNav sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} isMobile={isMobile} isTablet={isTablet} />
      <div className="main-content-dash">
        <FarmerHeader toggleSidebar={toggleSidebar} />
        <Container fluid className="dashboard-box mt-3 farmer-seed-page">
          <div className="farmer-seed-heading">
            <div className="farmer-seed-title-icon"><FaSeedling /></div>
            <div className="farmer-seed-title-copy">
              <h1>FISH SEED REQUEST</h1>
              <p>मत्स्य बीज अनुरोध एवं आवंटन | Fish Seed Request &amp; Allotment</p>
            </div>
            <div className="farmer-seed-id">Farmer ID: <strong>{farmerId || "—"}</strong></div>
          </div>

          {error && <Alert variant="danger" dismissible className="farmer-seed-alert" onClose={() => setError("")}>{error}</Alert>}
          {success && <Alert variant="success" dismissible className="farmer-seed-alert" onClose={() => setSuccess("")}>{success}</Alert>}

          <Row className="g-3 farmer-seed-layout">
            <Col xl={3} lg={4}>
              <Card className="farmer-seed-form-card h-100">
                <Card.Header className="farmer-seed-card-header">
                  <span className="seed-header-icon"><FaPlus /></span>
                  <div><h2>REQUEST FISH SEED</h2><small>नया मत्स्य बीज अनुरोध दर्ज करें</small></div>
                </Card.Header>
                <Card.Body>
                  <Form onSubmit={submitRequest} noValidate>
                    <Form.Group className="mb-3">
                      <Form.Label>Fish Name / मछली का नाम <b>*</b></Form.Label>
                      <Form.Select value={form.fish_name} onChange={e => changeForm("fish_name", e.target.value)} disabled={loadingFish}>
                        <option value="">{loadingFish ? "Loading fish..." : "Select Fish"}</option>
                        {fishList.map(fish => <option key={fish.id} value={fish.fish_name}>{fish.fish_name}</option>)}
                      </Form.Select>
                      <Form.Text><FaInfoCircle /> Select the fish for which seed is required.</Form.Text>
                    </Form.Group>
                    <Form.Group className="mb-3">
                      <Form.Label>Fish Size / मछली का आकार <b>*</b></Form.Label>
                      <Form.Select value={form.fish_size} onChange={e => changeForm("fish_size", e.target.value)}>
                        <option value="">Select Fish Size</option>
                        <option value="Brooder">Brooder / बूडर</option>
                        <option value="Yearling">Yearling / इयरलिंग</option>
                        <option value="Fingerling">Fingerling / फिंगरलिंग</option>
                      </Form.Select>
                      <Form.Text><FaFish /> Select the required fish seed size.</Form.Text>
                    </Form.Group>
                    <Form.Group className="mb-3">
                      <Form.Label>Seed Quantity / बीज की मात्रा <b>*</b></Form.Label>
                      <Form.Control type="number" min="1" step="1" value={form.seed_quan} onChange={e => changeForm("seed_quan", e.target.value)} placeholder="Enter required seed quantity" />
                      <Form.Text><FaInfoCircle /> Enter the number of fish seeds required.</Form.Text>
                    </Form.Group>
                    <div className="farmer-seed-note"><FaInfoCircle /><span>Your seed request will initially be marked as Pending. The request status will be updated after verification.</span></div>
                    <Button type="submit" className="farmer-seed-submit-btn w-100" disabled={saving || loadingFish || authLoading}>
                      {saving ? <Spinner size="sm" animation="border" /> : <><span>Submit Seed Request</span><FaSeedling /></>}
                    </Button>
                  </Form>
                </Card.Body>
              </Card>
            </Col>

            <Col xl={9} lg={8}>
              <Card className="farmer-seed-list-card">
                <Card.Header className="farmer-seed-card-header seed-list-header">
                  <span className="seed-header-icon"><FaListUl /></span>
                  <div className="seed-list-heading"><h2>FISH SEED REQUIREMENT / ALLOTMENT</h2><small>मत्स्य बीज अनुरोध एवं आवंटन विवरण</small></div>
                  <div className="seed-list-actions">
                    <Form.Control type="search" placeholder="Search fish / size / status..." value={search} onChange={e => setSearch(e.target.value)} />
                    <Button variant="outline-secondary" size="sm" onClick={() => fetchRequests(true)} disabled={refreshing}>
                      {refreshing ? <Spinner size="sm" animation="border" /> : <FaRedoAlt />}
                    </Button>
                  </div>
                </Card.Header>
                <div className="farmer-seed-table-wrap">
                  <Table className="farmer-seed-table mb-0">
                    <thead><tr><th>S.No.<small>क्रमांक</small></th><th>Fish Name<small>मछली का नाम</small></th><th>Fish Size<small>मछली का आकार</small></th><th>Quantity<small>मात्रा</small></th><th>Status<small>स्थिति</small></th><th>Action</th></tr></thead>
                    <tbody>
                      {loading || authLoading ? (
                        <tr><td colSpan={6} className="seed-table-state"><Spinner size="sm" animation="border" /> Loading seed requests...</td></tr>
                      ) : filteredRequests.length === 0 ? (
                        <tr><td colSpan={6} className="seed-table-state">No seed requests found.</td></tr>
                      ) : filteredRequests.map((item, index) => (
                        <tr key={item.id}>
                          <td>{index + 1}</td>
                          <td className="seed-fish-cell"><FaFish /> {item.fish_name || "—"}</td>
                          <td><span className="seed-size-chip">{item.fish_size || "—"}</span></td>
                          <td><span className="seed-quantity">{Number(item.seed_quan || 0).toLocaleString("en-IN")} Nos.</span></td>
                          <td>{statusBadge(item.status)}</td>
                          <td><Button size="sm" variant="outline-primary" className="seed-edit-btn" onClick={() => openEdit(item)}><FaEdit /> Edit</Button></td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </div>
                <Card.Footer className="farmer-seed-footer">
                  <FaInfoCircle /> Only seed requests associated with your registered Farmer ID are displayed here.
                </Card.Footer>
              </Card>
            </Col>
          </Row>
        </Container>
      </div>

      <Modal show={!!editing} onHide={() => setEditing(null)} centered className="farmer-seed-modal">
        <Modal.Header closeButton><div><span className="farmer-seed-eyebrow">UPDATE REQUEST</span><Modal.Title>Edit Fish Seed Request</Modal.Title></div></Modal.Header>
        <Form onSubmit={saveEdit}>
          <Modal.Body>
            <Form.Group className="mb-3">
              <Form.Label>Fish Name *</Form.Label>
              <Form.Select value={editForm.fish_name} onChange={e => setEditForm(p => ({ ...p, fish_name: e.target.value }))}>
                <option value="">Select Fish</option>
                {fishList.map(fish => <option key={fish.id} value={fish.fish_name}>{fish.fish_name}</option>)}
              </Form.Select>
            </Form.Group>
            <Form.Group className="mb-3"><Form.Label>Fish Size *</Form.Label><Form.Select value={editForm.fish_size} onChange={e => setEditForm(p => ({ ...p, fish_size: e.target.value }))}><option value="">Select Fish Size</option><option value="Brooder">Brooder / बूडर</option><option value="Yearling">Yearling / इयरलिंग</option><option value="Fingerling">Fingerling / फिंगरलिंग</option></Form.Select></Form.Group>
            <Form.Group><Form.Label>Seed Quantity *</Form.Label><Form.Control type="number" min="1" step="1" value={editForm.seed_quan} onChange={e => setEditForm(p => ({ ...p, seed_quan: e.target.value }))} /></Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="outline-secondary" onClick={() => setEditing(null)} disabled={updating}>Cancel</Button>
            <Button type="submit" className="farmer-seed-submit-btn" disabled={updating}>{updating ? <Spinner size="sm" animation="border" /> : <><FaSave /> Update Request</>}</Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </div>
  );
};

export default FarmerSeedRequest;
