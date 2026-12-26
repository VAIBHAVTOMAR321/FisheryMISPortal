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
import InspectorLeftNav from "./InspectorLeftNav";
import InspectorHeader from "./InspectorHeader";
import { apiUrl } from "../../../api";
import { useAuth } from "../../../context/AuthContext";
import "./InspectorFishProduction.css";

const PRODUCTION_API = apiUrl("inspector/fish-production/");
const RESOURCES_API = apiUrl("fish-production-resources/");
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const emptyEntry = () => ({
  block: "",
  month: "",
  year: "",
  resource_id: "",
  nos: "",
  unit_prod: "",
  pang: "0",
  carp: "0",
  trout: "0",
});

const getErrorMessage = (data, fallback) =>
  typeof data === "string"
    ? data
    : data?.detail || data?.message || data?.error || fallback;

const unwrapList = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.results)) return payload.results;
  return [];
};

const formatNumber = (value, maximumFractionDigits = 2) => {
  if (value === null || value === undefined || value === "") return "—";
  const number = Number(value);
  if (!Number.isFinite(number)) return "—";
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits }).format(number);
};

const validateEntry = (values, includeLocation = true) => {
  if (includeLocation && !values.block) return "Select an allotted block.";
  if (includeLocation && !values.month) return "Select a month.";
  if (includeLocation && !values.year.trim()) return "Enter the financial year.";
  if (includeLocation && !values.resource_id) return "Select a production resource.";
  if (
    values.nos === "" ||
    !Number.isInteger(Number(values.nos)) ||
    Number(values.nos) < 0
  ) {
    return "Enter a valid whole-number count.";
  }
  if (
    values.unit_prod === "" ||
    !Number.isFinite(Number(values.unit_prod)) ||
    Number(values.unit_prod) < 0
  ) {
    return "Enter a valid production per unit value.";
  }
  for (const species of ["pang", "carp", "trout"]) {
    if (
      values[species] === "" ||
      !Number.isFinite(Number(values[species])) ||
      Number(values[species]) < 0
    ) {
      return `Enter a valid ${species.toUpperCase()} production value.`;
    }
  }
  return "";
};

const InspectorFishProduction = () => {
  const { authenticatedFetch, loading: authLoading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const [records, setRecords] = useState([]);
  const [resources, setResources] = useState([]);
  const [allottedBlocks, setAllottedBlocks] = useState([]);
  const [district, setDistrict] = useState("");
  const [inspectorId, setInspectorId] = useState("");
  const [entry, setEntry] = useState(emptyEntry);
  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [selectedIds, setSelectedIds] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [loadingResources, setLoadingResources] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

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
          getErrorMessage(data, `Request failed (${response.status}).`),
        );
      }
      return data;
    },
    [authenticatedFetch],
  );

  const fetchRecords = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      try {
        const result = await apiRequest(`${PRODUCTION_API}?_=${Date.now()}`);
        const rows = unwrapList(result);
        setRecords(rows);
        setAllottedBlocks(
          Array.isArray(result?.allotted_blocks) ? result.allotted_blocks : [],
        );
        setDistrict(result?.district || "");
        setInspectorId(result?.inspector_id || "");
        setSelectedIds([]);
      } catch (err) {
        setError(err.message || "Unable to fetch fish production records.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [apiRequest],
  );

  const fetchResources = useCallback(async () => {
    setLoadingResources(true);
    try {
      const result = await apiRequest(`${RESOURCES_API}?_=${Date.now()}`);
      setResources(unwrapList(result));
    } catch (err) {
      setError(err.message || "Unable to fetch production resources.");
    } finally {
      setLoadingResources(false);
    }
  }, [apiRequest]);

  const refreshAll = useCallback(async () => {
    setError("");
    await Promise.all([fetchRecords(true), fetchResources()]);
  }, [fetchRecords, fetchResources]);

  useEffect(() => {
    if (!authLoading) {
      fetchRecords();
      fetchResources();
    }
  }, [authLoading, fetchRecords, fetchResources]);

  const selectedResource = resources.find(
    (resource) => String(resource.id) === String(entry.resource_id),
  );

  const addRecord = async (event) => {
    event.preventDefault();
    const validationError = validateEntry(entry);
    if (validationError || !selectedResource) {
      setError(validationError || "Select a valid production resource.");
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      await apiRequest(PRODUCTION_API, {
        method: "POST",
        body: JSON.stringify({
          block: entry.block,
          month: entry.month,
          year: entry.year.trim(),
          resource_name: selectedResource.resource_name,
          nos: entry.nos,
          unit_prod: entry.unit_prod,
          quan_unit: selectedResource.quan_unit,
          pang: Number(entry.pang),
          carp: Number(entry.carp),
          trout: Number(entry.trout),
        }),
      });
      setEntry(emptyEntry());
      setSuccess("Fish production record added successfully.");
      await fetchRecords(true);
    } catch (err) {
      setError(err.message || "Unable to add fish production record.");
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (record) => {
    setEditing(record);
    setEditForm({
      nos: String(record.nos ?? ""),
      unit_prod: String(record.unit_prod ?? ""),
      pang: String(record.pang ?? "0"),
      carp: String(record.carp ?? "0"),
      trout: String(record.trout ?? "0"),
    });
  };

  const saveEdit = async (event) => {
    event.preventDefault();
    const validationError = validateEntry(editForm, false);
    if (validationError) {
      setError(validationError);
      return;
    }
    setUpdating(true);
    setError("");
    setSuccess("");
    try {
      await apiRequest(PRODUCTION_API, {
        method: "PUT",
        body: JSON.stringify({
          id: editing.id,
          block: editing.block,
          month: editing.month,
          year: editing.year,
          resource_name: editing.resource_name,
          nos: editForm.nos,
          unit_prod: editForm.unit_prod,
          quan_unit: editing.quan_unit,
          pang: Number(editForm.pang),
          carp: Number(editForm.carp),
          trout: Number(editForm.trout),
        }),
      });
      setEditing(null);
      setSuccess("Fish production record updated successfully.");
      await fetchRecords(true);
    } catch (err) {
      setError(err.message || "Unable to update fish production record.");
    } finally {
      setUpdating(false);
    }
  };

  const visibleRecords = useMemo(() => {
    const query = search.trim().toLowerCase();
    return records.filter((record) => {
      const matchesSearch =
        !query ||
        [
          record.block,
          record.month,
          record.year,
          record.resource_name,
          record.quan_unit,
          record.status,
          record.created_by,
          record.updated_by,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(query);
      const matchesStatus =
        statusFilter === "all" ||
        String(record.status || "").toLowerCase() === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [records, search, statusFilter]);

  const toggleAll = (checked) => {
    setSelectedIds((current) =>
      checked
        ? [...new Set([...current, ...visibleRecords.map((record) => record.id)])]
        : current.filter(
            (id) => !visibleRecords.some((record) => record.id === id),
          ),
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
    const ids = selectedIds.filter((id) =>
      records.some((record) => record.id === id),
    );
    if (!ids.length) return;
    if (!window.confirm(`Delete ${ids.length} selected production record(s)?`)) {
      return;
    }
    setDeleting(true);
    setError("");
    setSuccess("");
    try {
      await apiRequest(PRODUCTION_API, {
        method: "DELETE",
        body: JSON.stringify({ ids }),
      });
      setSuccess("Selected fish production records deleted successfully.");
      setSelectedIds([]);
      await fetchRecords(true);
    } catch (err) {
      setError(err.message || "Unable to delete selected production records.");
    } finally {
      setDeleting(false);
    }
  };

  const speciesTotals = ["pang", "carp", "trout"].map((species) => ({
    species,
    total: records.reduce(
      (sum, record) => sum + (Number(record[species]) || 0),
      0,
    ),
  }));

  const toggleSidebar = () => setSidebarOpen((current) => !current);

  return (
    <div className="dashboard-container inspector-production-dashboard">
      <InspectorLeftNav
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        isMobile={isMobile}
        isTablet={isTablet}
      />
      <div className="main-content-dash inspector-production-main">
        <InspectorHeader toggleSidebar={toggleSidebar} />
        <Container fluid className="dashboard-box inspector-production-page">
          <div className="inspector-production-heading">
            <div>
              <span className="inspector-production-eyebrow">INSPECTOR PORTAL</span>
              <h1><FaFish /> Fish Production</h1>
              <p>
                Record and review block-wise fish production.
                {district ? ` ${district} District` : ""}
                {inspectorId ? ` · ${inspectorId}` : ""}
              </p>
            </div>
            <Button
              className="inspector-production-refresh"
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
              className="inspector-production-alert"
              onClose={() => setError("")}
            >
              {error}
            </Alert>
          )}
          {success && (
            <Alert
              variant="success"
              dismissible
              className="inspector-production-alert"
              onClose={() => setSuccess("")}
            >
              {success}
            </Alert>
          )}

          <Row className="g-3 inspector-production-summary">
            <Col sm={6} xl={3}>
              <Card className="inspector-production-stat">
                <Card.Body>
                  <span className="inspector-production-stat-icon records"><FaFish /></span>
                  <div><small>Production Records</small><strong>{records.length}</strong></div>
                </Card.Body>
              </Card>
            </Col>
            {speciesTotals.map(({ species, total }) => (
              <Col key={species} sm={6} xl={3}>
                <Card className="inspector-production-stat">
                  <Card.Body>
                    <span className={`inspector-production-stat-icon ${species}`}><FaFish /></span>
                    <div>
                      <small>{species === "pang" ? "Pangasius" : species[0].toUpperCase() + species.slice(1)} total</small>
                      <strong>{formatNumber(total)}</strong>
                    </div>
                  </Card.Body>
                </Card>
              </Col>
            ))}
          </Row>

          <Card className="inspector-production-card inspector-production-entry">
            <Card.Header className="inspector-production-card-heading">
              <div>
                <span className="inspector-production-section-label">NEW ENTRY</span>
                <h2>Add Fish Production Record</h2>
              </div>
              <Badge bg="light" text="dark">{allottedBlocks.length} allotted blocks</Badge>
            </Card.Header>
            <Card.Body>
              <Form onSubmit={addRecord}>
                <Row className="g-3">
                  <Col lg={3} md={6}>
                    <Form.Group>
                      <Form.Label>Block <span>*</span></Form.Label>
                      <Form.Select
                        value={entry.block}
                        onChange={(event) => setEntry((current) => ({ ...current, block: event.target.value }))}
                        disabled={!allottedBlocks.length}
                        required
                      >
                        <option value="">Select allotted block</option>
                        {allottedBlocks.map((block) => <option key={block} value={block}>{block}</option>)}
                      </Form.Select>
                    </Form.Group>
                  </Col>
                  <Col lg={2} md={6}>
                    <Form.Group>
                      <Form.Label>Month <span>*</span></Form.Label>
                      <Form.Select
                        value={entry.month}
                        onChange={(event) => setEntry((current) => ({ ...current, month: event.target.value }))}
                        required
                      >
                        <option value="">Select month</option>
                        {MONTHS.map((month) => <option key={month} value={month}>{month}</option>)}
                      </Form.Select>
                    </Form.Group>
                  </Col>
                  <Col lg={2} md={6}>
                    <Form.Group>
                      <Form.Label>Financial Year <span>*</span></Form.Label>
                      <Form.Control
                        value={entry.year}
                        onChange={(event) => setEntry((current) => ({ ...current, year: event.target.value }))}
                        placeholder="e.g. 2023-24"
                        required
                      />
                    </Form.Group>
                  </Col>
                  <Col lg={3} md={6}>
                    <Form.Group>
                      <Form.Label>Production Resource <span>*</span></Form.Label>
                      <Form.Select
                        value={entry.resource_id}
                        onChange={(event) => setEntry((current) => ({ ...current, resource_id: event.target.value }))}
                        disabled={loadingResources || !resources.length}
                        required
                      >
                        <option value="">
                          {loadingResources ? "Loading resources..." : "Select resource"}
                        </option>
                        {resources.map((resource) => (
                          <option key={resource.id} value={resource.id}>
                            {resource.resource_name}
                          </option>
                        ))}
                      </Form.Select>
                    </Form.Group>
                  </Col>
                  <Col lg={2} md={6}>
                    <Form.Group>
                      <Form.Label>Quantity Unit</Form.Label>
                      <Form.Control value={selectedResource?.quan_unit || ""} placeholder="Auto-filled" readOnly />
                    </Form.Group>
                  </Col>
                  <Col md={4} sm={6}>
                    <Form.Group>
                      <Form.Label>Number of Resources <span>*</span></Form.Label>
                      <Form.Control
                        type="number"
                        min="0"
                        step="1"
                        value={entry.nos}
                        onChange={(event) => setEntry((current) => ({ ...current, nos: event.target.value }))}
                        placeholder="e.g. 102"
                        required
                      />
                    </Form.Group>
                  </Col>
                  <Col md={4} sm={6}>
                    <Form.Group>
                      <Form.Label>Production per Unit <span>*</span></Form.Label>
                      <Form.Control
                        type="number"
                        min="0"
                        step="any"
                        value={entry.unit_prod}
                        onChange={(event) => setEntry((current) => ({ ...current, unit_prod: event.target.value }))}
                        placeholder="e.g. 0.730"
                        required
                      />
                    </Form.Group>
                  </Col>
                  {["pang", "carp", "trout"].map((species) => (
                    <Col key={species} md={4} sm={6}>
                      <Form.Group>
                        <Form.Label>{species === "pang" ? "Pangasius" : species[0].toUpperCase() + species.slice(1)} Production <span>*</span></Form.Label>
                        <Form.Control
                          type="number"
                          min="0"
                          step="any"
                          value={entry[species]}
                          onChange={(event) => setEntry((current) => ({ ...current, [species]: event.target.value }))}
                          required
                        />
                      </Form.Group>
                    </Col>
                  ))}
                  <Col xs={12} className="inspector-production-submit">
                    <Button
                      type="submit"
                      className="inspector-production-primary"
                      disabled={saving || authLoading || !allottedBlocks.length || !resources.length}
                    >
                      {saving ? <Spinner size="sm" animation="border" /> : <FaPlus />}
                      <span>{saving ? "Saving..." : "Add Production Record"}</span>
                    </Button>
                  </Col>
                </Row>
              </Form>
              {!loading && !allottedBlocks.length && (
                <p className="inspector-production-hint">
                  No allotted blocks are available for your account.
                </p>
              )}
            </Card.Body>
          </Card>

          <Card className="inspector-production-card inspector-production-register">
            <Card.Header className="inspector-production-card-heading inspector-production-toolbar">
              <div>
                <span className="inspector-production-section-label">PRODUCTION REGISTER</span>
                <h2>Fish Production Records <Badge bg="light" text="dark">{visibleRecords.length}</Badge></h2>
              </div>
              <div className="inspector-production-tools">
                {selectedIds.length > 0 && (
                  <Button variant="outline-danger" onClick={deleteSelected} disabled={deleting}>
                    {deleting ? <Spinner size="sm" animation="border" /> : <FaTrashAlt />}
                    <span>Delete ({selectedIds.length})</span>
                  </Button>
                )}
                <Form.Control
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search block, resource, year..."
                  aria-label="Search fish production records"
                />
                <Form.Select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  aria-label="Filter production records by status"
                >
                  <option value="all">All statuses</option>
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                </Form.Select>
              </div>
            </Card.Header>
            <div className="inspector-production-table-wrap">
              <Table className="inspector-production-table mb-0">
                <thead>
                  <tr>
                    <th className="inspector-production-check">
                      <Form.Check
                        aria-label="Select all visible production records"
                        checked={visibleRecords.length > 0 && visibleRecords.every((record) => selectedIds.includes(record.id))}
                        onChange={(event) => toggleAll(event.target.checked)}
                      />
                    </th>
                    <th>Block &amp; Period</th>
                    <th>Resource</th>
                    <th>Nos.</th>
                    <th>Unit Production</th>
                    <th>Pangasius</th>
                    <th>Carp</th>
                    <th>Trout</th>
                    <th>Status</th>
                    <th className="text-end">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {loading || authLoading ? (
                    <tr><td colSpan={10} className="inspector-production-state"><Spinner size="sm" animation="border" /> Loading production records...</td></tr>
                  ) : visibleRecords.length === 0 ? (
                    <tr><td colSpan={10} className="inspector-production-state">No fish production records found.</td></tr>
                  ) : visibleRecords.map((record) => (
                    <tr key={record.id}>
                      <td className="inspector-production-check">
                        <Form.Check
                          aria-label={`Select ${record.block} ${record.month} fish production record`}
                          checked={selectedIds.includes(record.id)}
                          onChange={() => toggleSelected(record.id)}
                        />
                      </td>
                      <td>
                        <strong className="inspector-production-block">{record.block || "—"}</strong>
                        <small className="inspector-production-period">{record.month || "—"} · {record.year || "—"}</small>
                      </td>
                      <td>
                        <strong>{record.resource_name || "—"}</strong>
                        <small className="inspector-production-period">{record.quan_unit || "Unit not set"}</small>
                      </td>
                      <td>{formatNumber(record.nos, 0)}</td>
                      <td>{formatNumber(record.unit_prod, 3)}</td>
                      <td>{formatNumber(record.pang)}</td>
                      <td>{formatNumber(record.carp)}</td>
                      <td>{formatNumber(record.trout)}</td>
                      <td>
                        <Badge className={`inspector-production-status status-${String(record.status || "unknown").toLowerCase()}`}>
                          {record.status || "Unknown"}
                        </Badge>
                      </td>
                      <td className="text-end">
                        <Button
                          size="sm"
                          variant="outline-primary"
                          className="inspector-production-edit"
                          onClick={() => openEdit(record)}
                          aria-label={`Edit production record for ${record.block}`}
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

      <Modal
        show={!!editing}
        onHide={() => !updating && setEditing(null)}
        centered
        className="inspector-production-modal"
      >
        <Modal.Header closeButton>
          <div>
            <span className="inspector-production-section-label">UPDATE RECORD</span>
            <Modal.Title>Edit Fish Production</Modal.Title>
          </div>
        </Modal.Header>
        <Form onSubmit={saveEdit}>
          <Modal.Body>
            <div className="inspector-production-edit-summary">
              <strong>{editing?.block} · {editing?.month} {editing?.year}</strong>
              <span>{editing?.resource_name} · {editing?.quan_unit}</span>
            </div>
            <Row className="g-3">
              {[
                { key: "nos", label: "Number of Resources", step: "1" },
                { key: "unit_prod", label: "Production per Unit", step: "any" },
                { key: "pang", label: "Pangasius Production", step: "any" },
                { key: "carp", label: "Carp Production", step: "any" },
                { key: "trout", label: "Trout Production", step: "any" },
              ].map((field) => (
                <Col key={field.key} md={6}>
                  <Form.Group>
                    <Form.Label>{field.label} <span>*</span></Form.Label>
                    <Form.Control
                      type="number"
                      min="0"
                      step={field.step}
                      value={editForm[field.key] ?? ""}
                      onChange={(event) => setEditForm((current) => ({ ...current, [field.key]: event.target.value }))}
                      required
                    />
                  </Form.Group>
                </Col>
              ))}
            </Row>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="outline-secondary" onClick={() => setEditing(null)} disabled={updating}>
              Cancel
            </Button>
            <Button type="submit" className="inspector-production-primary" disabled={updating}>
              {updating ? <Spinner size="sm" animation="border" /> : <FaSave />}
              <span>Save Changes</span>
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </div>
  );
};

export default InspectorFishProduction;
