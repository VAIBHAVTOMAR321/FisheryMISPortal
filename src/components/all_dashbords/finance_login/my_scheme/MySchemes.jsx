
import React, { useState, useEffect, useCallback } from "react";
import { Container, Spinner, Alert } from "react-bootstrap";
import {
  FaPlus,
  FaEdit,
  FaTrash,
  FaEye,
  FaLayerGroup,
  FaToggleOn,
  FaToggleOff,
  FaTimes,
  FaSave,
  FaPlusCircle,
  FaBoxes,
  FaSyncAlt,
  FaExclamationTriangle,
  FaCheckCircle,
  FaSearch,
  FaListAlt,
  FaCube,
  FaCalendarAlt,
  FaBuilding
} from "react-icons/fa";

import FinanceLeftNav from "../FinanceLeftNav";
import FinanceHeader from "../FinanceHeader";
import { useAuth } from "../../../../context/AuthContext";
import { apiUrl } from "../../../../api";
import "./MySchemes.css";

const API_URL = apiUrl("schemes/");

const UNIT_OPTIONS = [
  "Quintal",
  "Quantity",
  "Nos.",
  "Hectare",
  "Unit",
  "Lakh",
  "Cubic Meter"
];

const SCHEME_TYPES = [
  "District Sector",
  "Center Sector",
  "State Sector"
];

const MySchemes = () => {
  const { authenticatedFetch } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);

  const [schemes, setSchemes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [notification, setNotification] = useState({
    type: "",
    message: ""
  });

  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("All");
  const [filterStatus, setFilterStatus] = useState("All");

  // Scheme modal
  const [showSchemeModal, setShowSchemeModal] = useState(false);
  const [editingScheme, setEditingScheme] = useState(null);

  const [schemeForm, setSchemeForm] = useState({
    scheme_name: "",
    scheme_type: ""
  });

  // Component modal
  const [showComponentModal, setShowComponentModal] = useState(false);
  const [selectedScheme, setSelectedScheme] = useState(null);

  const [componentForms, setComponentForms] = useState([
    { component_name: "", unit: "" }
  ]);

  // View components
  const [showViewModal, setShowViewModal] = useState(false);
  const [viewScheme, setViewScheme] = useState(null);

  // Component editing
  const [editingComponent, setEditingComponent] = useState(null);

  // Components are maintained independently for each scheme.
  // This is mock/local state until component APIs are available.
  const [componentsByScheme, setComponentsByScheme] = useState({});

  // Responsive layout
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

  // Notification
  const notify = (type, message) => {
    setNotification({ type, message });

    window.setTimeout(() => {
      setNotification({ type: "", message: "" });
    }, 4000);
  };

  // API response handler
  const handleResponse = async (response) => {
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      let message =
        data?.message ||
        data?.detail ||
        data?.error ||
        "Something went wrong. Please try again.";

      if (typeof message === "object") {
        message = JSON.stringify(message);
      }

      throw new Error(message);
    }

    return data;
  };

  // GET Schemes
  const fetchSchemes = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await authenticatedFetch(API_URL, {
        method: "GET",
        credentials: "include",
        headers: {
          Accept: "application/json"
        }
      });

      const data = await handleResponse(response);

      const records = Array.isArray(data)
        ? data
        : Array.isArray(data?.results)
        ? data.results
        : Array.isArray(data?.data)
        ? data.data
        : Array.isArray(data?.schemes)
        ? data.schemes
        : [];

      setSchemes(records);
    } catch (err) {
      setError(err.message || "Unable to fetch schemes.");
    } finally {
      setLoading(false);
    }
  }, [authenticatedFetch]);

  useEffect(() => {
    fetchSchemes();
  }, [fetchSchemes]);

  // Modal helpers
  const openAddScheme = () => {
    setEditingScheme(null);
    setSchemeForm({
      scheme_name: "",
      scheme_type: ""
    });
    setShowSchemeModal(true);
  };

  const openEditScheme = (scheme) => {
    setEditingScheme(scheme);

    setSchemeForm({
      scheme_name: scheme.scheme_name || "",
      scheme_type: scheme.scheme_type || ""
    });

    setShowSchemeModal(true);
  };

  const closeSchemeModal = () => {
    if (saving) return;
    setShowSchemeModal(false);
    setEditingScheme(null);
  };

  // POST / PUT Scheme
  const handleSchemeSubmit = async (e) => {
    e.preventDefault();

    const name = schemeForm.scheme_name.trim();

    if (!name || !schemeForm.scheme_type) {
      notify("danger", "Please enter Scheme Name and Scheme Type.");
      return;
    }

    if (!SCHEME_TYPES.includes(schemeForm.scheme_type)) {
      notify("danger", "Please select a valid Scheme Type.");
      return;
    }

    setSaving(true);

    try {
      let response;

      if (editingScheme) {
        const payload = {
          scheme_id: editingScheme.scheme_id,
          scheme_name: name,
          scheme_type: schemeForm.scheme_type,
          scheme_is_active: editingScheme.scheme_is_active
        };

        response = await authenticatedFetch(API_URL, {
          method: "PUT",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json"
          },
          body: JSON.stringify(payload)
        });
      } else {
        const payload = {
          scheme_name: name,
          scheme_type: schemeForm.scheme_type
        };

        response = await authenticatedFetch(API_URL, {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json"
          },
          body: JSON.stringify(payload)
        });
      }

      await handleResponse(response);

      notify(
        "success",
        editingScheme
          ? "Scheme updated successfully."
          : "Scheme created successfully."
      );

      setShowSchemeModal(false);
      setEditingScheme(null);

      await fetchSchemes();
    } catch (err) {
      notify("danger", err.message);
    } finally {
      setSaving(false);
    }
  };

  // DELETE Scheme
  const handleDeleteScheme = async (scheme) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${scheme.scheme_name}"?\n\nThis action cannot be undone.`
    );

    if (!confirmed) return;

    setSaving(true);

    try {
      const response = await authenticatedFetch(API_URL, {
        method: "DELETE",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json"
        },
        body: JSON.stringify({
          scheme_ids: [scheme.scheme_id]
        })
      });

      await handleResponse(response);

      setComponentsByScheme((prev) => {
        const updated = { ...prev };
        delete updated[scheme.scheme_id];
        return updated;
      });

      notify("success", "Scheme deleted successfully.");
      await fetchSchemes();
    } catch (err) {
      notify("danger", err.message);
    } finally {
      setSaving(false);
    }
  };

  // Active / Inactive toggle
  const handleStatusToggle = async (scheme) => {
    const currentStatus = scheme.scheme_is_active;
    const newStatus =
      currentStatus === true || currentStatus === 1
        ? false
        : true;

    setSaving(true);

    try {
      const response = await authenticatedFetch(API_URL, {
        method: "PUT",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json"
        },
        body: JSON.stringify({
          scheme_id: scheme.scheme_id,
          scheme_name: scheme.scheme_name,
          scheme_type: scheme.scheme_type,
          scheme_is_active: newStatus
        })
      });

      await handleResponse(response);

      notify(
        "success",
        `Scheme ${newStatus ? "activated" : "deactivated"} successfully.`
      );

      await fetchSchemes();
    } catch (err) {
      notify("danger", err.message);
    } finally {
      setSaving(false);
    }
  };

  // Open Add Components
  const openAddComponents = (scheme) => {
    setSelectedScheme(scheme);
    setComponentForms([
      { component_name: "", unit: "" }
    ]);
    setShowComponentModal(true);
  };

  // Add More component fields
  const addMoreComponent = () => {
    setComponentForms((prev) => [
      ...prev,
      { component_name: "", unit: "" }
    ]);
  };

  // Remove component field
  const removeComponentField = (index) => {
    setComponentForms((prev) =>
      prev.filter((_, i) => i !== index)
    );
  };

  // Update component form
  const updateComponentField = (index, field, value) => {
    setComponentForms((prev) =>
      prev.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      )
    );
  };

  // Save multiple components locally
  const handleSaveComponents = (e) => {
    e.preventDefault();

    const validComponents = componentForms.map((item) => ({
      component_name: item.component_name.trim(),
      unit: item.unit
    }));

    if (
      validComponents.some(
        (item) => !item.component_name || !item.unit
      )
    ) {
      notify("danger", "Please complete all component fields.");
      return;
    }

    const existing = componentsByScheme[selectedScheme.scheme_id] || [];

    const duplicate = validComponents.some((item) =>
      existing.some(
        (old) =>
          old.component_name.toLowerCase() ===
          item.component_name.toLowerCase()
      )
    );

    if (duplicate) {
      notify(
        "danger",
        "A component with the same name already exists in this scheme."
      );
      return;
    }

    const newComponents = validComponents.map((item) => ({
      ...item,
      component_id: `CMP-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 7)}`,
      scheme_id: selectedScheme.scheme_id
    }));

    setComponentsByScheme((prev) => ({
      ...prev,
      [selectedScheme.scheme_id]: [
        ...(prev[selectedScheme.scheme_id] || []),
        ...newComponents
      ]
    }));

    notify("success", `${newComponents.length} component(s) added successfully.`);

    setShowComponentModal(false);
    setComponentForms([{ component_name: "", unit: "" }]);
  };

  // Open View Components
  const openViewComponents = (scheme) => {
    setViewScheme(scheme);
    setEditingComponent(null);
    setShowViewModal(true);
  };

  // Edit Component locally
  const handleEditComponent = (component) => {
    setEditingComponent({
      ...component
    });
  };

  const saveEditedComponent = () => {
    if (
      !editingComponent?.component_name?.trim() ||
      !editingComponent?.unit
    ) {
      notify("danger", "Component Name and Unit are required.");
      return;
    }

    const list =
      componentsByScheme[editingComponent.scheme_id] || [];

    const duplicate = list.some(
      (item) =>
        item.component_id !== editingComponent.component_id &&
        item.component_name.trim().toLowerCase() ===
          editingComponent.component_name.trim().toLowerCase()
    );

    if (duplicate) {
      notify("danger", "This component name already exists.");
      return;
    }

    setComponentsByScheme((prev) => ({
      ...prev,
      [editingComponent.scheme_id]: prev[
        editingComponent.scheme_id
      ].map((item) =>
        item.component_id === editingComponent.component_id
          ? {
              ...editingComponent,
              component_name: editingComponent.component_name.trim()
            }
          : item
      )
    }));

    setEditingComponent(null);
    notify("success", "Component updated successfully.");
  };

  // Delete component locally
  const handleDeleteComponent = (component) => {
    if (
      !window.confirm(
        `Delete component "${component.component_name}"?`
      )
    ) {
      return;
    }

    setComponentsByScheme((prev) => ({
      ...prev,
      [component.scheme_id]: (
        prev[component.scheme_id] || []
      ).filter(
        (item) => item.component_id !== component.component_id
      )
    }));

    if (editingComponent?.component_id === component.component_id) {
      setEditingComponent(null);
    }

    notify("success", "Component deleted successfully.");
  };

  const isActive = (scheme) =>
    scheme.scheme_is_active === true ||
    scheme.scheme_is_active === 1 ||
    scheme.scheme_is_active === "true";

  const formatDate = (date) => {
    if (!date) return "-";

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) return date;

    return parsed.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  };

  // Search and filters
  const filteredSchemes = schemes.filter((scheme) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      (scheme.scheme_name || "").toLowerCase().includes(searchText) ||
      (scheme.scheme_id || "").toLowerCase().includes(searchText);

    const matchesType =
      filterType === "All" || scheme.scheme_type === filterType;

    const matchesStatus =
      filterStatus === "All" ||
      (filterStatus === "Active" && isActive(scheme)) ||
      (filterStatus === "Inactive" && !isActive(scheme));

    return matchesSearch && matchesType && matchesStatus;
  });

  const activeCount = schemes.filter(isActive).length;
  const inactiveCount = schemes.length - activeCount;

  const toggleSidebar = () => {
    setSidebarOpen((prev) => !prev);
  };

  return (
    <div className="dashboard-container">
      <FinanceLeftNav
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        isMobile={isMobile}
        isTablet={isTablet}
      />

      <div className="main-content-dash">
        <FinanceHeader toggleSidebar={toggleSidebar} />

        <Container fluid className="dashboard-box mt-3 my-schemes-page">

          {/* Notification */}
          {notification.message && (
            <Alert
              variant={notification.type}
              className="scheme-notification"
              dismissible
              onClose={() =>
                setNotification({ type: "", message: "" })
              }
            >
              {notification.type === "success" ? (
                <FaCheckCircle />
              ) : (
                <FaExclamationTriangle />
              )}
              {" "}{notification.message}
            </Alert>
          )}

          {/* Page Heading */}
          <div className="scheme-page-header">
            <div className="scheme-heading-info">
              <div className="scheme-heading-icon">
                <FaLayerGroup />
              </div>

              <div>
                <h5>Scheme Management</h5>
                <p>
                  Manage government schemes and their components
                </p>
              </div>
            </div>

            <div className="scheme-header-actions">
              <button
                className="scheme-btn scheme-btn-light"
                onClick={fetchSchemes}
                disabled={loading}
              >
                <FaSyncAlt /> Refresh
              </button>

              <button
                className="scheme-btn scheme-btn-primary"
                onClick={openAddScheme}
              >
                <FaPlus /> Add Scheme
              </button>
            </div>
          </div>

          {/* Statistics */}
          <div className="scheme-stats-grid">
            <div className="scheme-stat-card">
              <div className="scheme-stat-icon total">
                <FaLayerGroup />
              </div>
              <div>
                <span>Total Schemes</span>
                <h4>{schemes.length}</h4>
              </div>
            </div>

            <div className="scheme-stat-card">
              <div className="scheme-stat-icon active">
                <FaToggleOn />
              </div>
              <div>
                <span>Active Schemes</span>
                <h4>{activeCount}</h4>
              </div>
            </div>

            <div className="scheme-stat-card">
              <div className="scheme-stat-icon inactive">
                <FaToggleOff />
              </div>
              <div>
                <span>Inactive Schemes</span>
                <h4>{inactiveCount}</h4>
              </div>
            </div>

            <div className="scheme-stat-card">
              <div className="scheme-stat-icon components">
                <FaBoxes />
              </div>
              <div>
                <span>Total Components</span>
                <h4>
                  {Object.values(componentsByScheme).reduce(
                    (sum, list) => sum + list.length,
                    0
                  )}
                </h4>
              </div>
            </div>
          </div>

          {/* Main Table Card */}
          <div className="scheme-table-card">

            <div className="scheme-table-header">
              <div>
                <h6><FaListAlt /> Scheme Directory</h6>
                <span>
                  Showing {filteredSchemes.length} of {schemes.length} schemes
                </span>
              </div>
            </div>

            {/* Filters */}
            <div className="scheme-filter-row">

              <div className="scheme-search-box">
                <FaSearch />
                <input
                  type="text"
                  placeholder="Search scheme name or ID..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
              >
                <option value="All">All Scheme Types</option>
                {SCHEME_TYPES.map((type) => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>

              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
              >
                <option value="All">All Status</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>

            {/* Table */}
            <div className="scheme-table-wrapper">

              {loading ? (
                <div className="scheme-loading">
                  <Spinner animation="border" variant="primary" />
                  <span>Loading schemes...</span>
                </div>
              ) : error ? (
                <div className="scheme-empty">
                  <FaExclamationTriangle />
                  <h6>Unable to load schemes</h6>
                  <p>{error}</p>
                  <button
                    className="scheme-btn scheme-btn-primary"
                    onClick={fetchSchemes}
                  >
                    Retry
                  </button>
                </div>
              ) : filteredSchemes.length === 0 ? (
                <div className="scheme-empty">
                  <FaLayerGroup />
                  <h6>No schemes found</h6>
                  <p>
                    {schemes.length === 0
                      ? "Start by creating your first scheme."
                      : "Try changing your search or filters."}
                  </p>

                  {schemes.length === 0 && (
                    <button
                      className="scheme-btn scheme-btn-primary"
                      onClick={openAddScheme}
                    >
                      <FaPlus /> Add Scheme
                    </button>
                  )}
                </div>
              ) : (
                <table className="scheme-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Scheme ID</th>
                      <th>Scheme Name</th>
                      <th>Scheme Type</th>
                      <th>Status</th>
                      <th>Created Date</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredSchemes.map((scheme, index) => {
                      const active = isActive(scheme);
                      const componentCount =
                        (componentsByScheme[scheme.scheme_id] || []).length;

                      return (
                        <tr
                          key={scheme.scheme_id}
                          className={!active ? "scheme-inactive-row" : ""}
                        >
                          <td>{index + 1}</td>

                          <td>
                            <span className="scheme-id">
                              {scheme.scheme_id}
                            </span>
                          </td>

                          <td>
                            <div className="scheme-name-cell">
                              <strong>{scheme.scheme_name}</strong>
                              {!active && (
                                <small>Currently inactive</small>
                              )}
                            </div>
                          </td>

                          <td>
                            <span className="scheme-type-badge">
                              {scheme.scheme_type}
                            </span>
                          </td>

                          <td>
                            <span
                              className={`scheme-status ${
                                active ? "status-active" : "status-inactive"
                              }`}
                            >
                              <span className="status-dot"></span>
                              {active ? "Active" : "Inactive"}
                            </span>
                          </td>

                          <td>
                            <span className="scheme-date">
                              <FaCalendarAlt />
                              {formatDate(
                                scheme.created_at || scheme.created_date
                              )}
                            </span>
                          </td>

                          <td>
                            <div className="scheme-actions">

                              <button
                                className="action-btn action-component"
                                title="Add Components"
                                onClick={() => openAddComponents(scheme)}
                              >
                                <FaPlusCircle />
                                <span>Add Components</span>
                              </button>

                              <button
                                className="action-btn action-view"
                                title="View Components"
                                onClick={() => openViewComponents(scheme)}
                              >
                                <FaEye />
                                <span>View ({componentCount})</span>
                              </button>

                              <button
                                className="action-btn action-edit"
                                title="Edit Scheme"
                                onClick={() => openEditScheme(scheme)}
                              >
                                <FaEdit />
                              </button>

                              <button
                                className={`action-btn ${
                                  active ? "action-deactivate" : "action-activate"
                                }`}
                                title={active ? "Deactivate" : "Activate"}
                                onClick={() => handleStatusToggle(scheme)}
                                disabled={saving}
                              >
                                {active ? <FaToggleOn /> : <FaToggleOff />}
                              </button>

                              <button
                                className="action-btn action-delete"
                                title="Delete Scheme"
                                onClick={() => handleDeleteScheme(scheme)}
                                disabled={saving}
                              >
                                <FaTrash />
                              </button>

                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </Container>
      </div>

      {/* =====================================================
          ADD / EDIT SCHEME MODAL
      ===================================================== */}
      {showSchemeModal && (
        <div className="scheme-modal-overlay">
          <div className="scheme-modal scheme-small-modal">

            <div className="scheme-modal-header">
              <div>
                <h5>
                  {editingScheme ? "Edit Scheme" : "Add New Scheme"}
                </h5>
                <p>Enter scheme information below</p>
              </div>

              <button
                className="modal-close-btn"
                onClick={closeSchemeModal}
                disabled={saving}
              >
                <FaTimes />
              </button>
            </div>

            <form onSubmit={handleSchemeSubmit}>
              <div className="scheme-modal-body">

                <div className="scheme-form-group">
                  <label>Scheme Name <span>*</span></label>
                  <input
                    type="text"
                    placeholder="Enter scheme name"
                    value={schemeForm.scheme_name}
                    onChange={(e) =>
                      setSchemeForm({
                        ...schemeForm,
                        scheme_name: e.target.value
                      })
                    }
                    required
                    maxLength={255}
                  />
                </div>

                <div className="scheme-form-group">
                  <label>Scheme Type <span>*</span></label>
                  <select
                    value={schemeForm.scheme_type}
                    onChange={(e) =>
                      setSchemeForm({
                        ...schemeForm,
                        scheme_type: e.target.value
                      })
                    }
                    required
                  >
                    <option value="">Select Scheme Type</option>
                    {SCHEME_TYPES.map((type) => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>

              </div>

              <div className="scheme-modal-footer">
                <button
                  type="button"
                  className="scheme-btn scheme-btn-light"
                  onClick={closeSchemeModal}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="scheme-btn scheme-btn-primary"
                  disabled={saving}
                >
                  {saving ? (
                    <><Spinner size="sm" /> Saving...</>
                  ) : (
                    <><FaSave /> {editingScheme ? "Update Scheme" : "Save Scheme"}</>
                  )}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

      {/* =====================================================
          ADD COMPONENTS MODAL
      ===================================================== */}
      {showComponentModal && selectedScheme && (
        <div className="scheme-modal-overlay">
          <div className="scheme-modal scheme-component-modal">

            <div className="scheme-modal-header">
              <div>
                <h5><FaBoxes /> Add Scheme Components</h5>
                <p>Add one or more components to this scheme</p>
              </div>

              <button
                className="modal-close-btn"
                onClick={() => setShowComponentModal(false)}
              >
                <FaTimes />
              </button>
            </div>

            <form onSubmit={handleSaveComponents}>
              <div className="scheme-modal-body">

                <div className="scheme-form-group">
                  <label>Scheme Name</label>
                  <input
                    type="text"
                    value={selectedScheme.scheme_name}
                    disabled
                  />
                  <small>
                    Scheme ID: {selectedScheme.scheme_id}
                  </small>
                </div>

                <div className="component-section-heading">
                  <div>
                    <h6>Component Details</h6>
                    <p>Enter the component name and measurement unit.</p>
                  </div>

                  <span>{componentForms.length} Item(s)</span>
                </div>

                {componentForms.map((component, index) => (
                  <div className="component-entry-card" key={index}>

                    <div className="component-entry-header">
                      <span>Component {index + 1}</span>

                      {componentForms.length > 1 && (
                        <button
                          type="button"
                          className="component-remove-btn"
                          onClick={() => removeComponentField(index)}
                        >
                          <FaTimes /> Remove
                        </button>
                      )}
                    </div>

                    <div className="component-fields-grid">

                      <div className="scheme-form-group">
                        <label>Component Name <span>*</span></label>
                        <input
                          type="text"
                          placeholder="Enter component name"
                          value={component.component_name}
                          onChange={(e) =>
                            updateComponentField(
                              index,
                              "component_name",
                              e.target.value
                            )
                          }
                          required
                        />
                      </div>

                      <div className="scheme-form-group">
                        <label>Unit <span>*</span></label>
                        <select
                          value={component.unit}
                          onChange={(e) =>
                            updateComponentField(
                              index,
                              "unit",
                              e.target.value
                            )
                          }
                          required
                        >
                          <option value="">Select Unit</option>
                          {UNIT_OPTIONS.map((unit) => (
                            <option key={unit} value={unit}>
                              {unit}
                            </option>
                          ))}
                        </select>
                      </div>

                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  className="add-more-component-btn"
                  onClick={addMoreComponent}
                >
                  <FaPlusCircle /> Add More Components
                </button>

              </div>

              <div className="scheme-modal-footer">
                <button
                  type="button"
                  className="scheme-btn scheme-btn-light"
                  onClick={() => setShowComponentModal(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="scheme-btn scheme-btn-primary"
                >
                  <FaSave /> Save Components
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================
          VIEW COMPONENTS MODAL
      ===================================================== */}
      {showViewModal && viewScheme && (
        <div className="scheme-modal-overlay">
          <div className="scheme-modal scheme-view-modal">

            <div className="scheme-modal-header">
              <div>
                <h5><FaCube /> Scheme Components</h5>
                <p>
                  Components associated with{" "}
                  <strong>{viewScheme.scheme_name}</strong>
                </p>
              </div>

              <button
                className="modal-close-btn"
                onClick={() => {
                  setShowViewModal(false);
                  setEditingComponent(null);
                }}
              >
                <FaTimes />
              </button>
            </div>

            <div className="scheme-modal-body">

              <div className="view-scheme-summary">
                <div>
                  <span>Scheme Name</span>
                  <strong>{viewScheme.scheme_name}</strong>
                </div>

                <div>
                  <span>Scheme ID</span>
                  <strong>{viewScheme.scheme_id}</strong>
                </div>

                <div>
                  <span>Scheme Type</span>
                  <strong>{viewScheme.scheme_type}</strong>
                </div>

                <div>
                  <span>Total Components</span>
                  <strong>
                    {(componentsByScheme[viewScheme.scheme_id] || []).length}
                  </strong>
                </div>
              </div>

              {/* Component Edit Form */}
              {editingComponent && (
                <div className="component-edit-panel">
                  <h6>Edit Component</h6>

                  <div className="component-fields-grid">

                    <div className="scheme-form-group">
                      <label>Component Name</label>
                      <input
                        value={editingComponent.component_name}
                        onChange={(e) =>
                          setEditingComponent({
                            ...editingComponent,
                            component_name: e.target.value
                          })
                        }
                      />
                    </div>

                    <div className="scheme-form-group">
                      <label>Unit</label>
                      <select
                        value={editingComponent.unit}
                        onChange={(e) =>
                          setEditingComponent({
                            ...editingComponent,
                            unit: e.target.value
                          })
                        }
                      >
                        {UNIT_OPTIONS.map((unit) => (
                          <option key={unit} value={unit}>
                            {unit}
                          </option>
                        ))}
                      </select>
                    </div>

                  </div>

                  <div className="component-edit-actions">
                    <button
                      className="scheme-btn scheme-btn-light"
                      onClick={() => setEditingComponent(null)}
                    >
                      Cancel
                    </button>

                    <button
                      className="scheme-btn scheme-btn-primary"
                      onClick={saveEditedComponent}
                    >
                      <FaSave /> Save Changes
                    </button>
                  </div>
                </div>
              )}

              {/* Component Table */}
              <div className="component-view-table-wrapper">
                <table className="scheme-table component-view-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Component Name</th>
                      <th>Unit</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {(componentsByScheme[viewScheme.scheme_id] || [])
                      .length === 0 ? (
                      <tr>
                        <td colSpan="4">
                          <div className="component-empty">
                            <FaBoxes />
                            <strong>No components added yet</strong>
                            <span>
                              Use Add Components to add components to this scheme.
                            </span>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      componentsByScheme[viewScheme.scheme_id].map(
                        (component, index) => (
                          <tr key={component.component_id}>
                            <td>{index + 1}</td>

                            <td>
                              <strong>{component.component_name}</strong>
                            </td>

                            <td>
                              <span className="scheme-type-badge">
                                {component.unit}
                              </span>
                            </td>

                            <td>
                              <div className="scheme-actions">
                                <button
                                  className="action-btn action-edit"
                                  title="Edit Component"
                                  onClick={() =>
                                    handleEditComponent(component)
                                  }
                                >
                                  <FaEdit />
                                </button>

                                <button
                                  className="action-btn action-delete"
                                  title="Delete Component"
                                  onClick={() =>
                                    handleDeleteComponent(component)
                                  }
                                >
                                  <FaTrash />
                                </button>
                              </div>
                            </td>
                          </tr>
                        )
                      )
                    )}
                  </tbody>
                </table>
              </div>

            </div>

            <div className="scheme-modal-footer">
              <button
                className="scheme-btn scheme-btn-light"
                onClick={() => {
                  setShowViewModal(false);
                  setEditingComponent(null);
                }}
              >
                Close
              </button>

              <button
                className="scheme-btn scheme-btn-primary"
                onClick={() => {
                  setShowViewModal(false);
                  openAddComponents(viewScheme);
                }}
              >
                <FaPlus /> Add Components
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};

export default MySchemes;
