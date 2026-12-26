import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  Col,
  Container,
  Form,
  Modal,
  Row,
  Spinner,
  Table,
} from "react-bootstrap";
import {
  FaEdit,
  FaFish,
  FaPlus,
  FaRedoAlt,
  FaSave,
  FaTrashAlt,
} from "react-icons/fa";
import InspectorLeftNav from "../InspectorLeftNav";
import InspectorHeader from "../InspectorHeader";
import { useAuth } from "../../../../context/AuthContext";
import { apiUrl } from "../../../../api";
import "./InspectorFishStock.css";

const FISH_STOCK_API = apiUrl("inspector-fish-stock/");
const FARMERS_API = apiUrl("inspector/farmers/");
const FISH_LIST_API = apiUrl("fish-list/");

const today = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

const emptyEntry = () => ({
  far_id: "",
  fish_id: "",
  fish_quan: "",
  fish_weight: "",
  entry_date: today(),
});

const errorMessage = (data, fallback) =>
  typeof data === "string"
    ? data
    : data?.detail || data?.message || data?.error || fallback;

const unwrapList = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.results)) return payload.results;
  return [];
};

const InspectorFishStock = () => {
  const { authenticatedFetch, loading: authLoading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const [farmers, setFarmers] = useState([]);
  const [fishList, setFishList] = useState([]);
  const [stocks, setStocks] = useState([]);
  const [entry, setEntry] = useState(emptyEntry);
  const [editStock, setEditStock] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [selectedIds, setSelectedIds] = useState([]);
  const [search, setSearch] = useState("");
  const [inspectorInfo, setInspectorInfo] = useState({
    inspectorId: "",
    district: "",
    allottedBlocks: [],
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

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

  const apiRequest = useCallback(
    async (url, options = {}) => {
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
          ...options.headers,
        },
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data?.success === false || data?.status === false) {
        throw new Error(
          errorMessage(data, `Request failed (${response.status}).`),
        );
      }
      return data;
    },
    [authenticatedFetch],
  );

  const fetchStocks = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      try {
        const result = await apiRequest(
          `${FISH_STOCK_API}?_=${Date.now()}`,
        );
        setStocks(unwrapList(result));
        setInspectorInfo({
          inspectorId: result?.inspector_id || "",
          district: result?.district || "",
          allottedBlocks: Array.isArray(result?.allotted_blocks)
            ? result.allotted_blocks
            : [],
        });
        setSelectedIds([]);
      } catch (err) {
        setError(err.message || "Unable to fetch fish stock records.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [apiRequest],
  );

  const fetchFarmers = useCallback(async () => {
    try {
      const result = await apiRequest(`${FARMERS_API}?_=${Date.now()}`);
      setFarmers(unwrapList(result));
    } catch (err) {
      setError(err.message || "Unable to fetch farmer list.");
    }
  }, [apiRequest]);

  const fetchFishList = useCallback(async () => {
    try {
      const result = await apiRequest(`${FISH_LIST_API}?_=${Date.now()}`);
      setFishList(unwrapList(result).filter((fish) => fish.is_active === true));
    } catch (err) {
      setError(err.message || "Unable to fetch active fish varieties.");
    }
  }, [apiRequest]);

  const refreshAll = useCallback(async () => {
    setError("");
    await Promise.all([fetchStocks(true), fetchFarmers(), fetchFishList()]);
  }, [fetchFarmers, fetchFishList, fetchStocks]);

  useEffect(() => {
    if (!authLoading) {
      fetchStocks();
      fetchFarmers();
      fetchFishList();
    }
  }, [authLoading, fetchFarmers, fetchFishList, fetchStocks]);

  const selectedFish = fishList.find(
    (fish) => String(fish.id) === String(entry.fish_id),
  );

  const validate = (values, requireFarmer = true) => {
    if (requireFarmer && !values.far_id) return "Select a farmer.";
    if (requireFarmer && !values.fish_id) return "Select a fish variety.";
    if (
      values.fish_quan === "" ||
      !Number.isInteger(Number(values.fish_quan)) ||
      Number(values.fish_quan) < 0
    ) {
      return "Enter a valid whole-number quantity.";
    }
    if (
      values.fish_weight === "" ||
      !Number.isFinite(Number(values.fish_weight)) ||
      Number(values.fish_weight) < 0
    ) {
      return "Enter a valid fish weight.";
    }
    if (!values.entry_date) return "Select an entry date.";
    return "";
  };

  const addStock = async (event) => {
    event.preventDefault();
    const problem = validate(entry);
    if (problem || !selectedFish) {
      setError(problem || "Select a valid active fish variety.");
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      await apiRequest(FISH_STOCK_API, {
        method: "POST",
        body: JSON.stringify({
          far_id: entry.far_id,
          fish_name: selectedFish.fish_name,
          fish_type: selectedFish.fish_size,
          fish_quan: Number(entry.fish_quan),
          fish_weight: Number(entry.fish_weight),
          entry_date: entry.entry_date,
        }),
      });
      setEntry(emptyEntry());
      setSuccess("Fish stock entry added successfully.");
      await fetchStocks(true);
    } catch (err) {
      setError(err.message || "Unable to add fish stock entry.");
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (stock) => {
    setEditStock(stock);
    setEditForm({
      fish_quan: String(stock.fish_quan ?? ""),
      fish_weight: String(stock.fish_weight ?? ""),
      entry_date: stock.entry_date || today(),
    });
  };

  const saveEdit = async (event) => {
    event.preventDefault();
    const problem = validate(editForm, false);
    if (problem) {
      setError(problem);
      return;
    }
    setUpdating(true);
    setError("");
    setSuccess("");
    try {
      await apiRequest(FISH_STOCK_API, {
        method: "PUT",
        body: JSON.stringify({
          id: editStock.id,
          far_id: editStock.far_id,
          fish_name: editStock.fish_name,
          fish_type: editStock.fish_type,
          fish_quan: Number(editForm.fish_quan),
          fish_weight: Number(editForm.fish_weight),
          entry_date: editForm.entry_date,
        }),
      });
      setEditStock(null);
      setSuccess("Fish stock entry updated successfully.");
      await fetchStocks(true);
    } catch (err) {
      setError(err.message || "Unable to update fish stock entry.");
    } finally {
      setUpdating(false);
    }
  };

  const visibleStocks = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return stocks;
    return stocks.filter((stock) =>
      [
        stock.fish_name,
        stock.fish_type,
        stock.far_id,
        stock.created_by,
        stock.updated_by,
        stock.entry_date,
      ].some((value) => String(value || "").toLowerCase().includes(query)),
    );
  }, [search, stocks]);

  const toggleAll = (checked) => {
    setSelectedIds((current) =>
      checked
        ? [...new Set([...current, ...visibleStocks.map((stock) => stock.id)])]
        : current.filter((id) => !visibleStocks.some((stock) => stock.id === id)),
    );
  };

  const toggleSelected = (id) => {
    setSelectedIds((current) =>
      current.includes(id)
        ? current.filter((selectedId) => selectedId !== id)
        : [...current, id],
    );
  };

  const deleteSelected = async () => {
    const ids = selectedIds.filter((id) => stocks.some((stock) => stock.id === id));
    if (!ids.length) return;
    if (!window.confirm(`Delete ${ids.length} selected fish stock record(s)?`)) {
      return;
    }
    setDeleting(true);
    setError("");
    setSuccess("");
    try {
      await apiRequest(FISH_STOCK_API, {
        method: "DELETE",
        body: JSON.stringify({ ids }),
      });
      setSuccess("Selected fish stock records deleted successfully.");
      setSelectedIds([]);
      await fetchStocks(true);
    } catch (err) {
      setError(err.message || "Unable to delete selected fish stock records.");
    } finally {
      setDeleting(false);
    }
  };

  const totalQuantity = stocks.reduce(
    (total, stock) => total + Number(stock.fish_quan || 0),
    0,
  );
  const totalWeight = stocks.reduce(
    (total, stock) => total + Number(stock.fish_weight || 0),
    0,
  );

  return (
    <div className="dashboard-container inspector-fish-dashboard">
      <InspectorLeftNav
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        isMobile={isMobile}
        isTablet={isTablet}
      />
      <div className="main-content-dash">
        <InspectorHeader toggleSidebar={() => setSidebarOpen((open) => !open)} />
        <Container fluid className="dashboard-box mt-3 inspector-fish-page">
          <div className="inspector-fish-heading">
            <div>
              <span className="inspector-fish-eyebrow">INSPECTOR PORTAL</span>
              <h1><FaFish /> Fish Stock Management</h1>
              <p>
                {inspectorInfo.district
                  ? `${inspectorInfo.district} district`
                  : "Manage fish stock submitted for your assigned farmers"}
                {inspectorInfo.inspectorId ? ` · ${inspectorInfo.inspectorId}` : ""}
                {inspectorInfo.allottedBlocks.length
                  ? ` · ${inspectorInfo.allottedBlocks.join(", ")}`
                  : ""}
              </p>
            </div>
            <Button
              className="inspector-fish-refresh"
              variant="outline-primary"
              onClick={refreshAll}
              disabled={refreshing || loading}
            >
              {refreshing ? <Spinner size="sm" animation="border" /> : <FaRedoAlt />}
              <span>Refresh</span>
            </Button>
          </div>

          {error && (
            <Alert
              variant="danger"
              dismissible
              className="inspector-fish-alert"
              onClose={() => setError("")}
            >
              {error}
            </Alert>
          )}
          {success && (
            <Alert
              variant="success"
              dismissible
              className="inspector-fish-alert"
              onClose={() => setSuccess("")}
            >
              {success}
            </Alert>
          )}

          <Row className="g-3 inspector-fish-stats">
            <Col sm={4}>
              <Card className="inspector-fish-stat-card">
                <Card.Body><span>Stock Records</span><strong>{stocks.length}</strong></Card.Body>
              </Card>
            </Col>
            <Col sm={4}>
              <Card className="inspector-fish-stat-card quantity">
                <Card.Body><span>Total Quantity</span><strong>{totalQuantity.toLocaleString("en-IN")}</strong></Card.Body>
              </Card>
            </Col>
            <Col sm={4}>
              <Card className="inspector-fish-stat-card weight">
                <Card.Body><span>Total Weight</span><strong>{totalWeight.toFixed(2)} <small>kg</small></strong></Card.Body>
              </Card>
            </Col>
          </Row>

          <Card className="inspector-fish-card inspector-fish-entry-card">
            <Card.Header className="inspector-fish-card-heading">
              <div>
                <span className="inspector-fish-section-label">NEW STOCK ENTRY</span>
                <h2>Add Fish Stock for a Farmer</h2>
              </div>
              <Badge bg="light" text="dark">{fishList.length} active varieties</Badge>
            </Card.Header>
            <Card.Body>
              <Form onSubmit={addStock}>
                <Row className="g-3 align-items-end">
                  <Col lg={3} md={6}>
                    <Form.Group>
                      <Form.Label>Farmer <span>*</span></Form.Label>
                      <Form.Select
                        value={entry.far_id}
                        onChange={(event) => setEntry((current) => ({ ...current, far_id: event.target.value }))}
                        disabled={farmers.length === 0}
                        required
                      >
                        <option value="">Select farmer</option>
                        {farmers.map((farmer) => (
                          <option key={farmer.id || farmer.far_id} value={farmer.far_id}>
                            {farmer.farmer_name} · {farmer.far_id}
                          </option>
                        ))}
                      </Form.Select>
                    </Form.Group>
                  </Col>
                  <Col lg={3} md={6}>
                    <Form.Group>
                      <Form.Label>Fish Variety &amp; Size <span>*</span></Form.Label>
                      <Form.Select
                        value={entry.fish_id}
                        onChange={(event) => setEntry((current) => ({ ...current, fish_id: event.target.value }))}
                        disabled={fishList.length === 0}
                        required
                      >
                        <option value="">Select active fish</option>
                        {fishList.map((fish) => (
                          <option key={fish.id} value={fish.id}>
                            {fish.fish_name} · {fish.fish_size}
                          </option>
                        ))}
                      </Form.Select>
                    </Form.Group>
                  </Col>
                  <Col lg={2} md={4}>
                    <Form.Group>
                      <Form.Label>Quantity <span>*</span></Form.Label>
                      <Form.Control
                        type="number"
                        min="0"
                        step="1"
                        value={entry.fish_quan}
                        onChange={(event) => setEntry((current) => ({ ...current, fish_quan: event.target.value }))}
                        placeholder="e.g. 100"
                        required
                      />
                    </Form.Group>
                  </Col>
                  <Col lg={2} md={4}>
                    <Form.Group>
                      <Form.Label>Weight (kg) <span>*</span></Form.Label>
                      <Form.Control
                        type="number"
                        min="0"
                        step="0.01"
                        value={entry.fish_weight}
                        onChange={(event) => setEntry((current) => ({ ...current, fish_weight: event.target.value }))}
                        placeholder="e.g. 75.50"
                        required
                      />
                    </Form.Group>
                  </Col>
                  <Col lg={2} md={4}>
                    <Form.Group>
                      <Form.Label>Entry Date <span>*</span></Form.Label>
                      <Form.Control
                        type="date"
                        value={entry.entry_date}
                        onChange={(event) => setEntry((current) => ({ ...current, entry_date: event.target.value }))}
                        required
                      />
                    </Form.Group>
                  </Col>
                  <Col xs={12} className="inspector-fish-submit-wrap">
                    <Button type="submit" className="inspector-fish-add-btn" disabled={saving || authLoading || !farmers.length || !fishList.length}>
                      {saving ? <Spinner size="sm" animation="border" /> : <FaPlus />}
                      <span>{saving ? "Saving..." : "Add Stock Entry"}</span>
                    </Button>
                  </Col>
                </Row>
              </Form>
              {(!farmers.length || !fishList.length) && !loading && (
                <p className="inspector-fish-hint">
                  The entry form is ready when the farmer list and active fish varieties are available.
                </p>
              )}
            </Card.Body>
          </Card>

          <Card className="inspector-fish-card inspector-fish-register">
            <Card.Header className="inspector-fish-card-heading inspector-fish-register-toolbar">
              <div>
                <span className="inspector-fish-section-label">STOCK REGISTER</span>
                <h2>Fish Stock Records <Badge bg="light" text="dark">{visibleStocks.length}</Badge></h2>
              </div>
              <div className="inspector-fish-tools">
                {selectedIds.length > 0 && (
                  <Button variant="outline-danger" onClick={deleteSelected} disabled={deleting}>
                    {deleting ? <Spinner size="sm" animation="border" /> : <FaTrashAlt />}
                    <span>Delete ({selectedIds.length})</span>
                  </Button>
                )}
                <Form.Control
                  type="search"
                  placeholder="Search fish, farmer, date..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  aria-label="Search fish stock records"
                />
              </div>
            </Card.Header>
            <div className="inspector-fish-table-wrap">
              <Table className="inspector-fish-table mb-0">
                <thead>
                  <tr>
                    <th className="inspector-fish-check">
                      <Form.Check
                        aria-label="Select all visible fish stock records"
                        checked={visibleStocks.length > 0 && visibleStocks.every((stock) => selectedIds.includes(stock.id))}
                        onChange={(event) => toggleAll(event.target.checked)}
                      />
                    </th>
                    <th>Fish &amp; Size</th>
                    <th>Farmer</th>
                    <th>Quantity</th>
                    <th>Weight</th>
                    <th>Entry Date</th>
                    <th>Updated By</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading || authLoading ? (
                    <tr><td colSpan={8} className="inspector-fish-state"><Spinner size="sm" animation="border" /> Loading fish stock...</td></tr>
                  ) : visibleStocks.length === 0 ? (
                    <tr><td colSpan={8} className="inspector-fish-state">No fish stock records found.</td></tr>
                  ) : visibleStocks.map((stock) => (
                    <tr key={stock.id}>
                      <td className="inspector-fish-check">
                        <Form.Check
                          aria-label={`Select ${stock.fish_name} record for ${stock.far_id}`}
                          checked={selectedIds.includes(stock.id)}
                          onChange={() => toggleSelected(stock.id)}
                        />
                      </td>
                      <td>
                        <div className="inspector-fish-name">
                          <span className="inspector-fish-avatar"><FaFish /></span>
                          <div><strong>{stock.fish_name || "—"}</strong><small>{stock.fish_type || "Size not specified"}</small></div>
                        </div>
                      </td>
                      <td><strong className="inspector-fish-farmer-id">{stock.far_id || "—"}</strong><small className="inspector-fish-meta">{stock.created_by || "Farmer"}</small></td>
                      <td>{Number(stock.fish_quan || 0).toLocaleString("en-IN")}</td>
                      <td>{Number(stock.fish_weight || 0).toFixed(2)} kg</td>
                      <td>{stock.entry_date || "—"}</td>
                      <td>{stock.updated_by || "—"}</td>
                      <td className="text-end">
                        <Button
                          size="sm"
                          variant="outline-primary"
                          className="inspector-fish-edit-btn"
                          onClick={() => openEdit(stock)}
                          aria-label={`Edit ${stock.fish_name} stock record`}
                        >
                          <FaEdit /><span>Edit</span>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          </Card>
        </Container>
      </div>

      <Modal show={!!editStock} onHide={() => !updating && setEditStock(null)} centered className="inspector-fish-modal">
        <Modal.Header closeButton>
          <div>
            <span className="inspector-fish-section-label">UPDATE STOCK RECORD</span>
            <Modal.Title>Edit Fish Stock</Modal.Title>
          </div>
        </Modal.Header>
        <Form onSubmit={saveEdit}>
          <Modal.Body>
            <div className="inspector-fish-edit-summary">
              <strong>{editStock?.fish_name}</strong>
              <span>{editStock?.fish_type} · {editStock?.far_id}</span>
            </div>
            <Row className="g-3">
              <Col md={4}>
                <Form.Group>
                  <Form.Label>Quantity <span>*</span></Form.Label>
                  <Form.Control type="number" min="0" step="1" value={editForm.fish_quan || ""} onChange={(event) => setEditForm((current) => ({ ...current, fish_quan: event.target.value }))} required />
                </Form.Group>
              </Col>
              <Col md={4}>
                <Form.Group>
                  <Form.Label>Weight (kg) <span>*</span></Form.Label>
                  <Form.Control type="number" min="0" step="0.01" value={editForm.fish_weight || ""} onChange={(event) => setEditForm((current) => ({ ...current, fish_weight: event.target.value }))} required />
                </Form.Group>
              </Col>
              <Col md={4}>
                <Form.Group>
                  <Form.Label>Entry Date <span>*</span></Form.Label>
                  <Form.Control type="date" value={editForm.entry_date || ""} onChange={(event) => setEditForm((current) => ({ ...current, entry_date: event.target.value }))} required />
                </Form.Group>
              </Col>
            </Row>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="outline-secondary" onClick={() => setEditStock(null)} disabled={updating}>Cancel</Button>
            <Button type="submit" className="inspector-fish-add-btn" disabled={updating}>
              {updating ? <Spinner size="sm" animation="border" /> : <FaSave />}<span>Save Changes</span>
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </div>
  );
};

export default InspectorFishStock;
