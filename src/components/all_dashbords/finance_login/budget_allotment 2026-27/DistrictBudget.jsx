import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Accordion,
  Alert,
  Badge,
  Button,
  Card,
  Col,
  Container,
  Form,
  InputGroup,
  Row,
  Spinner,
  Table,
} from "react-bootstrap";
import {
  FaArrowLeft,
  FaBullseye,
  FaEdit,
  FaEye,
  FaFileInvoiceDollar,
  FaLandmark,
  FaMapMarkedAlt,
  FaPlus,
  FaSave,
  FaSearch,
  FaTrash,
} from "react-icons/fa";

import FinanceHeader from "../FinanceHeader";
import FinanceLeftNav from "../FinanceLeftNav";
import { useAuth } from "../../../../context/AuthContext";
import {
  apiUrl,
  getCurrentFinancialYear,
} from "../../../../api";
import "./DistrictBudget.css";

const SCHEMES_API = apiUrl("schemes/");
const COMPONENTS_API = apiUrl("components/");
const DISTRICTS_API = apiUrl("district-list/");
const DISTRICT_ALLOTMENTS_API = apiUrl("component-district-allotment/");
const SCHEME_FINANCIAL_API = apiUrl("scheme-financial-allotment/");
const COMPONENT_PHYSICAL_API = apiUrl("component-physical-allotment/");
const CURRENT_FINANCIAL_YEAR = getCurrentFinancialYear();

const getArray = (value) => {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.results)) return value.results;
  if (Array.isArray(value?.data)) return value.data;
  if (Array.isArray(value?.districts)) return value.districts;
  if (Array.isArray(value?.schemes)) return value.schemes;
  if (Array.isArray(value?.components)) return value.components;
  if (Array.isArray(value?.allotments)) return value.allotments;
  return [];
};

const referenceId = (value) => {
  if (value && typeof value === "object") {
    return value.scheme_id || value.component_id || value.id || "";
  }
  return value || "";
};

const districtName = (district) =>
  typeof district === "object" ? district?.district || "" : district || "";

const getErrorMessage = (data, fallback) => {
  const message =
    data?.message ||
    data?.detail ||
    data?.error ||
    data?.non_field_errors ||
    fallback;

  return typeof message === "string" ? message : JSON.stringify(message);
};

const financialYearValue = (value) => {
  const normalized = String(value ?? "").trim();
  return normalized || "Unassigned";
};

const newEntry = (componentId, item = null) => ({
  rowId: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
  component_id: componentId,
  allocation_id: item?.id || null,
  physical: String(item?.allot_physical_target ?? ""),
  financial: item
    ? String(item?.allot_financial_target ?? "")
    : "",
  initialPhysical: String(item?.allot_physical_target ?? ""),
  initialFinancial: item
    ? String(item?.allot_financial_target ?? "")
    : "",
});

const DistrictBudget = () => {
  const { authenticatedFetch } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);

  const [districts, setDistricts] = useState([]);
  const [schemes, setSchemes] = useState([]);
  const [components, setComponents] = useState([]);
  const [districtAllotments, setDistrictAllotments] = useState([]);
  const [schemeFinancialAllotments, setSchemeFinancialAllotments] = useState([]);
  const [componentPhysicalAllotments, setComponentPhysicalAllotments] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [financialYearFilter, setFinancialYearFilter] = useState(
    CURRENT_FINANCIAL_YEAR
  );
  const [districtSearch, setDistrictSearch] = useState("");
  const [view, setView] = useState("overview");
  const [returnView, setReturnView] = useState("overview");
  const [selectedDistrict, setSelectedDistrict] = useState("");
  const [selectedSchemeId, setSelectedSchemeId] = useState("");
  const [entries, setEntries] = useState([]);
  const [editingAllocation, setEditingAllocation] = useState(null);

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

  const toggleSidebar = () => setSidebarOpen((previous) => !previous);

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
        getErrorMessage(data, `Request failed (${response.status}).`)
      );
    }

    return data;
  }, [authenticatedFetch]);

  const loadData = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true);
    else setRefreshing(true);

    setError("");

    try {
      const results = await Promise.allSettled([
        requestApi(DISTRICTS_API),
        requestApi(SCHEMES_API),
        requestApi(COMPONENTS_API),
        requestApi(DISTRICT_ALLOTMENTS_API),
        requestApi(SCHEME_FINANCIAL_API),
        requestApi(COMPONENT_PHYSICAL_API),
      ]);

      const requiredIndexes = [0, 1, 2, 3];
      const failedRequired = requiredIndexes.find(
        (index) => results[index].status === "rejected"
      );
      if (failedRequired !== undefined) {
        throw results[failedRequired].reason;
      }

      const loaded = {
        districts: getArray(results[0].value),
        schemes: getArray(results[1].value),
        components: getArray(results[2].value),
        allocations: getArray(results[3].value),
        financial: results[4].status === "fulfilled"
          ? getArray(results[4].value)
          : [],
        physical: results[5].status === "fulfilled"
          ? getArray(results[5].value)
          : [],
      };

      setDistricts(loaded.districts);
      setSchemes(loaded.schemes);
      setComponents(loaded.components);
      setDistrictAllotments(loaded.allocations);
      setSchemeFinancialAllotments(loaded.financial);
      setComponentPhysicalAllotments(loaded.physical);

      const optionalFailures = results
        .slice(4)
        .filter((result) => result.status === "rejected");
      if (optionalFailures.length > 0) {
        setNotice(
          "Some scheme or component budget totals could not be loaded. District allocations remain available."
        );
      } else {
        setNotice("");
      }

      return loaded;
    } catch (loadError) {
      setError(loadError.message || "Unable to load district budgets.");
      return null;
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [requestApi]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const financialYearOptions = useMemo(
    () =>
      [
        ...new Set([
          "All",
          CURRENT_FINANCIAL_YEAR,
          ...schemes.map((scheme) =>
            financialYearValue(scheme.financial_year)
          ),
        ]),
      ].sort((first, second) => {
        if (first === "All") return -1;
        if (second === "All") return 1;
        if (first === CURRENT_FINANCIAL_YEAR) return -1;
        if (second === CURRENT_FINANCIAL_YEAR) return 1;
        return first.localeCompare(second);
      }),
    [schemes]
  );

  const sessionSchemes = useMemo(
    () =>
      schemes.filter(
        (scheme) =>
          financialYearFilter === "All" ||
          financialYearValue(scheme.financial_year) === financialYearFilter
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
        sessionSchemeIds.has(referenceId(component.scheme_id))
      ),
    [components, sessionSchemeIds]
  );

  const visibleDistrictAllotments = useMemo(
    () =>
      districtAllotments.filter((item) =>
        sessionSchemeIds.has(referenceId(item.scheme_id))
      ),
    [districtAllotments, sessionSchemeIds]
  );

  const currentScheme = useMemo(
    () => sessionSchemes.find((scheme) => scheme.scheme_id === selectedSchemeId),
    [sessionSchemes, selectedSchemeId]
  );

  const currentSchemeComponents = useMemo(
    () =>
      sessionComponents.filter(
        (component) => referenceId(component.scheme_id) === selectedSchemeId
      ),
    [sessionComponents, selectedSchemeId]
  );

  const getComponentName = (componentId) =>
    components.find((component) => component.component_id === componentId)
      ?.component_name || componentId || "Unknown component";

  const getSchemeName = (schemeId) =>
    schemes.find((scheme) => scheme.scheme_id === schemeId)?.scheme_name ||
    schemeId ||
    "Unknown scheme";

  const getSchemeFinancialTotal = (schemeId) =>
    schemeFinancialAllotments.reduce(
      (total, item) =>
        referenceId(item.scheme ?? item.scheme_id) === schemeId
          ? total + Number(item.amount || 0)
          : total,
      0
    );

  const getSchemeDistrictFinancialTotal = (schemeId) =>
    visibleDistrictAllotments.reduce(
      (total, item) =>
        referenceId(item.scheme_id) === schemeId
          ? total + Number(item.allot_financial_target || 0)
          : total,
      0
    );

  const getComponentPhysicalTotal = (componentId) =>
    componentPhysicalAllotments.reduce(
      (total, item) =>
        referenceId(item.component_id) === componentId
          ? total + Number(item.target || 0)
          : total,
      0
    );

  const getComponentDistrictPhysicalTotal = (componentId) =>
    visibleDistrictAllotments.reduce(
      (total, item) =>
        referenceId(item.component_id) === componentId
          ? total + Number(item.allot_physical_target || 0)
          : total,
      0
    );

  const formatNumber = (value, fractionDigits = 2) =>
    Number(value || 0).toLocaleString("en-IN", {
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    });

  const formatRupees = (amount) => `₹ ${formatNumber(amount)}`;

  const districtSummaries = useMemo(() => {
    const summaryMap = new Map();
    districts.forEach((district) => {
      const name = districtName(district);
      if (name) {
        summaryMap.set(name, { name, financial: 0, physical: 0, allocations: 0 });
      }
    });

    visibleDistrictAllotments.forEach((item) => {
      const name = districtName(item.district);
      if (!name) return;
      if (!summaryMap.has(name)) {
        summaryMap.set(name, { name, financial: 0, physical: 0, allocations: 0 });
      }
      const summary = summaryMap.get(name);
      summary.financial += Number(item.allot_financial_target || 0);
      summary.physical += Number(item.allot_physical_target || 0);
      summary.allocations += 1;
    });

    return [...summaryMap.values()].sort((first, second) =>
      first.name.localeCompare(second.name)
    );
  }, [districts, visibleDistrictAllotments]);

  const filteredDistrictSummaries = useMemo(() => {
    const search = districtSearch.trim().toLowerCase();
    return districtSummaries.filter((district) =>
      district.name.toLowerCase().includes(search)
    );
  }, [districtSummaries, districtSearch]);

  const totalDistrictFinancial = visibleDistrictAllotments.reduce(
    (total, item) => total + Number(item.allot_financial_target || 0),
    0
  );
  const totalDistrictPhysical = visibleDistrictAllotments.reduce(
    (total, item) => total + Number(item.allot_physical_target || 0),
    0
  );
  const schemesWithAllotments = new Set(
    visibleDistrictAllotments.map((item) => referenceId(item.scheme_id))
  ).size;

  const getDistrictAllocations = (district) =>
    visibleDistrictAllotments.filter(
      (item) => districtName(item.district) === district
    );

  const buildEntries = (
    district,
    schemeId,
    allocationRecords = districtAllotments
  ) => {
    const schemeComponents = components.filter(
      (component) =>
        referenceId(component.scheme_id) === schemeId &&
        sessionSchemeIds.has(schemeId)
    );

    return schemeComponents.flatMap((component) => {
      const existing = allocationRecords.filter(
        (item) =>
          districtName(item.district) === district &&
          referenceId(item.scheme_id) === schemeId &&
          referenceId(item.component_id) === component.component_id
      );

      return existing.length > 0
        ? existing.map((item) => newEntry(component.component_id, item))
        : [newEntry(component.component_id)];
    });
  };

  const openDistrictDetails = (district) => {
    setSelectedDistrict(district);
    setReturnView("overview");
    setView("details");
    setError("");
  };

  const openAllocationForm = (district = "", allocation = null) => {
    setReturnView(view);
    setSelectedDistrict(district);
    setEditingAllocation(allocation);
    if (allocation) {
      const schemeId = referenceId(allocation.scheme_id);
      setSelectedSchemeId(schemeId);
      setEntries([newEntry(referenceId(allocation.component_id), allocation)]);
    } else {
      setSelectedSchemeId("");
      setEntries([]);
    }
    setView("allocate");
    setError("");
  };

  const handleDistrictSelection = (value) => {
    setSelectedDistrict(value);
    setEditingAllocation(null);
    setEntries(selectedSchemeId ? buildEntries(value, selectedSchemeId) : []);
  };

  const handleSchemeSelection = (value) => {
    setSelectedSchemeId(value);
    setEditingAllocation(null);
    setEntries(
      value && selectedDistrict ? buildEntries(selectedDistrict, value) : []
    );
  };

  const addEntry = (componentId) => {
    setEntries((previous) => {
      const row = newEntry(componentId);
      const lastIndex = previous.reduce(
        (index, entry, entryIndex) =>
          entry.component_id === componentId ? entryIndex : index,
        -1
      );
      const next = [...previous];
      next.splice(lastIndex + 1, 0, row);
      return next;
    });
  };

  const removeEntry = (rowId) => {
    setEntries((previous) =>
      previous.filter((entry) => entry.rowId !== rowId)
    );
  };

  const updateEntry = (rowId, field, value) => {
    setEntries((previous) =>
      previous.map((entry) => {
        if (entry.rowId !== rowId) return entry;
        if (field !== "financial") return { ...entry, [field]: value };
        if (value === "") return { ...entry, financial: value };

        const numeric = Number(value);
        if (!Number.isFinite(numeric) || numeric < 0) {
          return { ...entry, financial: value };
        }

        if (!hasSchemeFinancialData) return { ...entry, financial: value };

        const currentEntry = previous.find((item) => item.rowId === rowId);
        const initialFinancial = Math.max(
          0,
          Number(currentEntry?.initialFinancial) || 0
        );
        const otherDeltas = previous
          .filter((item) => item.rowId !== rowId)
          .reduce(
            (total, item) =>
              total +
              Math.max(0, Number(item.financial) || 0) -
              Math.max(0, Number(item.initialFinancial) || 0),
            0
          );
        const othersFinancialTotal =
          districtSchemeFinancialTotal - initialFinancial + otherDeltas;
        const limit = Math.max(
          0,
          maxDistrictFinancialTotal - othersFinancialTotal
        );

        return {
          ...entry,
          financial: String(Math.min(numeric, limit)),
        };
      })
    );
  };

  const goBack = () => {
    setError("");
    if (view === "allocate") {
      if (editingAllocation || selectedDistrict) {
        setView("details");
        setEditingAllocation(null);
        if (editingAllocation) setEntries([]);
        return;
      }
      setView(returnView);
      setEditingAllocation(null);
      return;
    }
    if (view === "details") {
      setView("overview");
      setEditingAllocation(null);
      return;
    }
    setView(returnView);
    setEditingAllocation(null);
  };

  const submitAllocations = async (event) => {
    event.preventDefault();
    setError("");

    if (!selectedDistrict || !selectedSchemeId) {
      setError("Select both a district and a scheme.");
      return;
    }

    const changedEntries = entries.filter((entry) => {
      const physicalChanged =
        String(entry.physical) !== String(entry.initialPhysical);
      const financialChanged =
        String(entry.financial) !== String(entry.initialFinancial);
      return physicalChanged || financialChanged;
    });

    if (changedEntries.length === 0) {
      setError("Enter or change at least one component allocation.");
      return;
    }

    const invalidEntry = changedEntries.find((entry) => {
      const physical = Number(entry.physical || 0);
      const financial = Number(entry.financial || 0);
      return (
        !Number.isFinite(physical) ||
        physical < 0 ||
        !Number.isFinite(financial) ||
        financial < 0
      );
    });

    if (invalidEntry) {
      setError("Physical and financial values must be valid non-negative numbers.");
      return;
    }

    if (
      hasSchemeFinancialData &&
      projectedDistrictFinancialTotal + otherDistrictsFinancialTotal >
        selectedSchemeFinancialTotal + 0.005
    ) {
      const remaining = Math.max(
        0,
        selectedSchemeFinancialTotal -
          otherDistrictsFinancialTotal -
          projectedDistrictFinancialTotal
      );
      setError(
        `The total financial allocation for ${selectedDistrict} and this scheme (${formatRupees(
          projectedDistrictFinancialTotal + otherDistrictsFinancialTotal
        )}) exceeds the scheme financial allocation (${formatRupees(
          selectedSchemeFinancialTotal
        )}). Remaining available: ${formatRupees(remaining)}.`
      );
      return;
    }

    setSaving(true);
    let savedCount = 0;
    const failures = [];

    for (const entry of changedEntries) {
      const payload = {
        scheme_id: selectedSchemeId,
        component_id: entry.component_id,
        district: selectedDistrict,
        allot_physical_target: String(Number(entry.physical || 0)),
        allot_financial_target: Number(entry.financial || 0).toFixed(2),
      };

      try {
        await requestApi(DISTRICT_ALLOTMENTS_API, {
          method: entry.allocation_id ? "PUT" : "POST",
          body: JSON.stringify(
            entry.allocation_id
              ? { id: entry.allocation_id, ...payload }
              : payload
          ),
        });
        savedCount += 1;
      } catch (saveError) {
        failures.push(
          `${getComponentName(entry.component_id)}: ${saveError.message}`
        );
      }
    }

    setSaving(false);
    const refreshedData = await loadData(false);

    if (failures.length > 0) {
      setError(
        `${savedCount} of ${changedEntries.length} entries saved. ${failures.join(" ")}`
      );
      setEntries(
        buildEntries(
          selectedDistrict,
          selectedSchemeId,
          refreshedData?.allocations || districtAllotments
        )
      );
      setEditingAllocation(null);
      return;
    }

    setNotice(
      `${savedCount} component allocation${savedCount === 1 ? "" : "s"} saved successfully.`
    );
    if (editingAllocation) {
      setView("details");
      setEditingAllocation(null);
    } else {
      setEntries(
        buildEntries(
          selectedDistrict,
          selectedSchemeId,
          refreshedData?.allocations || districtAllotments
        )
      );
    }
  };

  const deleteAllocation = async (allocation) => {
    if (
      !window.confirm(
        `Delete the allocation for ${getComponentName(
          referenceId(allocation.component_id)
        )} in ${districtName(allocation.district)}?`
      )
    ) {
      return;
    }

    setSaving(true);
    setError("");
    try {
      await requestApi(DISTRICT_ALLOTMENTS_API, {
        method: "DELETE",
        body: JSON.stringify({ allocation_ids: [allocation.id] }),
      });
      await loadData(false);
      setNotice("District allocation deleted.");
    } catch (deleteError) {
      setError(deleteError.message || "Unable to delete allocation.");
    } finally {
      setSaving(false);
    }
  };

  const selectedDistrictSummary = districtSummaries.find(
    (district) => district.name === selectedDistrict
  );

  const selectedDistrictAllocations = getDistrictAllocations(selectedDistrict);
  const selectedDistrictSchemeGroups = useMemo(() => {
    const groups = new Map();

    visibleDistrictAllotments.forEach((item) => {
      if (districtName(item.district) !== selectedDistrict) return;

      const schemeId = referenceId(item.scheme_id);
      const key = String(schemeId || "unknown");
      if (!groups.has(key)) {
        groups.set(key, {
          key,
          name: String(getSchemeName(schemeId)),
          allocations: [],
          financial: 0,
        });
      }

      const group = groups.get(key);
      group.allocations.push(item);
      group.financial += Number(item.allot_financial_target || 0);
    });

    return [...groups.values()].sort((first, second) =>
      first.name.localeCompare(second.name)
    );
  }, [visibleDistrictAllotments, selectedDistrict, schemes]);
  const selectedSchemeFinancialTotal = currentScheme
    ? getSchemeFinancialTotal(selectedSchemeId)
    : 0;
  const selectedSchemeDistrictFinancialTotal = currentScheme
    ? getSchemeDistrictFinancialTotal(selectedSchemeId)
    : 0;

  const schemeFinancialRecords = useMemo(
    () =>
      selectedSchemeId
        ? schemeFinancialAllotments.filter(
            (item) => referenceId(item.scheme ?? item.scheme_id) === selectedSchemeId
          )
        : [],
    [schemeFinancialAllotments, selectedSchemeId]
  );

  const hasSchemeFinancialData = schemeFinancialRecords.length > 0;

  const districtSchemeFinancialTotal =
    selectedDistrict && selectedSchemeId
      ? visibleDistrictAllotments.reduce(
          (total, item) =>
            districtName(item.district) === selectedDistrict &&
            referenceId(item.scheme_id) === selectedSchemeId
              ? total + Number(item.allot_financial_target || 0)
              : total,
          0
        )
      : 0;

  const otherDistrictsFinancialTotal =
    selectedSchemeDistrictFinancialTotal - districtSchemeFinancialTotal;

  const maxDistrictFinancialTotal = Math.max(
    0,
    selectedSchemeFinancialTotal - otherDistrictsFinancialTotal
  );

  const entriesFinancialDelta = entries.reduce(
    (total, entry) =>
      total +
      Math.max(0, Number(entry.financial) || 0) -
      Math.max(0, Number(entry.initialFinancial) || 0),
    0
  );

  const projectedDistrictFinancialTotal =
    districtSchemeFinancialTotal + entriesFinancialDelta;

  const projectedSchemeDistrictFinancialTotal =
    selectedSchemeDistrictFinancialTotal + entriesFinancialDelta;

  const projectedSchemeFinancialAvailable = Math.max(
    0,
    selectedSchemeFinancialTotal - projectedSchemeDistrictFinancialTotal
  );

  const projectedSchemeFinancialOverallocated = Math.max(
    0,
    projectedSchemeDistrictFinancialTotal - selectedSchemeFinancialTotal
  );

  const getFinancialLimit = (entry) => {
    if (!hasSchemeFinancialData) return Infinity;

    const initialFinancial = Math.max(0, Number(entry.initialFinancial) || 0);
    const otherDeltas = entries
      .filter((item) => item.rowId !== entry.rowId)
      .reduce(
        (total, item) =>
          total +
          Math.max(0, Number(item.financial) || 0) -
          Math.max(0, Number(item.initialFinancial) || 0),
        0
      );

    const othersFinancialTotal =
      districtSchemeFinancialTotal - initialFinancial + otherDeltas;

    return Math.max(0, maxDistrictFinancialTotal - othersFinancialTotal);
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
        <Container fluid className="dashboard-box mt-3 district-budget-shell">
          <div className="district-budget-page">
            {view === "overview" && (
              <header className="district-budget-hero">
                <div className="district-hero-mark">
                  <FaMapMarkedAlt />
                </div>
                <div className="district-hero-copy">
                  <span>FINANCE MANAGEMENT · DISTRICT ALLOTMENTS</span>
                  <h1>District Component Allocation</h1>
                  <p>
                    Allocate and track scheme budgets across Uttarakhand districts.
                  </p>
                </div>
                <div className="district-hero-session">
                  <small>FINANCIAL SESSION</small>
                  <strong>
                    {financialYearFilter === "All"
                      ? "All sessions"
                      : financialYearFilter}
                  </strong>
                </div>
              </header>
            )}

            {error && (
              <Alert
                variant="danger"
                dismissible
                onClose={() => setError("")}
                className="district-budget-alert"
              >
                {error}
              </Alert>
            )}
            {notice && (
              <Alert
                variant="success"
                dismissible
                onClose={() => setNotice("")}
                className="district-budget-alert"
              >
                {notice}
              </Alert>
            )}

            {view === "overview" && (
              <>
                <div className="district-budget-toolbar">
                  <div>
                    <h2>District Budget Register</h2>
                    <p>
                      Review district allocations or create component-wise
                      allotments.
                    </p>
                  </div>
                  <div className="district-toolbar-actions">
                    <Form.Select
                      aria-label="Filter by financial session"
                      value={financialYearFilter}
                      onChange={(event) =>
                        setFinancialYearFilter(event.target.value)
                      }
                    >
                      {financialYearOptions.map((year) => (
                        <option key={year} value={year}>
                          {year === "All"
                            ? "All sessions"
                            : year === "Unassigned"
                            ? "Unassigned"
                            : `Session ${year}`}
                        </option>
                      ))}
                    </Form.Select>
                    <Button
                      className="district-primary-btn"
                      onClick={() => openAllocationForm()}
                    >
                      <FaPlus /> Allot Budget to District
                    </Button>
                  </div>
                </div>

                <Row className="g-3 district-summary-row">
                  <Col sm={6} xl={3}>
                    <Card className="district-summary-card">
                      <div className="district-summary-icon districts-icon">
                        <FaLandmark />
                      </div>
                      <div>
                        <span>Districts</span>
                        <strong>{districts.length}</strong>
                        <small>Available for allocation</small>
                      </div>
                    </Card>
                  </Col>
                  <Col sm={6} xl={3}>
                    <Card className="district-summary-card">
                      <div className="district-summary-icon finance-icon">
                        <FaFileInvoiceDollar />
                      </div>
                      <div>
                        <span>Allotted Financial Budget</span>
                        <strong>{formatRupees(totalDistrictFinancial)}</strong>
                        <small>₹ · selected session</small>
                      </div>
                    </Card>
                  </Col>
                  <Col sm={6} xl={3}>
                    <Card className="district-summary-card">
                      <div className="district-summary-icon scheme-icon">
                        <FaBullseye />
                      </div>
                      <div>
                        <span>Allotted Physical Target</span>
                        <strong>{formatNumber(totalDistrictPhysical)}</strong>
                        <small>Units · selected session</small>
                      </div>
                    </Card>
                  </Col>
                  <Col sm={6} xl={3}>
                    <Card className="district-summary-card">
                      <div className="district-summary-icon scheme-icon">
                        <FaBullseye />
                      </div>
                      <div>
                        <span>Schemes with Allotments</span>
                        <strong>{schemesWithAllotments}</strong>
                        <small>{sessionSchemes.length} schemes in session</small>
                      </div>
                    </Card>
                  </Col>
                </Row>

                <Card className="district-register-card">
                  <div className="district-register-heading">
                    <div>
                      <span className="district-section-kicker">
                        DISTRICT OVERVIEW
                      </span>
                      <h3>Physical and financial allocations by district</h3>
                    </div>
                    <InputGroup className="district-search">
                      <InputGroup.Text><FaSearch /></InputGroup.Text>
                      <Form.Control
                        placeholder="Search district..."
                        value={districtSearch}
                        onChange={(event) =>
                          setDistrictSearch(event.target.value)
                        }
                      />
                    </InputGroup>
                  </div>
                  {loading ? (
                    <div className="district-loading">
                      <Spinner animation="border" />
                      <span>Loading district allocations...</span>
                    </div>
                  ) : (
                    <div className="district-table-wrap">
                      <Table responsive className="district-budget-table mb-0">
                        <thead>
                          <tr>
                            <th className="district-number-col">No.</th>
                            <th>District</th>
                            <th className="text-end">Financial allotted (₹)</th>
                            <th className="text-end">Physical allotted (units)</th>
                            <th className="text-center">Entries</th>
                            <th className="text-center">Component-wise report</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredDistrictSummaries.length === 0 ? (
                            <tr>
                              <td colSpan="6" className="district-empty">
                                No districts match this search.
                              </td>
                            </tr>
                          ) : (
                            filteredDistrictSummaries.map((district, index) => (
                              <tr key={district.name}>
                                <td className="district-number-col">
                                  {String(index + 1).padStart(2, "0")}
                                </td>
                                <td>
                                  <span className="district-name-cell">
                                    <FaMapMarkedAlt />
                                    {district.name}
                                  </span>
                                </td>
                                <td className="text-end district-money">
                                  {formatRupees(district.financial)}
                                </td>
                                <td className="text-end district-physical">
                                  {formatNumber(district.physical)}
                                </td>
                                <td className="text-center">
                                  <Badge className="district-entry-badge">
                                    {district.allocations}
                                  </Badge>
                                </td>
                                <td className="text-center">
                                  <Button
                                    className="district-view-btn"
                                    onClick={() =>
                                      openDistrictDetails(district.name)
                                    }
                                  >
                                    <FaEye /> View details
                                  </Button>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </Table>
                    </div>
                  )}
                  <div className="district-register-footer">
                    <span>
                      Showing {filteredDistrictSummaries.length} of{" "}
                      {districtSummaries.length} districts
                    </span>
                    <Button
                      variant="link"
                      className="district-refresh-btn"
                      disabled={refreshing}
                      onClick={() => loadData(false)}
                    >
                      {refreshing ? <Spinner size="sm" /> : <FaSave />}
                      Refresh records
                    </Button>
                  </div>
                </Card>
              </>
            )}

            {view === "details" && (
              <section className="district-workspace">
                <div className="district-workspace-heading">
                  <Button className="district-back-btn" onClick={goBack}>
                    <FaArrowLeft /> Back to districts
                  </Button>
                  <Button
                    className="district-primary-btn"
                    onClick={() => openAllocationForm(selectedDistrict)}
                  >
                    <FaPlus /> Add allocation
                  </Button>
                </div>
                <div className="district-report-banner">
                  <div className="district-report-mark"><FaMapMarkedAlt /></div>
                  <div>
                    <span>DISTRICT COMPONENT REPORT</span>
                    <h2>{selectedDistrict} Budget Availability</h2>
                    <p>
                      Financial year: {financialYearFilter === "All"
                        ? "All sessions"
                        : financialYearFilter}
                    </p>
                  </div>
                </div>
                <Row className="g-3 district-detail-summary">
                  <Col md={6}>
                    <Card className="district-detail-metric">
                      <span>Financial allotted to district (₹)</span>
                      <strong>{formatRupees(selectedDistrictSummary?.financial)}</strong>
                    </Card>
                  </Col>
                  <Col md={6}>
                    <Card className="district-detail-metric">
                      <span>Component allotment records</span>
                      <strong>{selectedDistrictAllocations.length}</strong>
                    </Card>
                  </Col>
                </Row>
                <Card className="district-report-card">
                  <div className="district-register-heading">
                    <div>
                      <span className="district-section-kicker">
                        ALLOCATION BREAKDOWN
                      </span>
                      <h3>Scheme and component details</h3>
                    </div>
                  </div>
                  {selectedDistrictSchemeGroups.length === 0 ? (
                    <div className="district-empty district-scheme-empty">
                      No budget allocations found for this district and
                      session.
                    </div>
                  ) : (
                    <Accordion className="district-scheme-accordion">
                      {selectedDistrictSchemeGroups.map((scheme) => (
                        <Accordion.Item
                          eventKey={scheme.key}
                          key={scheme.key}
                        >
                          <Accordion.Header>
                            <span className="district-scheme-accordion-title">
                              <strong>{scheme.name}</strong>
                              <Badge className="district-scheme-total">
                                {formatRupees(scheme.financial)}
                              </Badge>
                            </span>
                          </Accordion.Header>
                          <Accordion.Body>
                            <div className="district-table-wrap">
                              <Table
                                responsive
                                className="district-budget-table district-report-table mb-0"
                              >
                                <thead>
                                  <tr>
                                    <th>No.</th>
                                    <th>Component</th>
                                    <th className="text-end">Allotted Budget (₹)</th>
                                    <th className="text-end">Expenditure Budget (₹)</th>
                                    <th className="text-end">Physical Target</th>
                                    <th className="text-end">Achieved Target</th>
                                    <th className="text-center">Actions</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {scheme.allocations.map((item, index) => (
                                    <tr key={item.id || `${scheme.key}-${index}`}>
                                      <td className="district-number-col">
                                        {index + 1}
                                      </td>
                                      <td>
                                        {getComponentName(
                                          referenceId(item.component_id)
                                        )}
                                      </td>
                                      <td className="text-end district-money">
                                        {item.allot_financial_target == null
                                          ? "—"
                                          : `₹ ${item.allot_financial_target}`}
                                      </td>
                                      <td className="text-end district-money">
                                        {item.expenditure_budget == null
                                          ? "—"
                                          : `₹ ${item.expenditure_budget}`}
                                      </td>
                                      <td className="text-end district-physical">
                                        {formatNumber(
                                          item.allot_physical_target,
                                          2
                                        )}
                                      </td>
                                      <td className="text-end district-physical">
                                        {formatNumber(item.achieved_target, 2)}
                                      </td>
                                      <td>
                                        <div className="district-row-actions">
                                          <Button
                                            className="district-row-edit"
                                            title="Edit allocation"
                                            onClick={() =>
                                              openAllocationForm(
                                                selectedDistrict,
                                                item
                                              )
                                            }
                                          >
                                            <FaEdit />
                                          </Button>
                                          <Button
                                            className="district-row-delete"
                                            title="Delete allocation"
                                            disabled={saving}
                                            onClick={() =>
                                              deleteAllocation(item)
                                            }
                                          >
                                            <FaTrash />
                                          </Button>
                                        </div>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </Table>
                            </div>
                          </Accordion.Body>
                        </Accordion.Item>
                      ))}
                    </Accordion>
                  )}
                </Card>
              </section>
            )}

            {view === "allocate" && (
              <section className="district-workspace">
                <div className="district-workspace-heading">
                  <Button className="district-back-btn" onClick={goBack}>
                    <FaArrowLeft /> Back
                  </Button>
                  <Badge className="district-session-badge">
                    {currentScheme
                      ? financialYearValue(currentScheme.financial_year)
                      : financialYearFilter}
                  </Badge>
                </div>

                <Card className="district-allocation-card">
                  <div className="district-allocation-title">
                    <span className="district-section-kicker">
                      DISTRICT BUDGET ENTRY
                    </span>
                    <h2>
                      {editingAllocation ? "Edit allocation" : "Allot budget to district"}
                    </h2>
                    <p>
                      Select a district and session scheme, then enter component
                      targets below.
                    </p>
                  </div>

                  <div className="district-selection-panel">
                    <Form.Group>
                      <Form.Label>Choose district</Form.Label>
                      <Form.Select
                        value={selectedDistrict}
                        disabled={Boolean(editingAllocation)}
                        onChange={(event) =>
                          handleDistrictSelection(event.target.value)
                        }
                      >
                        <option value="">Select a district</option>
                        {districts.map((district) => {
                          const name = districtName(district);
                          return (
                            <option key={district.id || name} value={name}>
                              {name}
                            </option>
                          );
                        })}
                      </Form.Select>
                    </Form.Group>
                    <Form.Group>
                      <Form.Label>Choose scheme</Form.Label>
                      <Form.Select
                        value={selectedSchemeId}
                        disabled={Boolean(editingAllocation)}
                        onChange={(event) =>
                          handleSchemeSelection(event.target.value)
                        }
                      >
                        <option value="">Select a scheme</option>
                        {sessionSchemes.map((scheme) => (
                          <option key={scheme.scheme_id} value={scheme.scheme_id}>
                            {scheme.scheme_name} · {scheme.scheme_id}
                          </option>
                        ))}
                      </Form.Select>
                    </Form.Group>
                  </div>

                  {currentScheme && selectedDistrict && (
                    <>
                      <div className="district-available-strip">
                        <div>
                          <span>Scheme financial allocation</span>
                          <strong>
                            {formatRupees(selectedSchemeFinancialTotal)}
                          </strong>
                          <small>Sum of scheme-financial-allotment amounts</small>
                        </div>
                        <div>
                          <span>Allotted to districts</span>
                          <strong>
                            {formatRupees(projectedSchemeDistrictFinancialTotal)}
                          </strong>
                          <small>Includes current edits</small>
                        </div>
                        <div>
                          <span>Remaining after district allocations</span>
                          <strong>{formatRupees(projectedSchemeFinancialAvailable)}</strong>
                          <small
                            className={
                              projectedSchemeFinancialOverallocated > 0
                                ? "district-available-overallocated"
                                : ""
                            }
                          >
                            {projectedSchemeFinancialOverallocated > 0
                              ? `Over-allocated by ${formatRupees(
                                  projectedSchemeFinancialOverallocated
                                )}`
                              : "Scheme total minus allotments incl. current edits"}
                          </small>
                        </div>
                        <div>
                          <span>District</span>
                          <strong>{selectedDistrict}</strong>
                        </div>
                      </div>

                      {currentSchemeComponents.length === 0 ? (
                        <Alert variant="warning" className="mt-4">
                          No components are linked to this scheme.
                        </Alert>
                      ) : (
                        <Form onSubmit={submitAllocations}>
                          <div className="district-entry-table-wrap">
                            <Table responsive className="district-entry-table mb-0">
                              <thead>
                                <tr>
                                  <th>No.</th>
                                  <th>Scheme component</th>
                                  <th>Unit</th>
                                  <th>Allot financial target (₹)</th>
                                  <th className="text-end">Available physical target</th>
                                  <th>Allot physical target</th>
                                  <th className="text-center">Add row</th>
                                </tr>
                              </thead>
                              <tbody>
                                {entries.map((entry, index) => {
                                  const component = currentSchemeComponents.find(
                                    (item) => item.component_id === entry.component_id
                                  );
                                  if (!component) return null;

                                  const availablePhysical = Math.max(
                                    0,
                                    getComponentPhysicalTotal(entry.component_id) -
                                      getComponentDistrictPhysicalTotal(
                                        entry.component_id
                                      )
                                  );

                                  const financialLimit = getFinancialLimit(entry);

                                  return (
                                    <tr key={entry.rowId}>
                                      <td className="district-number-col">
                                        {index + 1}
                                      </td>
                                      <td>
                                        <strong>{component.component_name}</strong>
                                        <small className="district-component-id">
                                          {entry.allocation_id
                                            ? `Allocation #${entry.allocation_id}`
                                            : component.component_id}
                                        </small>
                                      </td>
                                      <td>{component.component_unit || "Unit"}</td>
                                      <td>
                                        <Form.Control
                                          type="number"
                                          min="0"
                                          max={
                                            Number.isFinite(financialLimit)
                                              ? financialLimit
                                              : undefined
                                          }
                                          step="any"
                                          placeholder="0.00"
                                          value={entry.financial}
                                          title={
                                            Number.isFinite(financialLimit)
                                              ? `Maximum ${formatRupees(
                                                  financialLimit
                                                )} before this scheme is over-allocated`
                                              : undefined
                                          }
                                          onChange={(event) =>
                                            updateEntry(
                                              entry.rowId,
                                              "financial",
                                              event.target.value
                                            )
                                          }
                                        />
                                      </td>
                                      <td className="text-end district-available-value">
                                        {formatNumber(availablePhysical, 2)}
                                      </td>
                                      <td>
                                        <Form.Control
                                          type="number"
                                          min="0"
                                          step="any"
                                          placeholder="0.00"
                                          value={entry.physical}
                                          onChange={(event) =>
                                            updateEntry(
                                              entry.rowId,
                                              "physical",
                                              event.target.value
                                            )
                                          }
                                        />
                                      </td>
                                      <td>
                                        <div className="district-entry-actions">
                                          <Button
                                            type="button"
                                            className="district-add-entry-btn"
                                            aria-label={`Add another ${component.component_name} entry`}
                                            title="Add another entry for this component"
                                            onClick={() =>
                                              addEntry(component.component_id)
                                            }
                                          >
                                            <FaPlus />
                                          </Button>
                                          {!entry.allocation_id && entries.filter(
                                            (item) =>
                                              item.component_id ===
                                              entry.component_id
                                          ).length > 1 && (
                                            <Button
                                              type="button"
                                              className="district-remove-entry-btn"
                                              aria-label="Remove entry"
                                              title="Remove this new entry"
                                              onClick={() =>
                                                removeEntry(entry.rowId)
                                              }
                                            >
                                              <FaTrash />
                                            </Button>
                                          )}
                                        </div>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </Table>
                          </div>
                          <div className="district-form-footer">
                            <span>
                              Each changed row is submitted as a separate
                              allocation request. Financial targets are limited so the scheme is not
                              over-allocated.
                            </span>
                            <Button
                              type="submit"
                              className="district-primary-btn district-submit-btn"
                              disabled={saving || entries.length === 0}
                            >
                              {saving ? (
                                <>
                                  <Spinner size="sm" /> Saving entries...
                                </>
                              ) : (
                                <>
                                  <FaSave /> Submit physical and financial budget
                                </>
                              )}
                            </Button>
                          </div>
                        </Form>
                      )}
                    </>
                  )}
                </Card>
              </section>
            )}
          </div>
        </Container>
      </div>
    </div>
  );
};

export default DistrictBudget;
