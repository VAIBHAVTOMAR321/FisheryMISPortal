import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert, Badge, Button, Card, Col, Container, Form, Modal, Row, Spinner, Table
} from "react-bootstrap";
import { FaEdit, FaFish, FaPlus, FaRedoAlt, FaSave, FaTimes, FaTrashAlt } from "react-icons/fa";
import FarmerHeader from "../FarmerHeader";
import FarmerLeftNav from "../FarmerLeftNav";
import { useAuth } from "../../../../context/AuthContext";
import { apiUrl } from "../../../../api";
import "./FarmerAddFish.css";

const FISH_API = apiUrl("fish-stock/");
const EMPTY_FORM = {
  fish_name: "",
  fish_type: "",
  brooder_number: "",
  brooder_weight: "",
  yearling_number: "",
  yearling_weight: "",
  fingerling_number: "",
  fingerling_weight: ""
};

const getErrorMessage = (data, fallback) =>
  typeof data === "string" ? data : data?.detail || data?.message || data?.error || fallback;

const unwrapFishStocks = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.results)) return payload.results;
  if (payload?.data && typeof payload.data === "object") return [payload.data];
  if (payload && typeof payload === "object" && payload.id) return [payload];
  return [];
};

const numberFields = [
  "brooder_number", "brooder_weight",
  "yearling_number", "yearling_weight",
  "fingerling_number", "fingerling_weight"
];

const FarmerAddFish = () => {
  const { user, authenticatedFetch, loading: authLoading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const [stocks, setStocks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingStock, setEditingStock] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [selectedIds, setSelectedIds] = useState([]);
  const [deleting, setDeleting] = useState(false);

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
    if (data?.success === false || data?.status === false) {
      throw new Error(getErrorMessage(data, "The server could not complete the request."));
    }
    return data;
  }, [authenticatedFetch]);

  const fetchStocks = useCallback(async (refresh = false) => {
    refresh ? setRefreshing(true) : setLoading(true);
    setError("");
    try {
      const separator = FISH_API.includes("?") ? "&" : "?";
      const payload = await apiRequest(`${FISH_API}${separator}_refresh=${Date.now()}`);
      setStocks(unwrapFishStocks(payload));
    } catch (err) {
      setStocks([]);
      setError(err.message || "Unable to fetch fish stock records.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [apiRequest]);

  useEffect(() => {
    if (!authLoading) fetchStocks();
  }, [authLoading, user?.id, fetchStocks]);

  const validate = (values = form) => {
    const errors = {};
    if (!values.fish_name.trim()) errors.fish_name = "Fish name is required.";
    else if (values.fish_name.trim().length < 2 || values.fish_name.trim().length > 100) {
      errors.fish_name = "Fish name must be between 2 and 100 characters.";
    }
    if (!values.fish_type.trim()) errors.fish_type = "Fish type is required.";
    else if (values.fish_type.trim().length > 100) errors.fish_type = "Fish type cannot exceed 100 characters.";

    numberFields.forEach((field) => {
      const value = values[field];
      const isCount = field.endsWith("_number");
      if (value === "" || value === null) {
        errors[field] = "This field is required. Enter 0 if not applicable.";
      } else if (!Number.isFinite(Number(value)) || Number(value) < 0) {
        errors[field] = "Enter a valid non-negative number.";
      } else if (isCount && (!Number.isInteger(Number(value)) || Number(value) > 100000000)) {
        errors[field] = "Enter a whole number.";
      } else if (!isCount && Number(value) > 100000000) {
        errors[field] = "Value is too large.";
      }
    });
    return errors;
  };

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingStock(null);
    setFieldErrors({});
    setShowForm(false);
  };

  const openAdd = () => {
    setForm(EMPTY_FORM);
    setEditingStock(null);
    setFieldErrors({});
    setError("");
    setSuccess("");
    setShowForm(true);
  };

  const openEdit = (stock) => {
    setEditingStock(stock);
    setForm({
      fish_name: stock.fish_name || "",
      fish_type: stock.fish_type || "",
      brooder_number: String(stock.brooder_number ?? 0),
      brooder_weight: String(stock.brooder_weight ?? 0),
      yearling_number: String(stock.yearling_number ?? 0),
      yearling_weight: String(stock.yearling_weight ?? 0),
      fingerling_number: String(stock.fingerling_number ?? 0),
      fingerling_weight: String(stock.fingerling_weight ?? 0)
    });
    setFieldErrors({});
    setError("");
    setSuccess("");
    setShowForm(true);
  };

  const changeField = (field, value) => {
    setForm(previous => ({ ...previous, [field]: value }));
    setFieldErrors(previous => ({ ...previous, [field]: "" }));
  };

  const saveStock = async (event) => {
    event.preventDefault();
    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;

    const payload = {
      fish_name: form.fish_name.trim(),
      fish_type: form.fish_type.trim(),
      brooder_number: Number(form.brooder_number),
      brooder_weight: Number(form.brooder_weight),
      yearling_number: Number(form.yearling_number),
      yearling_weight: Number(form.yearling_weight),
      fingerling_number: Number(form.fingerling_number),
      fingerling_weight: Number(form.fingerling_weight)
    };

    setSaving(true);
    setError("");
    setSuccess("");
    try {
      if (editingStock?.id) {
        await apiRequest(FISH_API, {
          method: "PUT",
          body: JSON.stringify({ id: editingStock.id, ...payload })
        });
        setSuccess("Fish stock details updated successfully.");
      } else {
        await apiRequest(FISH_API, {
          method: "POST",
          body: JSON.stringify(payload)
        });
        setSuccess("Fish stock added successfully.");
      }
      resetForm();
      await fetchStocks(true);
    } catch (err) {
      setError(err.message || "Unable to save fish stock details.");
    } finally {
      setSaving(false);
    }
  };

  const toggleSelectStock = (id) => {
    setSelectedIds(previous => previous.includes(id)
      ? previous.filter(selectedId => selectedId !== id)
      : [...previous, id]);
  };

  const toggleSelectAllVisible = (checked) => {
    const visibleIds = visibleStocks.map(stock => stock.id).filter(id => id !== undefined && id !== null);
    setSelectedIds(previous => checked
      ? [...new Set([...previous, ...visibleIds])]
      : previous.filter(id => !visibleIds.includes(id)));
  };

  const deleteSelectedStocks = async () => {
    const ids = selectedIds.filter(id => stocks.some(stock => String(stock.id) === String(id)));
    if (!ids.length) {
      setError("Please select at least one fish stock record to delete.");
      return;
    }
    if (!window.confirm(`Are you sure you want to delete ${ids.length} selected record(s)?`)) return;

    setDeleting(true);
    setError("");
    setSuccess("");
    try {
      await apiRequest(FISH_API, {
        method: "DELETE",
        body: JSON.stringify({ ids })
      });
      setSelectedIds([]);
      setSuccess(`${ids.length} fish stock record(s) deleted successfully.`);
      await fetchStocks(true);
    } catch (err) {
      setError(err.message || "Unable to delete selected fish stock records.");
    } finally {
      setDeleting(false);
    }
  };

  const visibleStocks = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return stocks;
    return stocks.filter(stock =>
      [stock.fish_name, stock.fish_type, stock.far_id, stock.created_by]
        .some(value => String(value || "").toLowerCase().includes(query))
    );
  }, [stocks, search]);

  const totalFishCount = stocks.reduce((sum, item) =>
    sum + Number(item.brooder_number || 0) +
      Number(item.yearling_number || 0) +
      Number(item.fingerling_number || 0), 0);

  const totalWeight = stocks.reduce((sum, item) =>
    sum + Number(item.brooder_weight || 0) +
      Number(item.yearling_weight || 0) +
      Number(item.fingerling_weight || 0), 0);

  const toggleSidebar = () => setSidebarOpen(value => !value);

  const renderNumberField = (label, field, suffix, isCount = false) => (
    <Col md={6}>
      <Form.Group>
        <Form.Label>{label} <b>*</b></Form.Label>
        <div className="fish-input-with-unit">
          <Form.Control
            type="number"
            min="0"
            max="100000000"
            step={isCount ? "1" : "0.01"}
            inputMode="decimal"
            value={form[field]}
            onChange={event => changeField(field, event.target.value)}
            isInvalid={!!fieldErrors[field]}
            placeholder={isCount ? "Enter quantity" : "Enter weight"}
          />
          <span>{suffix}</span>
        </div>
        <Form.Control.Feedback type="invalid">{fieldErrors[field]}</Form.Control.Feedback>
      </Form.Group>
    </Col>
  );

  return (
    <div className="dashboard-container farmer-fish-dashboard">
      <FarmerLeftNav
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        isMobile={isMobile}
        isTablet={isTablet}
      />
      <div className="main-content-dash">
        <FarmerHeader toggleSidebar={toggleSidebar} />
        <Container fluid className="dashboard-box mt-3 farmer-fish-page">
          <div className="farmer-fish-heading">
            <div>
              <h1><FaFish /> Fish Stock</h1>
              <p>Add and maintain your fish stock details.</p>
            </div>
            <div className="farmer-fish-heading-actions">
              <Button variant="outline-primary" size="sm" onClick={() => fetchStocks(true)} disabled={loading || refreshing || authLoading}>
                {refreshing ? <Spinner size="sm" animation="border" /> : <FaRedoAlt />} Refresh
              </Button>
              <Button size="sm" className="farmer-fish-add-btn" onClick={openAdd}>
                <FaPlus /> Add Fish Stock
              </Button>
            </div>
          </div>

          {error && <Alert variant="danger" dismissible className="farmer-fish-alert" onClose={() => setError("")}>{error}</Alert>}
          {success && <Alert variant="success" dismissible className="farmer-fish-alert" onClose={() => setSuccess("")}>{success}</Alert>}

          <Row className="g-3 farmer-fish-stats">
            <Col sm={6} xl={4}><Card className="farmer-fish-stat-card"><Card.Body><span>Fish Stock Records</span><strong>{stocks.length}</strong></Card.Body></Card></Col>
            <Col sm={6} xl={4}><Card className="farmer-fish-stat-card count"><Card.Body><span>Total Fish Quantity</span><strong>{totalFishCount.toLocaleString("en-IN")}</strong></Card.Body></Card></Col>
            <Col sm={6} xl={4}><Card className="farmer-fish-stat-card weight"><Card.Body><span>Combined Weight</span><strong>{totalWeight.toFixed(2)} <small>kg</small></strong></Card.Body></Card></Col>
          </Row>

          <Card className="farmer-fish-list-card">
            <Card.Header className="farmer-fish-toolbar">
              <div>
                <span className="farmer-fish-section-label">STOCK REGISTER</span>
                <h2>My Fish Stock Records</h2>
                <small>{visibleStocks.length} of {stocks.length} records</small>
              </div>
              <div className="farmer-fish-toolbar-actions">
                {selectedIds.length > 0 && (
                  <Button size="sm" variant="outline-danger" className="farmer-fish-delete-btn" onClick={deleteSelectedStocks} disabled={deleting}>
                    {deleting ? <Spinner size="sm" animation="border" /> : <FaTrashAlt />} Delete Selected ({selectedIds.length})
                  </Button>
                )}
                <Form.Control
                className="farmer-fish-search"
                type="search"
                placeholder="Search fish name, type or farmer ID..."
                value={search}
                onChange={event => setSearch(event.target.value)}
                aria-label="Search fish stock"
              />
              </div>
            </Card.Header>

            <div className="farmer-fish-table-wrap">
              <Table className="farmer-fish-table mb-0">
                <thead>
                  <tr>
                    <th className="farmer-fish-select-cell"><Form.Check aria-label="Select all visible records" checked={visibleStocks.length > 0 && visibleStocks.every(stock => selectedIds.includes(stock.id))} onChange={event => toggleSelectAllVisible(event.target.checked)} /></th><th>S.No.</th><th>Fish Name</th><th>Fish Type</th><th>Brooder</th>
                    <th>Yearling</th><th>Fingerling</th><th>Farmer ID</th><th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {loading || authLoading ? (
                    <tr><td colSpan={10} className="farmer-fish-state"><Spinner size="sm" animation="border" /> Loading fish stock...</td></tr>
                  ) : visibleStocks.length === 0 ? (
                    <tr><td colSpan={10} className="farmer-fish-state">No fish stock records found. Use “Add Fish Stock” to create your first record.</td></tr>
                  ) : visibleStocks.map((stock, index) => (
                    <tr key={stock.id}>
                      <td className="farmer-fish-select-cell"><Form.Check aria-label={`Select ${stock.fish_name || "fish stock"}`} checked={selectedIds.includes(stock.id)} onChange={() => toggleSelectStock(stock.id)} /></td>
                      <td>{index + 1}</td>
                      <td className="farmer-fish-name">{stock.fish_name || "—"}</td>
                      <td>{stock.fish_type || "—"}</td>
                      <td><span className="farmer-fish-stage-value">{stock.brooder_number ?? 0} <small>Nos.</small></span><span className="farmer-fish-stage-weight">{Number(stock.brooder_weight || 0).toFixed(2)} kg</span></td>
                      <td><span className="farmer-fish-stage-value">{stock.yearling_number ?? 0} <small>Nos.</small></span><span className="farmer-fish-stage-weight">{Number(stock.yearling_weight || 0).toFixed(2)} kg</span></td>
                      <td><span className="farmer-fish-stage-value">{stock.fingerling_number ?? 0} <small>Nos.</small></span><span className="farmer-fish-stage-weight">{Number(stock.fingerling_weight || 0).toFixed(2)} kg</span></td>
                      <td>{stock.far_id || "—"}</td>
                      <td><Button size="sm" variant="outline-primary" className="farmer-fish-edit-btn" onClick={() => openEdit(stock)}><FaEdit /> Edit</Button></td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
            <Card.Footer className="farmer-fish-footer">
              <span>Records: <strong>{stocks.length}</strong></span>
              <span>Total quantity: <strong>{totalFishCount.toLocaleString("en-IN")}</strong></span>
              <span>Total weight: <strong>{totalWeight.toFixed(2)} kg</strong></span>
            </Card.Footer>
          </Card>
        </Container>
      </div>

      <Modal show={showForm} onHide={resetForm} centered size="lg" className="farmer-fish-modal">
        <Modal.Header closeButton>
          <div>
            <span className="farmer-fish-section-label">{editingStock ? "EDIT STOCK RECORD" : "NEW STOCK ENTRY"}</span>
            <Modal.Title>{editingStock ? "Update Fish Stock" : "Add Fish Stock"}</Modal.Title>
          </div>
        </Modal.Header>
        <Form onSubmit={saveStock} noValidate>
          <Modal.Body>
            <Row className="g-3">
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Fish Name <b>*</b></Form.Label>
                  <Form.Control value={form.fish_name} onChange={e => changeField("fish_name", e.target.value)} isInvalid={!!fieldErrors.fish_name} maxLength={100} placeholder="e.g. Rainbow Trout" />
                  <Form.Control.Feedback type="invalid">{fieldErrors.fish_name}</Form.Control.Feedback>
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Fish Type <b>*</b></Form.Label>
                  <Form.Control value={form.fish_type} onChange={e => changeField("fish_type", e.target.value)} isInvalid={!!fieldErrors.fish_type} maxLength={100} placeholder="e.g. Freshwater Fish" />
                  <Form.Control.Feedback type="invalid">{fieldErrors.fish_type}</Form.Control.Feedback>
                </Form.Group>
              </Col>
              <Col xs={12}><div className="farmer-fish-stage-heading"><strong>Brooder Details</strong><span>Quantity and total weight</span></div></Col>
              {renderNumberField("Brooder Number", "brooder_number", "Nos.", true)}
              {renderNumberField("Brooder Weight", "brooder_weight", "kg")}
              <Col xs={12}><div className="farmer-fish-stage-heading"><strong>Yearling Details</strong><span>Quantity and total weight</span></div></Col>
              {renderNumberField("Yearling Number", "yearling_number", "Nos.", true)}
              {renderNumberField("Yearling Weight", "yearling_weight", "kg")}
              <Col xs={12}><div className="farmer-fish-stage-heading"><strong>Fingerling Details</strong><span>Quantity and total weight</span></div></Col>
              {renderNumberField("Fingerling Number", "fingerling_number", "Nos.", true)}
              {renderNumberField("Fingerling Weight", "fingerling_weight", "kg")}
            </Row>
            <p className="farmer-fish-form-note">Enter 0 for any stock stage that does not apply. Weight values are recorded in kilograms.</p>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="outline-secondary" onClick={resetForm} disabled={saving}><FaTimes /> Cancel</Button>
            <Button type="submit" className="farmer-fish-save-btn" disabled={saving}>
              {saving ? <Spinner size="sm" animation="border" /> : <FaSave />} {editingStock ? "Update Record" : "Save Fish Stock"}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </div>
  );
};

export default FarmerAddFish;
