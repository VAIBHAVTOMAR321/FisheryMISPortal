
import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Container,
  Card,
  Row,
  Col,
  Button,
  Modal,
  Form,
  Table,
  Spinner,
  Alert,
  Badge,
  InputGroup,
} from "react-bootstrap";

import {
  FaWallet,
  FaSyncAlt,
  FaSearch,
  FaFileInvoiceDollar,
  FaBullseye,
  FaLayerGroup,
  FaLandmark,
  FaEdit,
  FaTrash,
  FaHistory,
  FaPlus,
  FaTimes,
  FaCheck,
  FaCalendarAlt,
  FaRupeeSign,
  FaExclamationTriangle,
} from "react-icons/fa";

import FinanceLeftNav from "../FinanceLeftNav";
import FinanceHeader from "../FinanceHeader";
import { useAuth } from "../../../../context/AuthContext";
import { apiUrl } from "../../../../api";

import "./BudgetScheme.css";

const SCHEMES_API = apiUrl("schemes/");
const COMPONENTS_API = apiUrl("components/");
const FINANCIAL_API = apiUrl("scheme-financial-allotment/");
const PHYSICAL_API = apiUrl("component-physical-allotment/");

const currentFinancialYear = "2026-27";

// Helper functions
const getArray = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.results)) return response.results;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.allotments)) return response.allotments;
  if (Array.isArray(response?.schemes)) return response.schemes;
  if (Array.isArray(response?.components)) return response.components;
  return [];
};

const isActive = (value) => {
  return value === true || value === 1 || value === "1" || value === "true";
};

const formatAmount = (value) =>
  Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const getSchemeId = (scheme) =>
  typeof scheme === "object" ? scheme?.scheme_id : scheme;

const getSchemeName = (scheme) =>
  typeof scheme === "object" ? scheme?.scheme_name : "";

const getComponentSchemeId = (component) =>
  getSchemeId(component?.scheme_id);

const getPhysicalComponentId = (allotment) =>
  typeof allotment?.component_id === "object"
    ? allotment.component_id?.component_id
    : allotment?.component_id;

const getErrorMessage = (error) => {
  const message =
    error?.response?.data?.message ||
    error?.response?.data?.detail ||
    error?.response?.data?.error ||
    error?.message ||
    "Something went wrong. Please try again.";

  return typeof message === "string" ? message : JSON.stringify(message);
};

const BudgetScheme = () => {
  const { authenticatedFetch } = useAuth();

  // ------------------------------------
  // SIDEBAR
  // ------------------------------------

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);

  // ------------------------------------
  // DATA
  // ------------------------------------

  const [schemes, setSchemes] = useState([]);
  const [components, setComponents] = useState([]);
  const [financialAllotments, setFinancialAllotments] = useState([]);
  const [physicalAllotments, setPhysicalAllotments] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  // ------------------------------------
  // FILTERS
  // ------------------------------------

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  // ------------------------------------
  // FINANCIAL MODAL
  // ------------------------------------

  const [showFinancialModal, setShowFinancialModal] = useState(false);
  const [showFinancialHistory, setShowFinancialHistory] = useState(false);

  const [selectedScheme, setSelectedScheme] = useState(null);
  const [editingAllotment, setEditingAllotment] = useState(null);

  const [financialForm, setFinancialForm] = useState({
    amount: "",
    bill_date: "",
    remark: "",
  });

  const [financialSaving, setFinancialSaving] = useState(false);
  const [financialError, setFinancialError] = useState("");

  // ------------------------------------
  // PHYSICAL MODAL
  // ------------------------------------

  const [showPhysicalModal, setShowPhysicalModal] = useState(false);
  const [showPhysicalHistory, setShowPhysicalHistory] = useState(false);
  const [editingPhysicalAllotment, setEditingPhysicalAllotment] = useState(null);
  const [physicalTargets, setPhysicalTargets] = useState({});
  const [originalPhysicalTargets, setOriginalPhysicalTargets] = useState({});
  const [physicalBillDate, setPhysicalBillDate] = useState("");
  const [physicalSaving, setPhysicalSaving] = useState(false);
  const [physicalError, setPhysicalError] = useState("");

  // ------------------------------------
  // DELETE MODAL
  // ------------------------------------

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteItem, setDeleteItem] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // ------------------------------------
  // RESPONSIVE
  // ------------------------------------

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

  const toggleSidebar = () => {
    setSidebarOpen((prev) => !prev);
  };

  const requestApi = useCallback(async (url, options = {}) => {
    const response = await authenticatedFetch(url, {
      ...options,
      credentials: "include",
      headers: {
        Accept: "application/json",
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
      },
    });
    const data = await response.json().catch(() => null);

    if (!response.ok) {
      throw new Error(
        getErrorMessage({
          message:
            data?.message ||
            data?.detail ||
            data?.error ||
            `Request failed (${response.status}).`,
        })
      );
    }

    return data;
  }, [authenticatedFetch]);

  // ------------------------------------
  // FETCH ALL DATA
  // ------------------------------------

  const fetchData = useCallback(async (showLoader = true) => {
    if (showLoader) setLoading(true);
    else setRefreshing(true);

    setError("");

    try {
      const [
        schemeResponse,
        componentResponse,
        financialResponse,
        physicalResponse,
      ] =
        await Promise.allSettled([
          requestApi(SCHEMES_API),
          requestApi(COMPONENTS_API),
          requestApi(FINANCIAL_API),
          requestApi(PHYSICAL_API),
        ]);

      if (schemeResponse.status === "fulfilled") {
        setSchemes(getArray(schemeResponse.value));
      } else {
        throw schemeResponse.reason;
      }

      if (componentResponse.status === "fulfilled") {
        setComponents(getArray(componentResponse.value));
      } else {
        console.error("Components API:", componentResponse.reason);
      }

      if (financialResponse.status === "fulfilled") {
        setFinancialAllotments(
          getArray(financialResponse.value)
        );
      } else {
        console.error("Financial allotment API:", financialResponse.reason);
        setFinancialAllotments([]);
      }

      if (physicalResponse.status === "fulfilled") {
        setPhysicalAllotments(getArray(physicalResponse.value));
      } else {
        console.error("Physical allotment API:", physicalResponse.reason);
        setPhysicalAllotments([]);
        setError(
          `Unable to load physical allotments: ${getErrorMessage(
            physicalResponse.reason
          )}`
        );
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [requestApi]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // ------------------------------------
  // SCHEME COMPONENTS
  // ------------------------------------

  const getSchemeComponents = (schemeId) => {
    return components.filter(
      (component) =>
        getComponentSchemeId(component) === schemeId
    );
  };

  // ------------------------------------
  // FINANCIAL CALCULATIONS
  // ------------------------------------

  const getSchemeAllotments = (schemeId) => {
    return financialAllotments.filter(
      (item) => getSchemeId(item.scheme) === schemeId
    );
  };

  const getSchemeFinancialTotal = (schemeId) => {
    return getSchemeAllotments(schemeId).reduce(
      (total, item) => total + Number(item.amount || 0),
      0
    );
  };

  const getSchemePhysicalAllotments = (schemeId) => {
    const schemeComponentIds = new Set(
      getSchemeComponents(schemeId).map((component) => component.component_id)
    );

    return physicalAllotments.filter((item) =>
      schemeComponentIds.has(getPhysicalComponentId(item))
    );
  };

  const getSchemePhysicalTotal = (schemeId) => {
    return getSchemePhysicalAllotments(schemeId).reduce(
      (total, item) => total + Number(item.target || 0),
      0
    );
  };

  const getComponentPhysicalRecord = (componentId, billDate = "") =>
    physicalAllotments
      .filter(
        (item) =>
          getPhysicalComponentId(item) === componentId &&
          (!billDate || item.bill_date?.slice(0, 10) === billDate)
      )
      .reduce((latest, item) => {
        if (!latest) return item;

        const itemDate = item.bill_date?.slice(0, 10) || "";
        const latestDate = latest.bill_date?.slice(0, 10) || "";

        return itemDate > latestDate ||
          (itemDate === latestDate && Number(item.id) > Number(latest.id))
          ? item
          : latest;
      }, null);

  const totalFinancial = useMemo(
    () =>
      financialAllotments.reduce(
        (total, item) => total + Number(item.amount || 0),
        0
      ),
    [financialAllotments]
  );

  const totalPhysical = useMemo(
    () =>
      physicalAllotments.reduce(
        (total, item) => total + Number(item.target || 0),
        0
      ),
    [physicalAllotments]
  );

  const activeSchemes = schemes.filter((item) =>
    isActive(item.scheme_is_active)
  ).length;

  const activeComponents = components.filter((item) =>
    isActive(item.comp_is_active)
  ).length;

  // ------------------------------------
  // FILTERED SCHEMES
  // ------------------------------------

  const filteredSchemes = useMemo(() => {
    return schemes.filter((scheme) => {
      const matchesSearch =
        scheme.scheme_name?.toLowerCase().includes(search.toLowerCase()) ||
        scheme.scheme_id?.toLowerCase().includes(search.toLowerCase());

      const matchesType =
        typeFilter === "All" ||
        scheme.scheme_type === typeFilter;

      const active = isActive(scheme.scheme_is_active);

      const matchesStatus =
        statusFilter === "All" ||
        (statusFilter === "Active" && active) ||
        (statusFilter === "Inactive" && !active);

      return matchesSearch && matchesType && matchesStatus;
    });
  }, [schemes, search, typeFilter, statusFilter]);

  const schemeTypes = useMemo(
    () => [...new Set(schemes.map((item) => item.scheme_type).filter(Boolean))],
    [schemes]
  );

  // ------------------------------------
  // FINANCIAL MODAL OPEN
  // ------------------------------------

  const openFinancialModal = (scheme, allotment = null) => {
    if (!isActive(scheme.scheme_is_active)) return;

    setSelectedScheme(scheme);
    setEditingAllotment(allotment);

    setFinancialForm({
      amount: allotment?.amount || "",
      bill_date: allotment?.bill_date || "",
      remark: allotment?.remark || "",
    });

    setFinancialError("");
    setShowFinancialHistory(false);
    setShowFinancialModal(true);
  };

  const closeFinancialModal = () => {
    setShowFinancialModal(false);
    setSelectedScheme(null);
    setEditingAllotment(null);

    setFinancialForm({
      amount: "",
      bill_date: "",
      remark: "",
    });

    setFinancialError("");
  };

  const handleFinancialChange = (e) => {
    const { name, value } = e.target;

    setFinancialForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // ------------------------------------
  // FINANCIAL POST / PUT
  // ------------------------------------

  const handleFinancialSubmit = async (e) => {
    e.preventDefault();

    if (!selectedScheme) return;

    if (
      !financialForm.amount ||
      Number(financialForm.amount) <= 0
    ) {
      setFinancialError("Please enter a valid amount.");
      return;
    }

    if (!financialForm.bill_date) {
      setFinancialError("Please select bill date.");
      return;
    }

    const payload = {
      scheme: selectedScheme.scheme_id,
      amount: financialForm.amount,
      bill_date: financialForm.bill_date,
      remark: financialForm.remark,
    };

    setFinancialSaving(true);
    setFinancialError("");

    try {
      if (editingAllotment) {
        await requestApi(
          `${FINANCIAL_API}${editingAllotment.id}/`,
          {
            method: "PUT",
            body: JSON.stringify(payload),
          }
        );
      } else {
        await requestApi(FINANCIAL_API, {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }

      await fetchData(false);

      closeFinancialModal();
    } catch (err) {
      setFinancialError(getErrorMessage(err));
    } finally {
      setFinancialSaving(false);
    }
  };

  // ------------------------------------
  // FINANCIAL HISTORY
  // ------------------------------------

  const openFinancialHistory = (scheme) => {
    setSelectedScheme(scheme);
    setShowFinancialHistory(true);
  };

  const closeFinancialHistory = () => {
    setShowFinancialHistory(false);
    setSelectedScheme(null);
  };

  // ------------------------------------
  // DELETE FINANCIAL ALLOTMENT
  // ------------------------------------

  const confirmDelete = (item, type = "financial") => {
    setDeleteItem({ ...item, deleteType: type });
    setDeleteError("");
    setShowDeleteModal(true);
  };

  const handleDelete = async () => {
    if (!deleteItem) return;

    setDeleting(true);

    try {
      if (deleteItem.deleteType === "financial") {
        await requestApi(FINANCIAL_API, {
          method: "DELETE",
          body: JSON.stringify({
            allotment_ids: [deleteItem.id],
          }),
        });

        await fetchData(false);
      } else if (deleteItem.deleteType === "physical") {
        await requestApi(PHYSICAL_API, {
          method: "DELETE",
          body: JSON.stringify({
            allotment_ids: [deleteItem.id],
          }),
        });

        await fetchData(false);
      }

      setShowDeleteModal(false);
      setDeleteItem(null);
      setDeleteError("");
    } catch (err) {
      setDeleteError(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  // ------------------------------------
  // PHYSICAL ALLOTMENT
  // ------------------------------------

  const openPhysicalModal = (scheme, allotment = null) => {
    if (!isActive(scheme.scheme_is_active)) return;

    const billDate = allotment?.bill_date?.slice(0, 10) || "";
    const initialTargets = getSchemeComponents(scheme.scheme_id).reduce(
      (targets, component) => {
        const isEditingThisComponent =
          allotment &&
          getPhysicalComponentId(allotment) === component.component_id;
        const record = isEditingThisComponent
          ? allotment
          : getComponentPhysicalRecord(component.component_id, billDate);
        targets[component.component_id] = record?.target ?? "";
        return targets;
      },
      {}
    );

    setSelectedScheme(scheme);
    setEditingPhysicalAllotment(allotment);
    setPhysicalTargets(initialTargets);
    setOriginalPhysicalTargets(initialTargets);
    setPhysicalBillDate(billDate);
    setPhysicalError("");
    setShowPhysicalHistory(false);
    setShowPhysicalModal(true);
  };

  const closePhysicalModal = () => {
    setShowPhysicalModal(false);
    setSelectedScheme(null);
    setEditingPhysicalAllotment(null);
    setPhysicalTargets({});
    setOriginalPhysicalTargets({});
    setPhysicalBillDate("");
    setPhysicalError("");
  };

  const openPhysicalHistory = (scheme) => {
    setSelectedScheme(scheme);
    setShowPhysicalHistory(true);
  };

  const closePhysicalHistory = () => {
    setShowPhysicalHistory(false);
    setSelectedScheme(null);
  };

  const handlePhysicalTargetChange = (componentId, value) => {
    setPhysicalTargets((prev) => ({
      ...prev,
      [componentId]: value,
    }));
  };

  const handlePhysicalSubmit = async (e) => {
    e.preventDefault();

    if (!selectedScheme) return;

    if (!physicalBillDate) {
      setPhysicalError("Please select bill date.");
      return;
    }

    const changedComponents = getSchemeComponents(selectedScheme.scheme_id)
      .filter((component) => isActive(component.comp_is_active))
      .filter((component) => {
        const currentTarget = physicalTargets[component.component_id] ?? "";
        const originalTarget =
          originalPhysicalTargets[component.component_id] ?? "";

        if (currentTarget === "" || originalTarget === "") {
          return currentTarget !== originalTarget;
        }

        return Number(currentTarget) !== Number(originalTarget);
      });

    if (changedComponents.length === 0) {
      setPhysicalError("Change at least one component target before saving.");
      return;
    }

    const invalidTarget = changedComponents.some((component) => {
      const target = physicalTargets[component.component_id];
      return (
        target === "" ||
        !Number.isFinite(Number(target)) ||
        Number(target) < 0
      );
    });

    if (invalidTarget) {
      setPhysicalError("Please enter a valid target for each changed component.");
      return;
    }

    setPhysicalSaving(true);
    setPhysicalError("");

    try {
      const results = await Promise.allSettled(
        changedComponents.map((component) => {
          const componentId = component.component_id;
          const isEditingThisRecord =
            editingPhysicalAllotment &&
            getPhysicalComponentId(editingPhysicalAllotment) === componentId;
          const existingRecord = isEditingThisRecord
            ? editingPhysicalAllotment
            : getComponentPhysicalRecord(componentId, physicalBillDate);
          const payload = {
            component_id: componentId,
            target: physicalTargets[componentId],
            bill_date: physicalBillDate,
          };

          return requestApi(PHYSICAL_API, {
            method: existingRecord ? "PUT" : "POST",
            body: JSON.stringify(
              existingRecord
                ? { id: existingRecord.id, ...payload }
                : payload
            ),
          });
        })
      );

      const failures = results.filter((result) => result.status === "rejected");
      const savedCount = results.length - failures.length;
      await fetchData(false);

      if (failures.length > 0) {
        const failureMessage = getErrorMessage(failures[0].reason);
        setPhysicalError(
          savedCount > 0
            ? `${savedCount} component(s) saved, but ${failures.length} failed: ${failureMessage}`
            : failureMessage
        );
        return;
      }

      closePhysicalModal();
    } catch (err) {
      setPhysicalError(getErrorMessage(err));
    } finally {
      setPhysicalSaving(false);
    }
  };

  // ------------------------------------
  // LOADING
  // ------------------------------------

  if (loading) {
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

          <Container fluid className="dashboard-box mt-3">
            <div className="d-flex flex-column align-items-center justify-content-center py-5">
              <Spinner animation="border" variant="success" />
              <p className="mt-3 text-muted">
                Loading budget information...
              </p>
            </div>
          </Container>
        </div>
      </div>
    );
  }

  // ====================================
  // MAIN UI
  // ====================================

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

        <Container fluid className="dashboard-box mt-3">

          <div className="budget-page">

            {/* TOP HEADER */}

            <div className="budget-top-banner">

              <div className="budget-banner-left">

                <div className="budget-banner-icon">
                  <FaWallet />
                </div>

                <div>
                  <div className="budget-banner-eyebrow">
                    FINANCE MANAGEMENT SYSTEM
                  </div>

                  <h4>Scheme Budget Allocation</h4>

                  <p>
                    Manage financial and physical allocations across schemes.
                  </p>
                </div>

              </div>

              <div className="budget-banner-right">

                <div className="budget-year-display">
                  <span>FINANCIAL YEAR</span>
                  <strong>{currentFinancialYear}</strong>
                </div>

                <Button
                  className="budget-banner-refresh"
                  onClick={() => fetchData(false)}
                  disabled={refreshing}
                >
                  <FaSyncAlt
                    className={refreshing ? "budget-spinning" : ""}
                  />
                  Refresh
                </Button>

              </div>

            </div>

            {/* ERROR */}

            {error && (
              <Alert
                variant="danger"
                dismissible
                onClose={() => setError("")}
                className="budget-alert"
              >
                {error}
              </Alert>
            )}

            {/* OVERVIEW */}

            <div className="budget-overview">

              <div className="budget-overview-item">

                <div className="budget-overview-icon overview-blue">
                  <FaLandmark />
                </div>

                <div className="budget-overview-details">
                  <span>Total Schemes</span>
                  <h3>{schemes.length}</h3>
                  <small>{activeSchemes} active schemes</small>
                </div>

              </div>

              <div className="budget-overview-item">

                <div className="budget-overview-icon overview-green">
                  <FaFileInvoiceDollar />
                </div>

                <div className="budget-overview-details">
                  <span>Financial Allotment</span>
                  <h3>{formatAmount(totalFinancial)}</h3>
                  <small>Amount in rupees</small>
                </div>

              </div>

              <div className="budget-overview-item">

                <div className="budget-overview-icon overview-yellow">
                  <FaBullseye />
                </div>

                <div className="budget-overview-details">
                  <span>Physical Targets</span>
                  <h3>
                    {totalPhysical.toLocaleString("en-IN", {
                      maximumFractionDigits: 2,
                    })}
                  </h3>
                  <small>Across component allotments</small>
                </div>

              </div>

              <div className="budget-overview-item">

                <div className="budget-overview-icon overview-purple">
                  <FaLayerGroup />
                </div>

                <div className="budget-overview-details">
                  <span>Total Components</span>
                  <h3>{components.length}</h3>
                  <small>{activeComponents} active components</small>
                </div>

              </div>

            </div>

            {/* SCHEME REGISTER */}

            <Card className="budget-register-card">

              <div className="budget-register-heading">

                <div>
                  <div className="budget-section-tag">
                    ALLOCATION MANAGEMENT
                  </div>

                  <h5>Scheme Allocation Register</h5>

                  <p>
                    Select a scheme to manage its financial and physical budget.
                  </p>
                </div>

                <Button
                  className="budget-history-btn"
                  onClick={() => fetchData(false)}
                  disabled={refreshing}
                >
                  <FaSyncAlt /> Reload Records
                </Button>

              </div>

              {/* FILTERS */}

              <div className="budget-filter-bar">

                <InputGroup className="budget-register-search">

                  <InputGroup.Text>
                    <FaSearch />
                  </InputGroup.Text>

                  <Form.Control
                    placeholder="Search scheme name or ID..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />

                </InputGroup>

                <Form.Select
                  className="budget-filter-select"
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                >
                  <option value="All">All Scheme Types</option>

                  {schemeTypes.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </Form.Select>

                <Form.Select
                  className="budget-filter-select"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="All">All Status</option>
                  <option value="Active">Active</option>
                  <option value="Inactive">Hidden</option>
                </Form.Select>

              </div>

              {/* MAIN TABLE */}

              <div className="budget-register-table-wrap">

                <Table responsive className="budget-register-table mb-0">

                  <thead>
                    <tr>
                      <th className="text-center">S.No</th>
                      <th>Scheme Details</th>
                      <th>Scheme Type</th>
                      <th className="text-end">
                        Financial Budget
                        <br />
                        <small>(₹)</small>
                      </th>
                      <th className="text-end">
                        Physical Target
                      </th>
                      <th className="text-center">Components</th>
                      <th className="text-center">Budget Actions</th>
                      <th className="text-center">History</th>
                    </tr>
                  </thead>

                  <tbody>

                    {filteredSchemes.length === 0 ? (

                      <tr>
                        <td colSpan="8" className="text-center py-5">
                          <FaLayerGroup className="budget-empty-icon" />
                          <p className="text-muted mt-2 mb-0">
                            No schemes found.
                          </p>
                        </td>
                      </tr>

                    ) : (

                      filteredSchemes.map((scheme, index) => {

                        const active = isActive(scheme.scheme_is_active);

                        const schemeComponents = getSchemeComponents(
                          scheme.scheme_id
                        );

                        const financialTotal = getSchemeFinancialTotal(
                          scheme.scheme_id
                        );

                        const physicalTotal = getSchemePhysicalTotal(
                          scheme.scheme_id
                        );

                        return (

                          <tr
                            key={scheme.scheme_id}
                            className={!active ? "budget-inactive-row" : ""}
                          >

                            <td className="budget-row-number">
                              {index + 1}
                            </td>

                            <td>

                              <div className="budget-register-scheme">

                                <div className="budget-scheme-symbol">
                                  <FaLandmark />
                                </div>

                                <div>
                                  <strong>{scheme.scheme_name}</strong>

                                  <small>{scheme.scheme_id}</small>

                                  {!active && (
                                    <div>
                                      <Badge bg="secondary" className="budget-hidden-tag">
                                        Hidden / Inactive
                                      </Badge>
                                    </div>
                                  )}
                                </div>

                              </div>

                            </td>

                            <td>
                              <span className="budget-type-label">
                                {scheme.scheme_type || "Not specified"}
                              </span>
                            </td>

                            <td className="text-end">

                              <span className="budget-number financial-number">
                                {formatAmount(financialTotal)}
                              </span>

                            </td>

                            <td className="text-end">

                              <span className="budget-number physical-number">
                                {physicalTotal.toLocaleString("en-IN")}
                              </span>

                            </td>

                            <td>

                              <div className="budget-component-count">
                                <strong>{schemeComponents.length}</strong>
                                <small>
                                  {schemeComponents.filter((item) =>
                                    isActive(item.comp_is_active)
                                  ).length} active
                                </small>
                              </div>

                            </td>

                            <td>

                              <div className="budget-register-actions">

                                <Button
                                  className="budget-allocate-financial"
                                  disabled={!active}
                                  onClick={() => openFinancialModal(scheme)}
                                  title={
                                    active
                                      ? "Allocate financial budget"
                                      : "Scheme is inactive"
                                  }
                                >
                                  <FaRupeeSign />
                                  Financial
                                </Button>

                                <Button
                                  className="budget-allocate-physical"
                                  disabled={!active}
                                  onClick={() => openPhysicalModal(scheme)}
                                  title={
                                    active
                                      ? "Allocate physical budget"
                                      : "Scheme is inactive"
                                  }
                                >
                                  <FaBullseye />
                                  Physical
                                </Button>

                              </div>

                            </td>

                            <td className="text-center">

                              <div className="budget-history-actions">
                                <Button
                                  className="budget-history-btn"
                                  size="sm"
                                  disabled={!active}
                                  onClick={() => openFinancialHistory(scheme)}
                                >
                                  <FaHistory />
                                  Financial
                                </Button>

                                <Button
                                  className="budget-history-btn budget-physical-history-btn"
                                  size="sm"
                                  disabled={!active}
                                  onClick={() => openPhysicalHistory(scheme)}
                                >
                                  <FaHistory />
                                  Physical
                                </Button>
                              </div>

                            </td>

                          </tr>

                        );
                      })

                    )}

                  </tbody>

                </Table>

              </div>

              <div className="budget-register-footer">

                <span>
                  Showing <strong>{filteredSchemes.length}</strong> of{" "}
                  <strong>{schemes.length}</strong> schemes
                </span>

                <span>
                  <span className="budget-status-dot"></span>
                  Active schemes can receive budget allocations
                </span>

              </div>

            </Card>

          </div>

        </Container>

      </div>

      {/* =====================================
          FINANCIAL ALLOTMENT MODAL
      ===================================== */}

      <Modal
        show={showFinancialModal}
        onHide={closeFinancialModal}
        centered
        className="budget-modal financial-modal"
        backdrop="static"
      >

        <Modal.Header closeButton>

          <div>
            <div className="budget-modal-eyebrow">
              FINANCIAL ALLOCATION
            </div>

            <Modal.Title>
              {editingAllotment ? "Update" : "Allot"} Financial Budget
            </Modal.Title>

            <div className="budget-modal-subtitle">
              {selectedScheme?.scheme_name} | {currentFinancialYear}
            </div>
          </div>

        </Modal.Header>

        <Form onSubmit={handleFinancialSubmit}>

          <Modal.Body>

            {financialError && (
              <Alert variant="danger" className="budget-alert">
                {financialError}
              </Alert>
            )}

            <div className="budget-modal-section-title">
              ALLOCATION INFORMATION
            </div>

            <Row className="g-3">

              <Col md={6}>

                <Form.Group>
                  <Form.Label>State</Form.Label>

                  <Form.Control
                    value="Uttarakhand"
                    disabled
                  />
                </Form.Group>

              </Col>

              <Col md={6}>

                <Form.Group>
                  <Form.Label>Scheme</Form.Label>

                  <Form.Control
                    value={selectedScheme?.scheme_name || ""}
                    disabled
                  />
                </Form.Group>

              </Col>

              <Col md={12}>

                <div className="financial-current-allotted">

                  <span>
                    Total Financial Budget Already Allotted
                  </span>

                  <strong>
                    ₹
                    {formatAmount(
                      getSchemeFinancialTotal(
                        selectedScheme?.scheme_id
                      )
                    )}{" "}
                    {editingAllotment && "(Includes current record)"}
                  </strong>

                </div>

              </Col>

              <Col md={12}>

                <Form.Group>
                  <Form.Label>
                    Amount <span className="text-danger">*</span>
                  </Form.Label>

                  <InputGroup>

                    <InputGroup.Text>
                      <FaRupeeSign />
                    </InputGroup.Text>

                    <Form.Control
                      type="number"
                      name="amount"
                      placeholder="Enter allotment amount"
                      min="0.01"
                      step="0.01"
                      value={financialForm.amount}
                      onChange={handleFinancialChange}
                      required
                    />

                  </InputGroup>

                </Form.Group>

              </Col>

              <Col md={12}>

                <Form.Group>
                  <Form.Label>
                    Bill Date <span className="text-danger">*</span>
                  </Form.Label>

                  <InputGroup>

                    <InputGroup.Text>
                      <FaCalendarAlt />
                    </InputGroup.Text>

                    <Form.Control
                      type="date"
                      name="bill_date"
                      value={financialForm.bill_date}
                      onChange={handleFinancialChange}
                      required
                    />

                  </InputGroup>

                </Form.Group>

              </Col>

              <Col md={12}>

                <Form.Group>
                  <Form.Label>Remark</Form.Label>

                  <Form.Control
                    as="textarea"
                    rows={3}
                    name="remark"
                    placeholder="Enter remarks..."
                    value={financialForm.remark}
                    onChange={handleFinancialChange}
                  />

                </Form.Group>

              </Col>

            </Row>

          </Modal.Body>

          <Modal.Footer>

            <Button
              variant="light"
              onClick={closeFinancialModal}
              disabled={financialSaving}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              className="financial-submit-btn"
              disabled={financialSaving}
            >
              {financialSaving ? (
                <>
                  <Spinner size="sm" className="me-2" />
                  Saving...
                </>
              ) : (
                <>
                  <FaCheck className="me-2" />
                  {editingAllotment ? "Update Allocation" : "Submit Allocation"}
                </>
              )}
            </Button>

          </Modal.Footer>

        </Form>

      </Modal>

      {/* =====================================
          PHYSICAL ALLOTMENT MODAL
      ===================================== */}

      <Modal
        show={showPhysicalModal}
        onHide={closePhysicalModal}
        centered
        className="budget-modal physical-modal"
        backdrop="static"
      >

        <Modal.Header closeButton>

          <div>
            <div className="budget-modal-eyebrow">
              PHYSICAL TARGET MANAGEMENT
            </div>

            <Modal.Title>
              {editingPhysicalAllotment
                ? "Edit Physical Allocations"
                : "Allot Physical Budget"}
            </Modal.Title>

            <div className="budget-modal-subtitle">
              {selectedScheme?.scheme_name} | {currentFinancialYear}
            </div>
          </div>

        </Modal.Header>

        <Form onSubmit={handlePhysicalSubmit}>

          <Modal.Body>

            {physicalError && (
              <Alert variant="danger" className="budget-alert">
                {physicalError}
              </Alert>
            )}

            <Row className="g-3">
              <Col md={12}>
                <Form.Group>
                  <Form.Label>
                    Bill Date <span className="text-danger">*</span>
                  </Form.Label>
                  <InputGroup>
                    <InputGroup.Text>
                      <FaCalendarAlt />
                    </InputGroup.Text>
                    <Form.Control
                      type="date"
                      value={physicalBillDate}
                      onChange={(e) => setPhysicalBillDate(e.target.value)}
                      required
                    />
                  </InputGroup>
                </Form.Group>
              </Col>
            </Row>

            <div className="physical-table-heading mt-4">
              <div>
                <h6>Component-wise Physical Targets</h6>
                <p>
                  Only changed targets will be saved using the selected bill
                  date.
                </p>
              </div>
              <Badge bg="primary">
                {getSchemeComponents(selectedScheme?.scheme_id).length}{" "}
                Components
              </Badge>
            </div>

            <div className="physical-register-wrap">
              <Table className="physical-register-table mb-0">
                <thead>
                  <tr>
                    <th width="7%">S.No</th>
                    <th width="48%">Component Name</th>
                    <th width="30%">Target</th>
                    <th width="15%">Unit</th>
                  </tr>
                </thead>
                <tbody>
                  {getSchemeComponents(selectedScheme?.scheme_id).length ===
                  0 ? (
                    <tr>
                      <td colSpan="4" className="text-center py-5">
                        <FaLayerGroup className="budget-empty-icon" />
                        <p className="text-muted mt-2 mb-0">
                          No components are available for this scheme.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    getSchemeComponents(selectedScheme?.scheme_id).map(
                      (component, index) => {
                        const componentActive = isActive(
                          component.comp_is_active
                        );

                        return (
                          <tr
                            key={component.component_id}
                            className={
                              !componentActive ? "physical-inactive-row" : ""
                            }
                          >
                            <td>{index + 1}</td>
                            <td>
                              <div className="physical-component-info">
                                <strong>{component.component_name}</strong>
                                <small>
                                  {component.component_id}
                                  {!componentActive && (
                                    <Badge bg="secondary" className="ms-2">
                                      Hidden
                                    </Badge>
                                  )}
                                </small>
                              </div>
                            </td>
                            <td>
                              <Form.Control
                                type="number"
                                min="0"
                                step="any"
                                placeholder="Enter target"
                                value={physicalTargets[component.component_id] ?? ""}
                                disabled={!componentActive}
                                onChange={(e) =>
                                  handlePhysicalTargetChange(
                                    component.component_id,
                                    e.target.value
                                  )
                                }
                              />
                            </td>
                            <td>
                              <span className="physical-unit-label">
                                {component.component_unit || "Unit"}
                              </span>
                            </td>
                          </tr>
                        );
                      }
                    )
                  )}
                </tbody>
              </Table>
            </div>

            <div className="physical-total-panel">
                  <div>
                    <span>Current Physical Target Total</span>
                    <small>Active component targets in this modal</small>
                  </div>
                  <strong>
                    {getSchemeComponents(selectedScheme?.scheme_id)
                      .filter((item) => isActive(item.comp_is_active))
                      .reduce(
                        (sum, item) =>
                          sum +
                          Number(physicalTargets[item.component_id] || 0),
                        0
                      )
                      .toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                  </strong>
            </div>

            {editingPhysicalAllotment && (
              <div className="mt-3 text-muted">
                Editing allocations for bill date{" "}
                {editingPhysicalAllotment.bill_date}
              </div>
            )}

          </Modal.Body>

          <Modal.Footer>

            <Button
              variant="light"
              onClick={closePhysicalModal}
              disabled={physicalSaving}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              className="physical-submit-btn"
              disabled={
                physicalSaving ||
                getSchemeComponents(selectedScheme?.scheme_id).length === 0
              }
            >
              {physicalSaving ? (
                <>
                  <Spinner size="sm" className="me-2" />
                  Saving...
                </>
              ) : (
                <>
                  <FaCheck className="me-2" />
                  {editingPhysicalAllotment
                    ? "Update Changed Targets"
                    : "Save Changed Targets"}
                </>
              )}
            </Button>

          </Modal.Footer>

        </Form>

      </Modal>

      {/* =====================================
          FINANCIAL HISTORY MODAL
      ===================================== */}

      <Modal
        show={showFinancialHistory}
        onHide={closeFinancialHistory}
        centered
        size="xl"
        className="budget-modal history-modal"
      >

        <Modal.Header closeButton>

          <div>
            <div className="budget-modal-eyebrow">
              ALLOCATION RECORDS
            </div>

            <Modal.Title>
              Financial Allocation History
            </Modal.Title>

            <div className="budget-modal-subtitle">
              {selectedScheme?.scheme_name}
            </div>
          </div>

        </Modal.Header>

        <Modal.Body>

          <div className="history-summary">

            <span>Total Financial Allotment</span>

            <strong>
              ₹
              {formatAmount(
                getSchemeFinancialTotal(selectedScheme?.scheme_id)
              )}
            </strong>

          </div>

          <div className="budget-register-table-wrap">

            <Table responsive className="budget-register-table mb-0">

              <thead>
                <tr>
                  <th>S.No</th>
                  <th>Allotment ID</th>
                  <th>Amount</th>
                  <th>Bill Date</th>
                  <th>Remark</th>
                  <th className="text-center">Actions</th>
                </tr>
              </thead>

              <tbody>

                {getSchemeAllotments(selectedScheme?.scheme_id).length === 0 ? (

                  <tr>
                    <td colSpan="6" className="text-center py-5">
                      No financial allotment records found.
                    </td>
                  </tr>

                ) : (

                  getSchemeAllotments(selectedScheme?.scheme_id).map(
                    (item, index) => (

                      <tr key={item.id}>

                        <td>{index + 1}</td>

                        <td>
                          #{item.id}
                        </td>

                        <td>
                          <strong className="financial-number">
                            ₹{formatAmount(item.amount)}
                          </strong>
                        </td>

                        <td>{item.bill_date || "-"}</td>

                        <td>{item.remark || "-"}</td>

                        <td>

                          <div className="history-actions">

                            <Button
                              className="history-edit-btn"
                              title="Edit"
                              onClick={() => {
                                closeFinancialHistory();
                                openFinancialModal(selectedScheme, item);
                              }}
                            >
                              <FaEdit />
                            </Button>

                            <Button
                              className="history-delete-btn"
                              title="Delete"
                              onClick={() =>
                                confirmDelete(item, "financial")
                              }
                            >
                              <FaTrash />
                            </Button>

                          </div>

                        </td>

                      </tr>

                    )
                  )

                )}

              </tbody>

            </Table>

          </div>

        </Modal.Body>

        <Modal.Footer>

          <Button
            variant="light"
            onClick={closeFinancialHistory}
          >
            Close
          </Button>

          <Button
            className="financial-submit-btn"
            onClick={() => {
              const scheme = selectedScheme;
              closeFinancialHistory();
              openFinancialModal(scheme);
            }}
            disabled={!isActive(selectedScheme?.scheme_is_active)}
          >
            <FaPlus className="me-2" />
            Add Allotment
          </Button>

        </Modal.Footer>

      </Modal>

      {/* =====================================
          PHYSICAL ALLOTMENT HISTORY MODAL
      ===================================== */}

      <Modal
        show={showPhysicalHistory}
        onHide={closePhysicalHistory}
        centered
        size="xl"
        className="budget-modal history-modal"
      >
        <Modal.Header closeButton>
          <div>
            <div className="budget-modal-eyebrow">
              COMPONENT ALLOCATION RECORDS
            </div>
            <Modal.Title>Physical Allocation History</Modal.Title>
            <div className="budget-modal-subtitle">
              {selectedScheme?.scheme_name}
            </div>
          </div>
        </Modal.Header>

        <Modal.Body>
          <div className="history-summary">
            <span>Total Physical Allotment</span>
            <strong>
              {getSchemePhysicalTotal(selectedScheme?.scheme_id).toLocaleString(
                "en-IN",
                { maximumFractionDigits: 2 }
              )}
            </strong>
          </div>

          <div className="budget-register-table-wrap">
            <Table responsive className="budget-register-table mb-0">
              <thead>
                <tr>
                  <th>S.No</th>
                  <th>Allotment ID</th>
                  <th>Component</th>
                  <th className="text-end">Target</th>
                  <th>Bill Date</th>
                  <th className="text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {getSchemePhysicalAllotments(selectedScheme?.scheme_id)
                  .length === 0 ? (
                  <tr>
                    <td colSpan="6" className="text-center py-5">
                      No physical allotment records found.
                    </td>
                  </tr>
                ) : (
                  getSchemePhysicalAllotments(selectedScheme?.scheme_id).map(
                    (item, index) => {
                      const component = getSchemeComponents(
                        selectedScheme?.scheme_id
                      ).find(
                        (candidate) =>
                          candidate.component_id ===
                          getPhysicalComponentId(item)
                      );

                      return (
                        <tr key={item.id}>
                          <td>{index + 1}</td>
                          <td>#{item.id}</td>
                          <td>
                            <strong>
                              {component?.component_name ||
                                getPhysicalComponentId(item)}
                            </strong>
                            {component?.component_name && (
                              <small className="d-block text-muted">
                                {getPhysicalComponentId(item)}
                              </small>
                            )}
                          </td>
                          <td className="text-end">
                            <strong className="physical-number">
                              {Number(item.target || 0).toLocaleString(
                                "en-IN",
                                { maximumFractionDigits: 2 }
                              )}
                            </strong>
                          </td>
                          <td>{item.bill_date || "-"}</td>
                          <td>
                            <div className="history-actions">
                              <Button
                                className="history-edit-btn"
                                title="Edit physical allotment"
                                onClick={() => {
                                  const scheme = selectedScheme;
                                  closePhysicalHistory();
                                  openPhysicalModal(scheme, item);
                                }}
                              >
                                <FaEdit />
                              </Button>
                              <Button
                                className="history-delete-btn"
                                title="Delete physical allotment"
                                onClick={() =>
                                  confirmDelete(item, "physical")
                                }
                              >
                                <FaTrash />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    }
                  )
                )}
              </tbody>
            </Table>
          </div>
        </Modal.Body>

        <Modal.Footer>
          <Button variant="light" onClick={closePhysicalHistory}>
            Close
          </Button>
          <Button
            className="physical-submit-btn"
            onClick={() => {
              const scheme = selectedScheme;
              closePhysicalHistory();
              openPhysicalModal(scheme);
            }}
            disabled={
              !isActive(selectedScheme?.scheme_is_active) ||
              getSchemeComponents(selectedScheme?.scheme_id).length === 0
            }
          >
            <FaPlus className="me-2" />
            Add Physical Allotment
          </Button>
        </Modal.Footer>
      </Modal>

      {/* =====================================
          DELETE CONFIRMATION
      ===================================== */}

      <Modal
        show={showDeleteModal}
        onHide={() => {
          if (!deleting) {
            setShowDeleteModal(false);
            setDeleteItem(null);
            setDeleteError("");
          }
        }}
        centered
        size="sm"
        className="budget-modal"
      >

        <Modal.Body className="budget-delete-body">

          {deleteError && (
            <Alert variant="danger" className="budget-alert">
              {deleteError}
            </Alert>
          )}

          <div className="budget-delete-icon">
            <FaExclamationTriangle />
          </div>

          <h5>Delete Allocation?</h5>

          <p>
            Are you sure you want to delete this{" "}
            {deleteItem?.deleteType === "physical" ? "physical" : "financial"}{" "}
            allotment record? This action cannot be undone.
          </p>

          <div className="d-flex justify-content-center gap-2">

            <Button
              variant="light"
              size="sm"
              onClick={() => {
                setShowDeleteModal(false);
                setDeleteItem(null);
                setDeleteError("");
              }}
              disabled={deleting}
            >
              Cancel
            </Button>

            <Button
              variant="danger"
              size="sm"
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting ? (
                <Spinner size="sm" />
              ) : (
                <>
                  <FaTrash className="me-1" />
                  Delete
                </>
              )}
            </Button>

          </div>

        </Modal.Body>

      </Modal>

    </div>
  );
};

export default BudgetScheme;
