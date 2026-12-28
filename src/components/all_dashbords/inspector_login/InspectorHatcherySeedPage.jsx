import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  Col,
  Container,
  Form,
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
  FaSeedling,
  FaTrashAlt,
  FaTimes,
} from "react-icons/fa";
import InspectorLeftNav from "./InspectorLeftNav";
import InspectorHeader from "./InspectorHeader";
import { apiUrl, getCurrentFinancialYear } from "../../../api";
import { useAuth } from "../../../context/AuthContext";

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

const makeEmptyEntry = (fields) => ({
  hatchery: "",
  financial_year: getCurrentFinancialYear(),
  month: String(new Date().getMonth() + 1),
  species: "",
  ...Object.fromEntries(fields.map(({ key }) => [key, ""])),
});

const InspectorHatcherySeedPage = ({ config }) => {
  const { authenticatedFetch, loading: authLoading } = useAuth();
  const apiEndpoint = useMemo(() => apiUrl(config.endpoint), [config.endpoint]);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const [records, setRecords] = useState([]);
  const [hatcheries, setHatcheries] = useState([]);
  const [entry, setEntry] = useState(() => makeEmptyEntry(config.fields));
  const [editingId, setEditingId] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [district, setDistrict] = useState("");
  const [inspectorId, setInspectorId] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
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
          ...options.headers,
        },
      });
      const data = await response.json().catch(() => ({}));
      if (
        !response.ok ||
        data?.success === false ||
        data?.status === false ||
        data?.status === "error" ||
        data?.error
      ) {
        throw new Error(
          getErrorMessage(data, `Request failed (${response.status}).`),
        );
      }
      return data;
    },
    [authenticatedFetch],
  );

  const fetchPageData = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError("");

      try {
        const [result, hatcheryResult] = await Promise.all([
          apiRequest(`${apiEndpoint}?_=${Date.now()}`),
          apiRequest(`${apiUrl("inspector/hatcheries/")}?_=${Date.now()}`).catch(
            (hatcheryError) => {
              setError(
                `Seed records loaded, but hatchery choices could not be loaded: ${hatcheryError.message}`,
              );
              return null;
            },
          ),
        ]);
        setRecords(unwrapList(result));
        setDistrict(result?.district || "");
        setInspectorId(result?.inspector_id || "");
        if (hatcheryResult) setHatcheries(unwrapList(hatcheryResult));
        setSelectedIds([]);
      } catch (requestError) {
        setError(requestError.message || `Unable to load ${config.title.toLowerCase()} records.`);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [apiEndpoint, apiRequest, config.title],
  );

  useEffect(() => {
    if (!authLoading) fetchPageData();
  }, [authLoading, fetchPageData]);

  const hatcheryOptions = useMemo(() => {
    const options = new Map();
    hatcheries.forEach((hatchery) => {
      if (hatchery?.id !== undefined && hatchery?.id !== null) {
        options.set(String(hatchery.id), hatchery.hatchery_name || `Hatchery ${hatchery.id}`);
      }
    });
    records.forEach((record) => {
      if (record?.hatchery !== undefined && record?.hatchery !== null) {
        const id = String(record.hatchery);
        if (!options.has(id)) {
          options.set(id, record.hatchery_name || `Hatchery ${id}`);
        }
      }
    });
    return [...options.entries()].map(([id, name]) => ({ id, name }));
  }, [hatcheries, records]);

  const updateEntry = (key, value) => {
    setEntry((current) => ({ ...current, [key]: value }));
  };

  const resetForm = () => {
    setEntry(makeEmptyEntry(config.fields));
    setEditingId(null);
  };

  const validateEntry = () => {
    if (!entry.hatchery) return "Choose a hatchery.";
    if (!entry.financial_year.trim()) return "Enter the financial year.";
    if (!entry.month) return "Choose a month.";
    if (!entry.species.trim()) return "Enter a species.";
    for (const field of config.fields) {
      const value = entry[field.key];
      if (
        value === "" ||
        !Number.isFinite(Number(value)) ||
        Number(value) < 0 ||
        (field.integer && !Number.isInteger(Number(value)))
      ) {
        return `Enter a valid ${field.label.toLowerCase()}${field.integer ? " (whole number)" : ""}.`;
      }
    }
    return "";
  };

  const saveEntry = async (event) => {
    event.preventDefault();
    const validationError = validateEntry();
    if (validationError) {
      setError(validationError);
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");
    const payload = {
      hatchery: Number(entry.hatchery),
      financial_year: entry.financial_year.trim(),
      month: Number(entry.month),
      species: entry.species.trim(),
      ...Object.fromEntries(
        config.fields.map(({ key }) => [key, Number(entry[key])]),
      ),
    };

    try {
      await apiRequest(apiEndpoint, {
        method: editingId === null ? "POST" : "PUT",
        body: JSON.stringify(
          editingId === null ? payload : { id: editingId, ...payload },
        ),
      });
      setSuccess(
        editingId === null
          ? `${config.title} record added successfully.`
          : `${config.title} record updated successfully.`,
      );
      resetForm();
      await fetchPageData(true);
    } catch (requestError) {
      setError(requestError.message || `Unable to save ${config.title.toLowerCase()} record.`);
    } finally {
      setSaving(false);
    }
  };

  const editRecord = (record) => {
    setEditingId(record.id);
    setEntry({
      hatchery: String(record.hatchery ?? ""),
      financial_year: String(record.financial_year ?? ""),
      month: String(record.month ?? ""),
      species: record.species ?? "",
      ...Object.fromEntries(
        config.fields.map(({ key }) => [key, String(record[key] ?? "")]),
      ),
    });
    setError("");
    setSuccess("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const deleteSelected = async () => {
    const ids = selectedIds.filter((id) =>
      records.some((record) => String(record.id) === String(id)),
    );
    if (!ids.length) return;
    if (!window.confirm(`Delete ${ids.length} selected ${config.title.toLowerCase()} record(s)?`)) {
      return;
    }
    setDeleting(true);
    setError("");
    setSuccess("");
    try {
      await apiRequest(apiEndpoint, {
        method: "DELETE",
        body: JSON.stringify({ ids }),
      });
      setSuccess(`${ids.length} record(s) deleted successfully.`);
      setSelectedIds([]);
      await fetchPageData(true);
    } catch (requestError) {
      setError(requestError.message || `Unable to delete ${config.title.toLowerCase()} records.`);
    } finally {
      setDeleting(false);
    }
  };

  const toggleSelected = (id) => {
    setSelectedIds((current) =>
      current.some((selectedId) => String(selectedId) === String(id))
        ? current.filter((selectedId) => String(selectedId) !== String(id))
        : [...current, id],
    );
  };

  const allSelected =
    records.length > 0 &&
    records.every((record) =>
      selectedIds.some((id) => String(id) === String(record.id)),
    );
  const toggleAll = (checked) =>
    setSelectedIds(checked ? records.map((record) => record.id) : []);
  const toggleSidebar = () => setSidebarOpen((current) => !current);

  return (
    <div className={`dashboard-container inspector-seed-page ${config.pageClass}`}>
      <InspectorLeftNav
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        isMobile={isMobile}
        isTablet={isTablet}
      />
      <div className="main-content-dash inspector-seed-main">
        <InspectorHeader toggleSidebar={toggleSidebar} />
        <Container fluid className="dashboard-box inspector-seed-content">
          <div className="inspector-seed-heading">
            <div>
              <span className="inspector-seed-eyebrow">INSPECTOR PORTAL · HATCHERY</span>
              <h1><FaSeedling /> {config.title}</h1>
              <p>
                {config.description}
                {district ? ` ${district} District` : ""}
                {inspectorId ? ` · ${inspectorId}` : ""}
              </p>
            </div>
            <Button
              variant="outline-primary"
              className="inspector-seed-refresh"
              onClick={() => fetchPageData(true)}
              disabled={loading || refreshing || authLoading}
            >
              {refreshing ? <Spinner size="sm" animation="border" /> : <FaRedoAlt />}
              <span>Refresh</span>
            </Button>
          </div>

          {error && (
            <Alert variant="danger" dismissible onClose={() => setError("")}>
              {error}
            </Alert>
          )}
          {success && (
            <Alert variant="success" dismissible onClose={() => setSuccess("")}>
              {success}
            </Alert>
          )}

          <Row className="g-3 inspector-seed-summary">
            <Col xs={6} md={4}>
              <Card className="inspector-seed-stat">
                <Card.Body>
                  <span className="inspector-seed-stat-icon"><FaFish /></span>
                  <div><small>Total records</small><strong>{records.length}</strong></div>
                </Card.Body>
              </Card>
            </Col>
            <Col xs={6} md={4}>
              <Card className="inspector-seed-stat">
                <Card.Body>
                  <span className="inspector-seed-stat-icon species"><FaSeedling /></span>
                  <div><small>Species recorded</small><strong>{new Set(records.map((record) => record.species).filter(Boolean)).size}</strong></div>
                </Card.Body>
              </Card>
            </Col>
            <Col xs={12} md={4}>
              <Card className="inspector-seed-stat">
                <Card.Body>
                  <span className="inspector-seed-stat-icon period"><FaRedoAlt /></span>
                  <div><small>Current financial year</small><strong>{getCurrentFinancialYear()}</strong></div>
                </Card.Body>
              </Card>
            </Col>
          </Row>

          <Card className="inspector-seed-form-card">
            <Card.Header className="inspector-seed-card-heading">
              <div>
                <span className="inspector-seed-eyebrow">{editingId === null ? "NEW ENTRY" : "UPDATE ENTRY"}</span>
                <h2>{editingId === null ? `Add ${config.title} record` : `Edit record #${editingId}`}</h2>
              </div>
              {editingId !== null && (
                <Button variant="outline-secondary" size="sm" onClick={resetForm}>
                  <FaTimes /> Cancel edit
                </Button>
              )}
            </Card.Header>
            <Card.Body>
              <Form onSubmit={saveEntry}>
                <div className="inspector-seed-entry-table-wrap">
                  <Table className="inspector-seed-entry-table mb-0">
                    <thead>
                      <tr>
                        <th scope="col">Hatchery <span>*</span></th>
                        <th scope="col">Financial year <span>*</span></th>
                        <th scope="col">Month <span>*</span></th>
                        <th scope="col">Species <span>*</span></th>
                        {config.fields.map((field) => (
                          <th scope="col" key={field.key}>{field.label} <span>*</span></th>
                        ))}
                        <th scope="col" className="inspector-seed-entry-action">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="inspector-seed-entry-hatchery">
                          {hatcheryOptions.length ? (
                            <Form.Select
                              required
                              aria-label="Hatchery"
                              value={entry.hatchery}
                              onChange={(event) => updateEntry("hatchery", event.target.value)}
                            >
                              <option value="">Select hatchery</option>
                              {hatcheryOptions.map((hatchery) => (
                                <option key={hatchery.id} value={hatchery.id}>{hatchery.name}</option>
                              ))}
                            </Form.Select>
                          ) : (
                            <Form.Control
                              type="number"
                              min="1"
                              step="1"
                              required
                              aria-label="Hatchery ID"
                              value={entry.hatchery}
                              onChange={(event) => updateEntry("hatchery", event.target.value)}
                              placeholder="Hatchery ID"
                            />
                          )}
                        </td>
                        <td className="inspector-seed-entry-year">
                          <Form.Control
                            required
                            aria-label="Financial year"
                            value={entry.financial_year}
                            onChange={(event) => updateEntry("financial_year", event.target.value)}
                            placeholder="2026-27"
                            pattern="[0-9]{4}-[0-9]{2}"
                            title="Use the format YYYY-YY, for example 2026-27."
                          />
                        </td>
                        <td className="inspector-seed-entry-month">
                          <Form.Select
                            required
                            aria-label="Month"
                            value={entry.month}
                            onChange={(event) => updateEntry("month", event.target.value)}
                          >
                            <option value="">Select month</option>
                            {MONTHS.map((month, index) => (
                              <option key={month} value={index + 1}>{month}</option>
                            ))}
                          </Form.Select>
                        </td>
                        <td className="inspector-seed-entry-species">
                          <Form.Control
                            required
                            aria-label="Species"
                            value={entry.species}
                            onChange={(event) => updateEntry("species", event.target.value)}
                            placeholder="e.g. Rainbow Trout"
                            maxLength={100}
                          />
                        </td>
                        {config.fields.map((field) => (
                          <td className="inspector-seed-entry-number" key={field.key}>
                            <Form.Control
                              type="number"
                              min="0"
                              step={field.integer ? "1" : "0.01"}
                              required
                              aria-label={field.label}
                              value={entry[field.key]}
                              onChange={(event) => updateEntry(field.key, event.target.value)}
                              placeholder={field.integer ? "0" : "0.00"}
                            />
                          </td>
                        ))}
                        <td className="inspector-seed-entry-action">
                          <Button type="submit" disabled={saving || authLoading}>
                            {saving ? (
                              <Spinner size="sm" animation="border" />
                            ) : editingId === null ? (
                              <FaPlus />
                            ) : (
                              <FaSave />
                            )}
                            {saving ? "Saving..." : editingId === null ? "Add" : "Save"}
                          </Button>
                        </td>
                      </tr>
                    </tbody>
                  </Table>
                </div>
                {!hatcheryOptions.length && (
                  <Form.Text className="inspector-seed-entry-hint">
                    Hatchery list unavailable. Enter the hatchery ID in the first column.
                  </Form.Text>
                )}
              </Form>
            </Card.Body>
          </Card>

          <Card className="inspector-seed-register">
            <Card.Header className="inspector-seed-card-heading inspector-seed-register-heading">
              <div>
                <span className="inspector-seed-eyebrow">RECORD REGISTER</span>
                <h2>{config.title} records <Badge bg="light" text="dark">{records.length}</Badge></h2>
              </div>
              <Button
                variant="outline-danger"
                size="sm"
                onClick={deleteSelected}
                disabled={!selectedIds.length || deleting}
              >
                {deleting ? <Spinner size="sm" animation="border" /> : <FaTrashAlt />}
                Delete selected{selectedIds.length ? ` (${selectedIds.length})` : ""}
              </Button>
            </Card.Header>
            <div className="inspector-seed-table-wrap">
              <Table responsive className="inspector-seed-table mb-0">
                <thead>
                  <tr>
                    <th className="inspector-seed-checkbox">
                      <Form.Check
                        type="checkbox"
                        aria-label="Select all records"
                        checked={allSelected}
                        onChange={(event) => toggleAll(event.target.checked)}
                      />
                    </th>
                    <th>Hatchery</th>
                    <th>Financial year</th>
                    <th>Month</th>
                    <th>Species</th>
                    {config.fields.map((field) => <th key={field.key}>{field.label}</th>)}
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading || authLoading ? (
                    <tr><td colSpan={config.fields.length + 6} className="inspector-seed-state">
                      <Spinner size="sm" animation="border" /> Loading {config.title.toLowerCase()} records...
                    </td></tr>
                  ) : records.length === 0 ? (
                    <tr><td colSpan={config.fields.length + 6} className="inspector-seed-state">
                      No records yet. Use the entry form above to add the first record.
                    </td></tr>
                  ) : records.map((record) => (
                    <tr key={record.id}>
                      <td className="inspector-seed-checkbox">
                        <Form.Check
                          type="checkbox"
                          aria-label={`Select record ${record.id}`}
                          checked={selectedIds.some((id) => String(id) === String(record.id))}
                          onChange={() => toggleSelected(record.id)}
                        />
                      </td>
                      <td><strong>{record.hatchery_name || hatcheryOptions.find((item) => item.id === String(record.hatchery))?.name || `Hatchery ${record.hatchery ?? "—"}`}</strong></td>
                      <td>{record.financial_year || "—"}</td>
                      <td>{MONTHS[Number(record.month) - 1] || record.month || "—"}</td>
                      <td><span className="inspector-seed-species">{record.species || "—"}</span></td>
                      {config.fields.map((field) => (
                        <td key={field.key}>{record[field.key] ?? "—"}</td>
                      ))}
                      <td>
                        <Button
                          variant="outline-primary"
                          size="sm"
                          className="inspector-seed-edit"
                          onClick={() => editRecord(record)}
                          aria-label={`Edit record ${record.id}`}
                        >
                          <FaEdit /> Edit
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
    </div>
  );
};

export default InspectorHatcherySeedPage;
