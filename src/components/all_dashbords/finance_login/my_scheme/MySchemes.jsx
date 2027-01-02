
import React, { useState, useEffect, useCallback, useRef } from "react";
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
import { apiUrl, getCurrentFinancialYear } from "../../../../api";
import "./MySchemes.css";

const API_URL = apiUrl("schemes/");
const COMPONENT_API_URL = apiUrl("components/");
const currentFinancialYear = getCurrentFinancialYear();

const getFinancialYearValue = (value) => {
  const financialYear = String(value ?? "").trim();
  return financialYear || "Unassigned";
};

const UNIT_OPTIONS = [
  "Amount",
  "Quintal",
  "Quantity",
  "Nos.",
  "Hectare",
  "Unit",
  "Rupees",
  "Lakh",
  "Cubic Meter",
  "Other"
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
  const [componentLoading, setComponentLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [componentError, setComponentError] = useState("");
  const hiddenComponentsRef = useRef({});

  const [notification, setNotification] = useState({
    type: "",
    message: ""
  });

  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("All");
  const [filterStatus, setFilterStatus] = useState("All");
  const [filterFinancialYear, setFilterFinancialYear] = useState(
    currentFinancialYear
  );

  // Scheme modal
  const [showSchemeModal, setShowSchemeModal] = useState(false);
  const [editingScheme, setEditingScheme] = useState(null);

  const [schemeForm, setSchemeForm] = useState({
    scheme_name: "",
    scheme_type: "",
    financial_year: currentFinancialYear
  });

  // Component modal
  const [showComponentModal, setShowComponentModal] = useState(false);
  const [selectedScheme, setSelectedScheme] = useState(null);

  const [componentForms, setComponentForms] = useState([
    { component_name: "", unit: "", unit_other: "" }
  ]);

  // View components
  const [showViewModal, setShowViewModal] = useState(false);
  const [viewScheme, setViewScheme] = useState(null);

  // Component editing
  const [editingComponent, setEditingComponent] = useState(null);

  const [componentsByScheme, setComponentsByScheme] = useState({});

  const rememberHiddenComponent = (component) => {
    const schemeId = component.scheme_id;
    const componentId = component.component_id;
    if (!schemeId || !componentId) return;

    if (component.comp_is_active) {
      const hiddenForScheme = hiddenComponentsRef.current[schemeId];
      if (hiddenForScheme) {
        delete hiddenForScheme[componentId];
        if (Object.keys(hiddenForScheme).length === 0) {
          delete hiddenComponentsRef.current[schemeId];
        }
      }
      return;
    }

    if (!hiddenComponentsRef.current[schemeId]) {
      hiddenComponentsRef.current[schemeId] = {};
    }
    hiddenComponentsRef.current[schemeId][componentId] = component;
  };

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

  const fetchComponents = useCallback(async () => {
    setComponentLoading(true);
    setComponentError("");

    try {
      const response = await authenticatedFetch(COMPONENT_API_URL, {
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
        : Array.isArray(data?.components)
        ? data.components
        : [];
      const groupedComponents = {};

      records.forEach((record) => {
        const schemeValue = record.scheme_id;
        const schemeId =
          schemeValue && typeof schemeValue === "object"
            ? schemeValue.scheme_id
            : schemeValue;

        if (!schemeId) {
          throw new Error("A component response is missing its scheme ID.");
        }

        const statusValue = record.comp_is_active;
        const componentIsActive = statusValue == null
          ? true
          : statusValue === true ||
            statusValue === 1 ||
            statusValue === "1" ||
            (typeof statusValue === "string" &&
              statusValue.toLowerCase() === "true");
        const normalizedComponent = {
          ...record,
          component_id: record.component_id || record.id,
          scheme_id: schemeId,
          unit: record.component_unit || record.unit || "",
          comp_is_active: componentIsActive
        };

        if (!groupedComponents[schemeId]) {
          groupedComponents[schemeId] = [];
        }
        groupedComponents[schemeId].push(normalizedComponent);
      });

      Object.entries(hiddenComponentsRef.current).forEach(
        ([schemeId, hiddenComponents]) => {
          const fetchedIds = new Set(
            (groupedComponents[schemeId] || []).map(
              (component) => component.component_id
            )
          );
          Object.values(hiddenComponents).forEach((component) => {
            if (!fetchedIds.has(component.component_id)) {
              if (!groupedComponents[schemeId]) {
                groupedComponents[schemeId] = [];
              }
              groupedComponents[schemeId].push(component);
            }
          });
        }
      );

      setComponentsByScheme(groupedComponents);
    } catch (err) {
      setComponentError(err.message || "Unable to fetch components.");
      throw err;
    } finally {
      setComponentLoading(false);
    }
  }, [authenticatedFetch]);

  useEffect(() => {
    fetchSchemes();
    fetchComponents().catch((componentFetchError) => {
      setComponentError(
        componentFetchError.message || "Unable to fetch components."
      );
    });
  }, [fetchComponents, fetchSchemes]);

  // Modal helpers
  const openAddScheme = () => {
    setEditingScheme(null);
    setSchemeForm({
      scheme_name: "",
      scheme_type: "",
      financial_year: currentFinancialYear
    });
    setShowSchemeModal(true);
  };

  const openEditScheme = (scheme) => {
    setEditingScheme(scheme);

    setSchemeForm({
      scheme_name: scheme.scheme_name || "",
      scheme_type: scheme.scheme_type || "",
      financial_year: scheme.financial_year || currentFinancialYear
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
          financial_year: schemeForm.financial_year,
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
          scheme_type: schemeForm.scheme_type,
          financial_year: schemeForm.financial_year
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
          scheme_ids: [scheme.scheme_id],
          financial_year: scheme.financial_year || currentFinancialYear
        })
      });

      await handleResponse(response);

      setComponentsByScheme((prev) => {
        const updated = { ...prev };
        delete updated[scheme.scheme_id];
        return updated;
      });
      delete hiddenComponentsRef.current[scheme.scheme_id];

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
          financial_year: scheme.financial_year || currentFinancialYear,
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
      { component_name: "", unit: "", unit_other: "" }
    ]);
    setShowComponentModal(true);
  };

  // Add More component fields
  const addMoreComponent = () => {
    setComponentForms((prev) => [
      ...prev,
      { component_name: "", unit: "", unit_other: "" }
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

  // Create components through the component API.
  const handleSaveComponents = async (e) => {
    e.preventDefault();

    const validComponents = componentForms.map((item) => ({
      component_name: item.component_name.trim(),
      unit: item.unit === "Other" ? item.unit_other.trim() : item.unit,
      unit_other: item.unit_other
    }));

    if (
      componentForms.some(
        (item) =>
          !item.component_name.trim() ||
          !item.unit ||
          (item.unit === "Other" && !item.unit_other.trim())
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

    setSaving(true);
    let createdAny = false;

    try {
      for (const component of validComponents) {
        const response = await authenticatedFetch(COMPONENT_API_URL, {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json"
          },
          body: JSON.stringify({
            scheme_id: selectedScheme.scheme_id,
            component_name: component.component_name,
            component_unit: component.unit
          })
        });

        await handleResponse(response);
        createdAny = true;
      }

      await fetchComponents();
      notify(
        "success",
        `${validComponents.length} component(s) added successfully.`
      );
      setShowComponentModal(false);
      setComponentForms([{ component_name: "", unit: "", unit_other: "" }]);
    } catch (err) {
      if (createdAny) {
        try {
          await fetchComponents();
        } catch (refreshError) {
          console.error("Unable to refresh components after saving:", refreshError);
        }
      }
      notify("danger", err.message || "Unable to save components.");
    } finally {
      setSaving(false);
    }
  };

  // Open View Components
  const openViewComponents = (scheme) => {
    setViewScheme(scheme);
    setEditingComponent(null);
    setShowViewModal(true);
  };

  const handleEditComponent = (component) => {
    const isOther = !UNIT_OPTIONS.includes(component.unit) || component.unit === "Other";
    setEditingComponent({
      ...component,
      unit: isOther ? "Other" : component.unit,
      unit_other: isOther ? (component.unit === "Other" ? "" : component.unit) : ""
    });
  };

  const saveEditedComponent = async () => {
    if (
      !editingComponent?.component_name?.trim() ||
      !editingComponent?.unit ||
      (editingComponent.unit === "Other" && !editingComponent.unit_other?.trim())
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

    setSaving(true);
    try {
      const response = await authenticatedFetch(COMPONENT_API_URL, {
        method: "PUT",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json"
        },
        body: JSON.stringify({
          component_id: editingComponent.component_id,
          scheme_id: editingComponent.scheme_id,
          component_name: editingComponent.component_name.trim(),
           component_unit: editingComponent.unit === "Other"
             ? editingComponent.unit_other.trim()
             : editingComponent.unit,
          comp_is_active: editingComponent.comp_is_active ? 1 : 0
        })
      });

      await handleResponse(response);
       rememberHiddenComponent({
         ...editingComponent,
         component_name: editingComponent.component_name.trim(),
         unit: editingComponent.unit === "Other"
           ? editingComponent.unit_other.trim()
           : editingComponent.unit
       });
      await fetchComponents();
      setEditingComponent(null);
      notify("success", "Component updated successfully.");
    } catch (err) {
      notify("danger", err.message || "Unable to update component.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteComponent = async (component) => {
    if (
      !window.confirm(
        `Delete component "${component.component_name}"?`
      )
    ) {
      return;
    }

    setSaving(true);
    try {
      const response = await authenticatedFetch(COMPONENT_API_URL, {
        method: "DELETE",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json"
        },
        body: JSON.stringify({
          component_ids: [component.component_id]
        })
      });

      await handleResponse(response);
      rememberHiddenComponent({
        ...component,
        comp_is_active: true
      });
      await fetchComponents();

      if (editingComponent?.component_id === component.component_id) {
        setEditingComponent(null);
      }
      notify("success", "Component deleted successfully.");
    } catch (err) {
      notify("danger", err.message || "Unable to delete component.");
    } finally {
      setSaving(false);
    }
  };

  const handleComponentStatusToggle = async (component) => {
    const isActive = !component.comp_is_active;
    const statusValue = isActive ? 1 : 0;

    setSaving(true);
    try {
      const response = await authenticatedFetch(COMPONENT_API_URL, {
        method: "PUT",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json"
        },
        body: JSON.stringify({
          component_id: component.component_id,
          scheme_id: component.scheme_id,
          component_name: component.component_name,
          component_unit: component.unit,
          comp_is_active: statusValue
        })
      });

      await handleResponse(response);
      rememberHiddenComponent({
        ...component,
        comp_is_active: isActive
      });
      await fetchComponents();
      if (editingComponent?.component_id === component.component_id) {
        setEditingComponent((previous) => ({
          ...previous,
          comp_is_active: isActive
        }));
      }
      notify("success", `Component ${isActive ? "shown" : "hidden"} successfully.`);
    } catch (err) {
      notify("danger", err.message || "Unable to change component visibility.");
    } finally {
      setSaving(false);
    }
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

  const financialYearOptions = [
    ...new Set([
      "All",
      currentFinancialYear,
      ...schemes.map((scheme) =>
        getFinancialYearValue(scheme.financial_year)
      )
    ])
  ].sort((first, second) => {
    if (first === "All") return -1;
    if (second === "All") return 1;
    if (first === currentFinancialYear) return -1;
    if (second === currentFinancialYear) return 1;
    return first.localeCompare(second);
  });

  const sessionSchemes = schemes.filter(
    (scheme) =>
      filterFinancialYear === "All" ||
      getFinancialYearValue(scheme.financial_year) === filterFinancialYear
  );

  // Search and filters
  const filteredSchemes = sessionSchemes.filter((scheme) => {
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

  const activeCount = sessionSchemes.filter(isActive).length;
  const inactiveCount = sessionSchemes.length - activeCount;
  const sessionComponentCount = sessionSchemes.reduce(
    (sum, scheme) =>
      sum + (componentsByScheme[scheme.scheme_id] || []).length,
    0
  );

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
                <h4>{sessionSchemes.length}</h4>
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
                <h4>{sessionComponentCount}</h4>
              </div>
            </div>
          </div>

          {/* Main Table Card */}
          <div className="scheme-table-card">

            <div className="scheme-table-header">
              <div>
                <h6><FaListAlt /> Scheme Directory</h6>
                <span>
                  Showing {filteredSchemes.length} of {sessionSchemes.length}{" "}
                  schemes for{" "}
                  {filterFinancialYear === "All"
                    ? "all sessions"
                    : filterFinancialYear}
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

              <select
                aria-label="Filter schemes by financial year"
                value={filterFinancialYear}
                onChange={(e) => setFilterFinancialYear(e.target.value)}
              >
                {financialYearOptions.map((financialYear) => (
                  <option key={financialYear} value={financialYear}>
                    {financialYear === "All"
                      ? "All Sessions"
                      : financialYear === "Unassigned"
                      ? "Unassigned Session"
                      : `Session ${financialYear}`}
                  </option>
                ))}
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
                    {sessionSchemes.length === 0
                      ? "Start by creating your first scheme."
                      : "Try changing your search or filters."}
                  </p>

                  {sessionSchemes.length === 0 && (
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
                      <th>Financial Year</th>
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

                          <td>{getFinancialYearValue(scheme.financial_year)}</td>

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

                <div className="scheme-form-group">
                  <label>Financial Year / Session</label>
                  <input
                    type="text"
                    value={schemeForm.financial_year}
                    disabled
                  />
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
                disabled={saving}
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
                        {component.unit === "Other" && (
                          <input
                            type="text"
                            placeholder="Enter unit"
                            value={component.unit_other}
                            onChange={(e) =>
                              updateComponentField(
                                index,
                                "unit_other",
                                e.target.value
                              )
                            }
                            required
                            style={{ marginTop: "8px" }}
                          />
                        )}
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
                  disabled={saving}
                  onClick={() => setShowComponentModal(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="scheme-btn scheme-btn-primary"
                  disabled={saving}
                >
                  {saving ? <><Spinner size="sm" /> Saving...</> : <><FaSave /> Save Components</>}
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
                      {editingComponent.unit === "Other" && (
                        <input
                          value={editingComponent.unit_other || ""}
                          onChange={(e) =>
                            setEditingComponent({
                              ...editingComponent,
                              unit_other: e.target.value
                            })
                          }
                          placeholder="Enter unit"
                          style={{ marginTop: "8px" }}
                        />
                      )}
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
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {componentLoading ? (
                      <tr>
                        <td colSpan="5">
                          <div className="scheme-loading">
                            <Spinner animation="border" size="sm" />
                            <span>Loading components...</span>
                          </div>
                        </td>
                      </tr>
                    ) : componentError ? (
                      <tr>
                        <td colSpan="5">
                          <div className="component-empty">
                            <FaExclamationTriangle />
                            <strong>Unable to load components</strong>
                            <span>{componentError}</span>
                            <button
                              className="scheme-btn scheme-btn-primary"
                              onClick={() => {
                                fetchComponents().catch((fetchError) => {
                                  setComponentError(
                                    fetchError.message || "Unable to fetch components."
                                  );
                                });
                              }}
                            >
                              Retry
                            </button>
                          </div>
                        </td>
                      </tr>
                    ) : (componentsByScheme[viewScheme.scheme_id] || [])
                      .length === 0 ? (
                      <tr>
                        <td colSpan="5">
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
                          <tr
                            key={component.component_id}
                            className={!component.comp_is_active ? "component-hidden-row" : ""}
                          >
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
                              <span
                                className={`scheme-status ${
                                  component.comp_is_active
                                    ? "status-active"
                                    : "status-inactive"
                                }`}
                              >
                                <span className="status-dot"></span>
                                {component.comp_is_active ? "Shown" : "Hidden"}
                              </span>
                            </td>

                            <td>
                              <div className="scheme-actions">
                                <button
                                  className="action-btn"
                                  title={component.comp_is_active ? "Hide Component" : "Show Component"}
                                  aria-label={component.comp_is_active ? "Hide component" : "Show component"}
                                  disabled={saving}
                                  onClick={() =>
                                    handleComponentStatusToggle(component)
                                  }
                                >
                                  {component.comp_is_active ? <FaToggleOff /> : <FaEye />}
                                  <span>{component.comp_is_active ? "Hide" : "Show"}</span>
                                </button>

                                <button
                                  className="action-btn action-edit"
                                  title="Edit Component"
                                  disabled={saving}
                                  onClick={() =>
                                    handleEditComponent(component)
                                  }
                                >
                                  <FaEdit />
                                </button>

                                <button
                                  className="action-btn action-delete"
                                  title="Delete Component"
                                  disabled={saving}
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
