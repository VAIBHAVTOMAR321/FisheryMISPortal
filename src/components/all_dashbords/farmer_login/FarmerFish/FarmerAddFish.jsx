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
  FaList,
  FaPlus,
  FaRedoAlt,
  FaSave,
  FaTrashAlt,
} from "react-icons/fa";
import FarmerHeader from "../FarmerHeader";
import FarmerLeftNav from "../FarmerLeftNav";
import { useAuth } from "../../../../context/AuthContext";
import { apiUrl } from "../../../../api";
import "./FarmerAddFish.css";

const FISH_LIST_API = apiUrl("fish-list/");
const FISH_STOCK_API = apiUrl("fish-stock/");
const FISH_SIZES = ["Brooder / बूडर", "Yearling / इयरलिंग", "Fingerling / फिंगरलिंग"];
const today = () => new Date().toISOString().slice(0, 10);
const EMPTY_EDIT = {
  fish_name: "",
  fish_type: "",
  fish_quan: "",
  fish_weight: "",
  entry_date: today(),
};

const errorText = (data, fallback) =>
  typeof data === "string"
    ? data
    : data?.detail || data?.message || data?.error || fallback;

const unwrap = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.results)) return payload.results;
  return [];
};

const FarmerAddFish = () => {
  const { user, authenticatedFetch, loading: authLoading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const [activeTab, setActiveTab] = useState("add");
  const [fishList, setFishList] = useState([]);
  const [stocks, setStocks] = useState([]);
  const [rowForms, setRowForms] = useState({});
  const [loadingFish, setLoadingFish] = useState(true);
  const [loadingStocks, setLoadingStocks] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [savingFishId, setSavingFishId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState([]);
  const [deleting, setDeleting] = useState(false);
  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState(EMPTY_EDIT);
  const [editErrors, setEditErrors] = useState({});
  const [updating, setUpdating] = useState(false);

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

  const apiRequest = useCallback(
    async (url, options = {}) => {
      if (typeof authenticatedFetch !== "function")
        throw new Error("Authentication is not ready. Please sign in again.");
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
          errorText(data, `Request failed (${response.status}).`),
        );
      }
      return data;
    },
    [authenticatedFetch],
  );

  const fetchFishList = useCallback(async () => {
    setLoadingFish(true);
    try {
      const data = await apiRequest(
        `${FISH_LIST_API}${FISH_LIST_API.includes("?") ? "&" : "?"}_=${Date.now()}`,
      );
      const activeFish = unwrap(data).filter((f) => f.is_active !== false);
      setFishList(activeFish);
      setRowForms((previous) => {
        const next = { ...previous };
        activeFish.forEach((fish) => {
          if (!next[fish.id])
            next[fish.id] = {
              fish_type: fish.fish_size || "",
              fish_quan: "",
              fish_weight: "",
              entry_date: today(),
            };
        });
        return next;
      });
    } catch (e) {
      setError(e.message || "Unable to load fish list.");
      setFishList([]);
    } finally {
      setLoadingFish(false);
    }
  }, [apiRequest]);

  const fetchStocks = useCallback(
    async (isRefresh = false) => {
      isRefresh ? setRefreshing(true) : setLoadingStocks(true);
      try {
        const data = await apiRequest(
          `${FISH_STOCK_API}${FISH_STOCK_API.includes("?") ? "&" : "?"}_=${Date.now()}`,
        );
        setStocks(unwrap(data));
        setSelectedIds([]);
      } catch (e) {
        setError(e.message || "Unable to fetch fish stock records.");
        setStocks([]);
      } finally {
        setLoadingStocks(false);
        setRefreshing(false);
      }
    },
    [apiRequest],
  );

  useEffect(() => {
    if (!authLoading) {
      fetchFishList();
      fetchStocks();
    }
  }, [authLoading, user?.id, fetchFishList, fetchStocks]);

  const updateRow = (id, field, value) => {
    setRowForms((prev) => ({ ...prev, [id]: { ...prev[id], [field]: value } }));
  };

  const validatePayload = (payload) => {
    const errors = {};
    if (!payload.fish_name?.trim()) errors.fish_name = "Fish name is required.";
    if (!payload.fish_type?.trim()) errors.fish_type = "Fish size is required.";
    if (
      payload.fish_quan === "" ||
      !Number.isInteger(Number(payload.fish_quan)) ||
      Number(payload.fish_quan) < 0
    )
      errors.fish_quan = "Enter a valid whole quantity.";
    if (
      payload.fish_weight === "" ||
      !Number.isFinite(Number(payload.fish_weight)) ||
      Number(payload.fish_weight) < 0
    )
      errors.fish_weight = "Enter a valid weight.";
    if (!payload.entry_date) errors.entry_date = "Entry date is required.";
    return errors;
  };

  const addEntry = async (fish) => {
    const values = rowForms[fish.id] || {};
    const payload = {
      fish_name: fish.fish_name,
      fish_type: values.fish_type || fish.fish_size || "",
      fish_quan: values.fish_quan,
      fish_weight: values.fish_weight,
      entry_date: values.entry_date || today(),
    };
    const errors = validatePayload(payload);
    if (Object.keys(errors).length) {
      setError(`${fish.fish_name}: ${Object.values(errors)[0]}`);
      return;
    }
    setSavingFishId(fish.id);
    setError("");
    setSuccess("");
    try {
      await apiRequest(FISH_STOCK_API, {
        method: "POST",
        body: JSON.stringify({
          ...payload,
          fish_quan: Number(payload.fish_quan),
          fish_weight: Number(payload.fish_weight),
        }),
      });
      setSuccess(`${fish.fish_name} entry added successfully.`);
      setRowForms((prev) => ({
        ...prev,
        [fish.id]: {
          fish_type: fish.fish_size || "",
          fish_quan: "",
          fish_weight: "",
          entry_date: today(),
        },
      }));
      await fetchStocks(true);
    } catch (e) {
      setError(e.message || "Unable to add fish entry.");
    } finally {
      setSavingFishId(null);
    }
  };

  const openEdit = (stock) => {
    setEditing(stock);
    setEditForm({
      fish_name: stock.fish_name || "",
      fish_type: stock.fish_type || "",
      fish_quan: String(stock.fish_quan ?? ""),
      fish_weight: String(stock.fish_weight ?? ""),
      entry_date: stock.entry_date || today(),
    });
    setEditErrors({});
  };

  const saveEdit = async (event) => {
    event.preventDefault();
    const payload = { ...editForm };
    const errors = validatePayload(payload);
    setEditErrors(errors);
    if (Object.keys(errors).length) return;
    setUpdating(true);
    setError("");
    setSuccess("");
    try {
      await apiRequest(FISH_STOCK_API, {
        method: "PUT",
        body: JSON.stringify({
          id: editing.id,
          ...payload,
          fish_quan: Number(payload.fish_quan),
          fish_weight: Number(payload.fish_weight),
        }),
      });
      setEditing(null);
      setSuccess("Fish stock entry updated successfully.");
      await fetchStocks(true);
    } catch (e) {
      setError(e.message || "Unable to update fish stock entry.");
    } finally {
      setUpdating(false);
    }
  };

  const visibleStocks = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return stocks;
    return stocks.filter((s) =>
      [s.fish_name, s.fish_type, s.far_id, s.created_by, s.entry_date].some(
        (v) =>
          String(v || "")
            .toLowerCase()
            .includes(q),
      ),
    );
  }, [stocks, search]);

  const toggleSelect = (id) =>
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  const toggleAll = (checked) =>
    setSelectedIds((prev) =>
      checked
        ? [...new Set([...prev, ...visibleStocks.map((s) => s.id)])]
        : prev.filter((id) => !visibleStocks.some((s) => s.id === id)),
    );

  const deleteSelected = async () => {
    const ids = selectedIds.filter((id) => stocks.some((s) => s.id === id));
    if (!ids.length) return setError("Select at least one record to delete.");
    if (!window.confirm(`Delete ${ids.length} selected fish stock record(s)?`))
      return;
    setDeleting(true);
    setError("");
    setSuccess("");
    try {
      await apiRequest(FISH_STOCK_API, {
        method: "DELETE",
        body: JSON.stringify({ ids }),
      });
      setSelectedIds([]);
      setSuccess("Selected fish stock records deleted successfully.");
      await fetchStocks(true);
    } catch (e) {
      setError(e.message || "Unable to delete selected records.");
    } finally {
      setDeleting(false);
    }
  };

  const totalQuantity = stocks.reduce(
    (sum, s) => sum + Number(s.fish_quan || 0),
    0,
  );
  const totalWeight = stocks.reduce(
    (sum, s) => sum + Number(s.fish_weight || 0),
    0,
  );
  const toggleSidebar = () => setSidebarOpen((v) => !v);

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
              <span className="farmer-fish-eyebrow">FARMER PORTAL</span>
              <h1>
                <FaFish /> Fish Stock Entry
              </h1>
              <p>
                Add fish stock entries and view the records submitted by you.
              </p>
            </div>
            <Button
              size="sm"
              variant="outline-primary"
              onClick={() => {
                fetchFishList();
                fetchStocks(true);
              }}
              disabled={refreshing || loadingFish}
            >
              {refreshing ? (
                <Spinner size="sm" animation="border" />
              ) : (
                <FaRedoAlt />
              )}{" "}
              Refresh
            </Button>
          </div>

          {error && (
            <Alert
              variant="danger"
              dismissible
              className="farmer-fish-alert"
              onClose={() => setError("")}
            >
              {error}
            </Alert>
          )}
          {success && (
            <Alert
              variant="success"
              dismissible
              className="farmer-fish-alert"
              onClose={() => setSuccess("")}
            >
              {success}
            </Alert>
          )}

          <div
            className="farmer-fish-tabs"
            role="tablist"
            aria-label="Fish stock sections"
          >
            <button
              type="button"
              className={activeTab === "add" ? "active" : ""}
              onClick={() => setActiveTab("add")}
            >
              <FaPlus /> Add Fish
            </button>
            <button
              type="button"
              className={activeTab === "view" ? "active" : ""}
              onClick={() => setActiveTab("view")}
            >
              <FaList /> View Fish{" "}
              <Badge bg="light" text="dark">
                {stocks.length}
              </Badge>
            </button>
          </div>

          {activeTab === "add" ? (
            <>
              <div className="farmer-fish-instruction">
                <span className="info-mark">i</span>
                <span>
                  <strong>Entry Instructions:</strong> Select the fish size,
                  enter the quantity and weight, and save the entry.
                </span>
              </div>
              <Card className="farmer-fish-list-card">
                <Card.Header className="farmer-fish-toolbar">
                  <div>
                    <span className="farmer-fish-section-label">
                      FISH STOCK ENTRY
                    </span>
                    <h2>Available Fish Varieties</h2>
                  </div>
                  <small>{fishList.length} active fish varieties</small>
                </Card.Header>
                <div className="farmer-fish-table-wrap">
                  <Table className="farmer-fish-entry-table mb-0" responsive>
                    <thead>
                      <tr>
                        <th>S.No.</th>
                        <th>Fish Name</th>
                        <th>Size</th>
                        <th>Quantity</th>
                        <th>Weight</th>
                        <th>Entry Date</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loadingFish || authLoading ? (
                        <tr>
                          <td colSpan={7} className="farmer-fish-state">
                            <Spinner size="sm" animation="border" /> Loading
                            fish list...
                          </td>
                        </tr>
                      ) : fishList.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="farmer-fish-state">
                            No active fish varieties found.
                          </td>
                        </tr>
                      ) : (
                        fishList.map((fish, index) => {
                          const values = rowForms[fish.id] || {};
                          return (
                            <tr key={fish.id}>
                              <td className="serial-cell">{index + 1}.</td>
                              <td>
                                <div className="entry-fish-name">
                                  <span className="fish-avatar">
                                    <FaFish />
                                  </span>
                                  <div>
                                    <strong>{fish.fish_name}</strong>
                                    <small>
                                      Fish Code: {fish.fish_code || "—"}
                                    </small>
                                  </div>
                                </div>
                              </td>
                                <td>
                                <Form.Select
                                  value={
                                    values.fish_type ??
                                    FISH_SIZES.includes(fish.fish_size)
                                      ? fish.fish_size
                                      : FISH_SIZES[0]
                                  }
                                  onChange={(e) =>
                                    updateRow(
                                      fish.id,
                                      "fish_type",
                                      e.target.value,
                                    )
                                  }
                                  aria-label={`${fish.fish_name} size`}
                                >
                                  {FISH_SIZES.map((size) => (
                                    <option key={size} value={size}>
                                      {size}
                                    </option>
                                  ))}
                                </Form.Select>
                              </td>
                              <td>
                                <Form.Control
                                  type="number"
                                  min="0"
                                  step="1"
                                  placeholder="Enter quantity"
                                  value={values.fish_quan || ""}
                                  onChange={(e) =>
                                    updateRow(
                                      fish.id,
                                      "fish_quan",
                                      e.target.value,
                                    )
                                  }
                                />
                              </td>
                              <td>
                                <Form.Control
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  placeholder="Enter weight"
                                  value={values.fish_weight || ""}
                                  onChange={(e) =>
                                    updateRow(
                                      fish.id,
                                      "fish_weight",
                                      e.target.value,
                                    )
                                  }
                                />
                              </td>
                              <td>
                                <Form.Control
                                  type="date"
                                  value={values.entry_date || today()}
                                  onChange={(e) =>
                                    updateRow(
                                      fish.id,
                                      "entry_date",
                                      e.target.value,
                                    )
                                  }
                                />
                              </td>
                              <td>
                                <Button
                                  size="sm"
                                  className="farmer-fish-add-btn"
                                  onClick={() => addEntry(fish)}
                                  disabled={savingFishId === fish.id}
                                >
                                  {savingFishId === fish.id ? (
                                    <Spinner size="sm" animation="border" />
                                  ) : (
                                    <>
                                      <FaPlus /> Add Entry
                                    </>
                                  )}
                                </Button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </Table>
                </div>
              </Card>
            </>
          ) : (
            <>
              <Row className="g-3 farmer-fish-stats">
                <Col sm={4}>
                  <Card className="farmer-fish-stat-card">
                    <Card.Body>
                      <span>Stock Records</span>
                      <strong>{stocks.length}</strong>
                    </Card.Body>
                  </Card>
                </Col>
                <Col sm={4}>
                  <Card className="farmer-fish-stat-card count">
                    <Card.Body>
                      <span>Total Quantity</span>
                      <strong>{totalQuantity.toLocaleString("en-IN")}</strong>
                    </Card.Body>
                  </Card>
                </Col>
                <Col sm={4}>
                  <Card className="farmer-fish-stat-card weight">
                    <Card.Body>
                      <span>Total Weight</span>
                      <strong>
                        {totalWeight.toFixed(2)} <small>kg</small>
                      </strong>
                    </Card.Body>
                  </Card>
                </Col>
              </Row>
              <Card className="farmer-fish-list-card">
                <Card.Header className="farmer-fish-toolbar">
                  <div>
                    <span className="farmer-fish-section-label">
                      STOCK REGISTER
                    </span>
                    <h2>My Fish Entries</h2>
                    <small>
                      {visibleStocks.length} of {stocks.length} records
                    </small>
                  </div>
                  <div className="farmer-fish-toolbar-actions">
                    {selectedIds.length > 0 && (
                      <Button
                        size="sm"
                        variant="outline-danger"
                        onClick={deleteSelected}
                        disabled={deleting}
                      >
                        {deleting ? (
                          <Spinner size="sm" animation="border" />
                        ) : (
                          <FaTrashAlt />
                        )}{" "}
                        Delete Selected ({selectedIds.length})
                      </Button>
                    )}
                    <Form.Control
                      className="farmer-fish-search"
                      type="search"
                      placeholder="Search fish, size, farmer ID..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </div>
                </Card.Header>
                <div className="farmer-fish-table-wrap">
                  <Table className="farmer-fish-table mb-0">
                    <thead>
                      <tr>
                        <th className="farmer-fish-select-cell">
                          <Form.Check
                            checked={
                              visibleStocks.length > 0 &&
                              visibleStocks.every((s) =>
                                selectedIds.includes(s.id),
                              )
                            }
                            onChange={(e) => toggleAll(e.target.checked)}
                          />
                        </th>
                        <th>S.No.</th>
                        <th>Fish Name</th>
                        <th>Size</th>
                        <th>Quantity</th>
                        <th>Weight</th>
                        <th>Entry Date</th>
                        <th>Farmer ID</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loadingStocks || authLoading ? (
                        <tr>
                          <td colSpan={9} className="farmer-fish-state">
                            <Spinner size="sm" animation="border" /> Loading
                            entries...
                          </td>
                        </tr>
                      ) : visibleStocks.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="farmer-fish-state">
                            No fish entries found.
                          </td>
                        </tr>
                      ) : (
                        visibleStocks.map((stock, index) => (
                          <tr key={stock.id}>
                            <td className="farmer-fish-select-cell">
                              <Form.Check
                                checked={selectedIds.includes(stock.id)}
                                onChange={() => toggleSelect(stock.id)}
                              />
                            </td>
                            <td>{index + 1}</td>
                            <td className="farmer-fish-name">
                              {stock.fish_name || "—"}
                            </td>
                            <td>{stock.fish_type || "—"}</td>
                            <td>
                              {Number(stock.fish_quan || 0).toLocaleString(
                                "en-IN",
                              )}
                            </td>
                            <td>{Number(stock.fish_weight || 0).toFixed(2)}</td>
                            <td>{stock.entry_date || "—"}</td>
                            <td>{stock.far_id || "—"}</td>
                            <td>
                              <Button
                                size="sm"
                                variant="outline-primary"
                                className="farmer-fish-edit-btn"
                                onClick={() => openEdit(stock)}
                              >
                                <FaEdit /> Edit
                              </Button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </Table>
                </div>
              </Card>
            </>
          )}
        </Container>
      </div>

      <Modal
        show={!!editing}
        onHide={() => setEditing(null)}
        centered
        className="farmer-fish-modal"
      >
        <Modal.Header closeButton>
          <div>
            <span className="farmer-fish-section-label">EDIT FISH ENTRY</span>
            <Modal.Title>Update Fish Stock</Modal.Title>
          </div>
        </Modal.Header>
        <Form onSubmit={saveEdit} noValidate>
          <Modal.Body>
            <Row className="g-3">
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Fish Name</Form.Label>
                  <Form.Control value={editForm.fish_name} readOnly />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Fish Size</Form.Label>
                  <Form.Control value={editForm.fish_type} readOnly />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Quantity *</Form.Label>
                  <Form.Control
                    type="number"
                    min="0"
                    step="1"
                    value={editForm.fish_quan}
                    isInvalid={!!editErrors.fish_quan}
                    onChange={(e) =>
                      setEditForm((p) => ({ ...p, fish_quan: e.target.value }))
                    }
                  />
                  <Form.Control.Feedback type="invalid">
                    {editErrors.fish_quan}
                  </Form.Control.Feedback>
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Weight *</Form.Label>
                  <Form.Control
                    type="number"
                    min="0"
                    step="0.01"
                    value={editForm.fish_weight}
                    isInvalid={!!editErrors.fish_weight}
                    onChange={(e) =>
                      setEditForm((p) => ({
                        ...p,
                        fish_weight: e.target.value,
                      }))
                    }
                  />
                  <Form.Control.Feedback type="invalid">
                    {editErrors.fish_weight}
                  </Form.Control.Feedback>
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Entry Date *</Form.Label>
                  <Form.Control
                    type="date"
                    value={editForm.entry_date}
                    isInvalid={!!editErrors.entry_date}
                    onChange={(e) =>
                      setEditForm((p) => ({ ...p, entry_date: e.target.value }))
                    }
                  />
                  <Form.Control.Feedback type="invalid">
                    {editErrors.entry_date}
                  </Form.Control.Feedback>
                </Form.Group>
              </Col>
            </Row>
          </Modal.Body>
          <Modal.Footer>
            <Button
              variant="outline-secondary"
              onClick={() => setEditing(null)}
              disabled={updating}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="farmer-fish-save-btn"
              disabled={updating}
            >
              {updating ? <Spinner size="sm" animation="border" /> : <FaSave />}{" "}
              Save Changes
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </div>
  );
};

export default FarmerAddFish;
