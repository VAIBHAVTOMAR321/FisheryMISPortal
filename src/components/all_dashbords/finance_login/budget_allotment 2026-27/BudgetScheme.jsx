
import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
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
import { apiUrl, getCurrentFinancialYear } from "../../../../api";

import "./BudgetScheme.css";

const SCHEMES_API = apiUrl("schemes/");
const COMPONENTS_API = apiUrl("components/");
const FINANCIAL_API = apiUrl("scheme-financial-allotment/");
const PHYSICAL_API = apiUrl("component-physical-allotment/");

const currentFinancialYear = getCurrentFinancialYear();

const getFinancialYearValue = (value) => {
  const financialYear = String(value ?? "").trim();
  return financialYear || "Unassigned";
};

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
    minimumFractionDigits: 0,
    maximumFractionDigits: 5,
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
  const [financialYearFilter, setFinancialYearFilter] = useState(
    currentFinancialYear
  );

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
  const [physicalEntries, setPhysicalEntries] = useState([]);
  const [physicalBillDate, setPhysicalBillDate] = useState("");
  const [physicalSaving, setPhysicalSaving] = useState(false);
  const [physicalError, setPhysicalError] = useState("");
  const physicalEntryKeyRef = useRef(0);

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

  const financialYearOptions = useMemo(
    () =>
      [
        ...new Set([
          "All",
          currentFinancialYear,
          ...schemes.map((scheme) =>
            getFinancialYearValue(scheme.financial_year)
          ),
        ]),
      ].sort((first, second) => {
        if (first === "All") return -1;
        if (second === "All") return 1;
        if (first === currentFinancialYear) return -1;
        if (second === currentFinancialYear) return 1;
        return first.localeCompare(second);
      }),
    [schemes]
  );

  const sessionSchemes = useMemo(
    () =>
      schemes.filter(
        (scheme) =>
          financialYearFilter === "All" ||
          getFinancialYearValue(scheme.financial_year) === financialYearFilter
      ),
    [schemes, financialYearFilter]
  );

  const sessionSchemeIds = useMemo(
    () => new Set(sessionSchemes.map((scheme) => scheme.scheme_id)),
    [sessionSchemes]
  );

  const sessionComponents = useMemo(
    () =>
      components.filter((component) =>
        sessionSchemeIds.has(getComponentSchemeId(component))
      ),
    [components, sessionSchemeIds]
  );

  const sessionComponentIds = useMemo(
    () => new Set(sessionComponents.map((component) => component.component_id)),
    [sessionComponents]
  );

  const totalFinancial = useMemo(
    () =>
      financialAllotments.reduce(
        (total, item) =>
          sessionSchemeIds.has(getSchemeId(item.scheme))
            ? total + Number(item.amount || 0)
            : total,
        0
      ),
    [financialAllotments, sessionSchemeIds]
  );

  const totalPhysical = useMemo(
    () =>
      physicalAllotments.reduce(
        (total, item) =>
          sessionComponentIds.has(getPhysicalComponentId(item))
            ? total + Number(item.target || 0)
            : total,
        0
      ),
    [physicalAllotments, sessionComponentIds]
  );

  const activeSchemes = sessionSchemes.filter((item) =>
    isActive(item.scheme_is_active)
  ).length;

  const activeComponents = sessionComponents.filter((item) =>
    isActive(item.comp_is_active)
  ).length;

  // ------------------------------------
  // FILTERED SCHEMES
  // ------------------------------------

  const filteredSchemes = useMemo(() => {
    return sessionSchemes.filter((scheme) => {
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
  }, [sessionSchemes, search, typeFilter, statusFilter]);

  const schemeTypes = useMemo(
    () => [
      ...new Set(
        sessionSchemes.map((item) => item.scheme_type).filter(Boolean)
      ),
    ],
    [sessionSchemes]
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
          FINANCIAL_API,
          {
            method: "PUT",
            body: JSON.stringify({ id: editingAllotment.id, ...payload }),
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
    const schemeComponents = getSchemeComponents(scheme.scheme_id);
    const dateRecords = allotment
      ? getSchemePhysicalAllotments(scheme.scheme_id).filter(
          (item) => item.bill_date?.slice(0, 10) === billDate
        )
      : [];
    const initialEntries = schemeComponents.flatMap((component) => {
      const recordsForComponent = dateRecords.filter(
        (item) =>
          getPhysicalComponentId(item) === component.component_id
      );

      if (recordsForComponent.length > 0) {
        return recordsForComponent.map((record) => ({
          key: `physical-entry-${++physicalEntryKeyRef.current}`,
          component_id: component.component_id,
          target: String(record.target ?? ""),
          originalTarget: String(record.target ?? ""),
          allotmentId: record.id,
          forceCreate: false,
        }));
      }

      const latestRecord = allotment
        ? null
        : getComponentPhysicalRecord(component.component_id);
      const target = String(latestRecord?.target ?? "");

      return [{
        key: `physical-entry-${++physicalEntryKeyRef.current}`,
        component_id: component.component_id,
        target,
        originalTarget: target,
        allotmentId: null,
        forceCreate: false,
      }];
    });

    setSelectedScheme(scheme);
    setEditingPhysicalAllotment(allotment);
    setPhysicalEntries(initialEntries);
    setPhysicalBillDate(billDate);
    setPhysicalError("");
    setShowPhysicalHistory(false);
    setShowPhysicalModal(true);
  };

  const closePhysicalModal = () => {
    setShowPhysicalModal(false);
    setSelectedScheme(null);
    setEditingPhysicalAllotment(null);
    setPhysicalEntries([]);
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

  const addPhysicalEntry = (componentId) => {
    const newEntry = {
      key: `physical-entry-${++physicalEntryKeyRef.current}`,
      component_id: componentId,
      target: "",
      originalTarget: "",
      allotmentId: null,
      forceCreate: true,
    };

    setPhysicalEntries((prev) => {
      const insertAfter = prev.reduce(
        (lastIndex, entry, index) =>
          entry.component_id === componentId ? index : lastIndex,
        -1
      );
      const next = [...prev];
      next.splice(insertAfter + 1, 0, newEntry);
      return next;
    });
  };

  const removePhysicalEntry = (entryKey) => {
    setPhysicalEntries((prev) =>
      prev.filter((entry) => entry.key !== entryKey)
    );
  };

  const handlePhysicalTargetChange = (entryKey, value) => {
    setPhysicalEntries((prev) =>
      prev.map((entry) =>
        entry.key === entryKey ? { ...entry, target: value } : entry
      )
    );
  };

  const handlePhysicalSubmit = async (e) => {
    e.preventDefault();

    if (!selectedScheme) return;

    if (!physicalBillDate) {
      setPhysicalError("Please select bill date.");
      return;
    }

    const schemeComponents = getSchemeComponents(selectedScheme.scheme_id);
    const changedEntries = physicalEntries.filter((entry) => {
      const component = schemeComponents.find(
        (item) => item.component_id === entry.component_id
      );
      if (!component || !isActive(component.comp_is_active)) return false;

      if (entry.target === "" || entry.originalTarget === "") {
        return entry.target !== entry.originalTarget;
      }

      return Number(entry.target) !== Number(entry.originalTarget);
    });

    if (changedEntries.length === 0) {
      setPhysicalError("Change at least one component target before saving.");
      return;
    }

    const invalidTarget = changedEntries.some((entry) => {
      const target = entry.target;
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
        changedEntries.map((entry) => {
          const existingRecord = entry.allotmentId
            ? physicalAllotments.find(
                (item) => item.id === entry.allotmentId
              )
            : entry.forceCreate
            ? null
            : getComponentPhysicalRecord(
                entry.component_id,
                physicalBillDate
              );
          const payload = {
            component_id: entry.component_id,
            target: entry.target,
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
        const savedLabel = savedCount === 1 ? "entry" : "entries";
        const failureLabel = failures.length === 1 ? "entry" : "entries";
        const message = savedCount > 0
          ? `${savedCount} ${savedLabel} saved, but ${failures.length} ${failureLabel} failed: ${failureMessage}`
          : failureMessage;

        if (savedCount > 0) {
          setError(message);
          closePhysicalModal();
        } else {
          setPhysicalError(message);
        }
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
                  <h3>{sessionSchemes.length}</h3>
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
                  <h3>{sessionComponents.length}</h3>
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

                <Form.Select
                  className="budget-filter-select"
                  aria-label="Filter schemes by financial year"
                  value={financialYearFilter}
                  onChange={(e) => setFinancialYearFilter(e.target.value)}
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
                      <th>Financial Year</th>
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
                      <th className="text-center">Edit Budget</th>
                    </tr>
                  </thead>

                  <tbody>

                    {filteredSchemes.length === 0 ? (

                      <tr>
                        <td colSpan="9" className="text-center py-5">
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

                            <td>
                              <span className="budget-type-label">
                                {getFinancialYearValue(scheme.financial_year)}
                              </span>
                            </td>

                            <td className="text-end">

                              <span className="budget-number financial-number">
                                {formatAmount(financialTotal)}
                              </span>

                            </td>

                            <td className="text-end">

                              <span className="budget-number physical-number">
                                {physicalTotal.toLocaleString("en-IN", {
                                  maximumFractionDigits: 5,
                                })}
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
                                  title="Edit financial budget"
                                >
                                  <FaEdit />
                                  Edit Fin Budget
                                </Button>

                                <Button
                                  className="budget-history-btn budget-physical-history-btn"
                                  size="sm"
                                  disabled={!active}
                                  onClick={() => openPhysicalHistory(scheme)}
                                  title="Edit physical budget"
                                >
                                  <FaEdit />
                                  Edit Physical Budget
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
                  <strong>{sessionSchemes.length}</strong> schemes for{" "}
                  <strong>
                    {financialYearFilter === "All"
                      ? "all sessions"
                      : financialYearFilter}
                  </strong>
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
              {selectedScheme?.scheme_name} |{" "}
              {getFinancialYearValue(selectedScheme?.financial_year)}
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
                       min="0.00001"
                       step="0.00001"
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
              {selectedScheme?.scheme_name} |{" "}
              {getFinancialYearValue(selectedScheme?.financial_year)}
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
                <h6>Component-wise Physical Allocations</h6>
                <p>
                  Use + to add another entry for a component. Only changed
                  entries will be saved with the selected bill date.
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
                    <th width="40%">Component Name</th>
                    <th width="25%">Target</th>
                    <th width="12%">Unit</th>
                    <th width="16%">Entries</th>
                  </tr>
                </thead>
                <tbody>
                  {physicalEntries.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="text-center py-5">
                        <FaLayerGroup className="budget-empty-icon" />
                        <p className="text-muted mt-2 mb-0">
                          No components are available for this scheme.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    physicalEntries.map((entry, index) => {
                      const component = getSchemeComponents(
                        selectedScheme?.scheme_id
                      ).find(
                        (item) => item.component_id === entry.component_id
                      );
                      if (!component) return null;

                        const componentActive = isActive(
                          component.comp_is_active
                        );

                        return (
                          <tr
                            key={entry.key}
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
                                  {entry.allotmentId
                                    ? ` · Record #${entry.allotmentId}`
                                    : entry.forceCreate
                                    ? " · Additional entry"
                                    : ""}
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
                                value={entry.target}
                                disabled={!componentActive}
                                onChange={(e) =>
                                  handlePhysicalTargetChange(
                                    entry.key,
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
                            <td>
                              <div className="physical-entry-actions">
                                <Button
                                  type="button"
                                  className="physical-add-entry-btn"
                                  title={`Add another entry for ${component.component_name}`}
                                  aria-label={`Add another entry for ${component.component_name}`}
                                  disabled={!componentActive || physicalSaving}
                                  onClick={() =>
                                    addPhysicalEntry(component.component_id)
                                  }
                                >
                                  <FaPlus />
                                </Button>
                                {entry.forceCreate && (
                                  <Button
                                    type="button"
                                    className="physical-remove-entry-btn"
                                    title="Remove additional entry"
                                    aria-label="Remove additional entry"
                                    disabled={physicalSaving}
                                    onClick={() =>
                                      removePhysicalEntry(entry.key)
                                    }
                                  >
                                    <FaTimes />
                                  </Button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                    })
                  )}
                </tbody>
              </Table>
            </div>

            <div className="physical-total-panel">
                  <div>
                    <span>Current Physical Target Total</span>
                    <small>Sum of active entries in this modal</small>
                  </div>
                  <strong>
                    {physicalEntries
                      .reduce((sum, entry) => {
                        const component = getSchemeComponents(
                          selectedScheme?.scheme_id
                        ).find(
                          (item) =>
                            item.component_id === entry.component_id
                        );
                        return component && isActive(component.comp_is_active)
                          ? sum + Number(entry.target || 0)
                          : sum;
                      }, 0)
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
              {selectedScheme?.scheme_name} |{" "}
              {getFinancialYearValue(selectedScheme?.financial_year)}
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
              {selectedScheme?.scheme_name} |{" "}
              {getFinancialYearValue(selectedScheme?.financial_year)}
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
