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
  FaCalendarAlt,
  FaChartLine,
  FaCoins,
  FaFilter,
  FaLandmark,
  FaSave,
  FaSyncAlt,
  FaEdit,
  FaExclamationTriangle,
  FaCheckCircle,
} from "react-icons/fa";
import ADLeftNav from "../ADLeftNav";
import AdHeader from "../AdHeader";
import { useAuth } from "../../../../context/AuthContext";
import { apiUrl, getCurrentFinancialYear } from "../../../../api";
import "./BudgetDistrictExpenditure.css";

const BLOCK_ALLOTMENT_API = apiUrl("block-allotment/");
const DISTRICT_ALLOTMENT_API = apiUrl("single-district-allotment/");
const CURRENT_FINANCIAL_YEAR = getCurrentFinancialYear();

const SCHEME_SECTORS = [
  { value: "Center Sector", label: "Center Sector" },
  { value: "District Sector", label: "District Sector" },
  { value: "State Sector", label: "State Sector" },
];

const getArray = (value) => {
  if (Array.isArray(value)) return value;
  // Support common DRF and wrapped API response shapes without silently
  // discarding records when the endpoint wraps its list more than once.
  const candidates = [
    value?.results,
    value?.data,
    value?.allotments,
    value?.block_allotments,
    value?.district_allotments,
    value?.items,
  ];
  for (const candidate of candidates) {
    if (Array.isArray(candidate)) return candidate;
    if (candidate && typeof candidate === "object") {
      const nested = getArray(candidate);
      if (nested.length) return nested;
    }
  }
  return [];
};

const getReferenceId = (value) => {
  if (value && typeof value === "object") {
    return value.scheme_id || value.component_id || value.id || "";
  }
  return value == null ? "" : String(value);
};

const getDistrictName = (value) => {
  if (typeof value === "string") return value.trim();
  if (value && typeof value === "object") {
    return String(value.district || value.name || "").trim();
  }
  return "";
};

// The district allotment endpoint uses `scheme_type` and may omit
// `financial_year`; normalize both so its budgets still match block rows.
const getSchemeSector = (item) =>
  String(item?.scheme_sector || item?.scheme_type || "").trim();

const getFinancialYear = (item, fallback = "") =>
  String(item?.financial_year || fallback || "").trim();

const toNumber = (value) => {
  if (value === null || value === undefined || value === "") return 0;
  // API values are normally decimal strings. Also tolerate formatted numeric
  // strings so a valid amount is not converted to zero by Number().
  const normalized = typeof value === "string"
    ? value.replace(/[₹,\s]/g, "").replace(/(lakh|lakhs|\bL\b)/gi, "")
    : value;
  const number = Number(normalized);
  return Number.isFinite(number) ? number : 0;
};

const formatNumber = (value, fractionDigits = 2) =>
  toNumber(value).toLocaleString("en-IN", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  });

const formatCurrency = (value) => `₹ ${formatNumber(value)}`;

const todayAsDateInput = () => {
  const today = new Date();
  const localDate = new Date(today.getTime() - today.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 10);
};

const getErrorMessage = (data, fallback) => {
  const message = data?.message || data?.detail || data?.error;
  if (typeof message === "string") return message;
  return message ? JSON.stringify(message) : fallback;
};

const getListValue = (list, index, defaultValue = "") => {
  if (!Array.isArray(list)) return defaultValue;
  const value = list[index];
  return value != null ? String(value).trim() : defaultValue;
};

const BudgetDistrictExpenditure = () => {
  const {
    user,
    logout,
    authenticatedFetch,
    loading: authLoading,
  } = useAuth();
  const userRole = user?.role || user?.user_type || "district";
  const userDistrict = getDistrictName(
    user?.district || user?.district_name || user?.username
  );

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);

  const [district, setDistrict] = useState(userDistrict);
  const [financialYear, setFinancialYear] = useState(CURRENT_FINANCIAL_YEAR);
  const [schemeSector, setSchemeSector] = useState("All");
  const [selectedScheme, setSelectedScheme] = useState("");
  const [selectedComponent, setSelectedComponent] = useState("");
  const [selectedDistrictFilter, setSelectedDistrictFilter] = useState("");

  const [loading, setLoading] = useState(true);
  const [blockDataLoading, setBlockDataLoading] = useState(true);
  const [districtDataLoading, setDistrictDataLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [blockAllotments, setBlockAllotments] = useState([]);
  const [districtAllotments, setDistrictAllotments] = useState([]);

  const [savingAchievementId, setSavingAchievementId] = useState(null);
  const [savingExpenditureId, setSavingExpenditureId] = useState(null);

  const [achievementInputs, setAchievementInputs] = useState({});
  const [expenditureInputs, setExpenditureInputs] = useState({});
  const [selectedBlocks, setSelectedBlocks] = useState({});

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

  const toggleSidebar = () => setSidebarOpen((prev) => !prev);

  const requestApi = useCallback(
    async (url, options = {}) => {
      const response = await authenticatedFetch(url, {
        ...options,
        credentials: "include",
        cache: options.cache || "no-store",
        headers: {
          Accept: "application/json",
          "Cache-Control": "no-cache",
          ...(options.body ? { "Content-Type": "application/json" } : {}),
          ...options.headers,
        },
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          getErrorMessage(data, `Request failed (${response.status}).`)
        );
      }
      return data;
    },
    [authenticatedFetch]
  );

  const fetchBlockAllotments = useCallback(async () => {
    setBlockDataLoading(true);
    try {
      // A timestamp prevents a browser/proxy cache from returning the old
      // allotment list immediately after a successful PUT.
      const separator = BLOCK_ALLOTMENT_API.includes("?") ? "&" : "?";
      const data = await requestApi(`${BLOCK_ALLOTMENT_API}${separator}_refresh=${Date.now()}`);
      const records = getArray(data);
      setBlockAllotments(records);
      return records;
    } catch (err) {
      console.error("Failed to load block allotments:", err);
      setError((current) => current || `Could not refresh block allotments: ${err.message}`);
      return null;
    } finally {
      setBlockDataLoading(false);
    }
  }, [requestApi]);

  const fetchDistrictAllotments = useCallback(async () => {
    setDistrictDataLoading(true);
    try {
      const separator = DISTRICT_ALLOTMENT_API.includes("?") ? "&" : "?";
      const data = await requestApi(`${DISTRICT_ALLOTMENT_API}${separator}_refresh=${Date.now()}`);
      const records = getArray(data);
      setDistrictAllotments(records);
      return records;
    } catch (err) {
      console.error("Failed to load district allotments:", err);
      setError((current) => current || `Could not refresh district budgets: ${err.message}`);
      return null;
    } finally {
      setDistrictDataLoading(false);
    }
  }, [requestApi]);

  useEffect(() => {
    if (authLoading) return;
    if (userDistrict) setDistrict(userDistrict);
    fetchBlockAllotments();
    fetchDistrictAllotments();
    setLoading(false);
  }, [authLoading, userDistrict, fetchBlockAllotments, fetchDistrictAllotments]);

  const refreshAllData = useCallback(async () => {
    setError("");
    setSuccess("");
    await Promise.all([fetchBlockAllotments(), fetchDistrictAllotments()]);
    setSuccess("Data refreshed successfully.");
  }, [fetchBlockAllotments, fetchDistrictAllotments]);

  const schemeSectorOptions = useMemo(() => {
    const sectors = new Set();
    blockAllotments.forEach((item) => {
      const sector = getSchemeSector(item);
      if (sector) sectors.add(sector);
    });
    districtAllotments.forEach((item) => {
      const sector = getSchemeSector(item);
      if (sector) sectors.add(sector);
    });
    return [...sectors].sort();
  }, [blockAllotments, districtAllotments]);

  const financialYearOptions = useMemo(() => {
    const years = new Set();
    blockAllotments.forEach((item) => {
      const year = String(item.financial_year || "").trim();
      if (year) years.add(year);
    });
    districtAllotments.forEach((item) => {
      const year = String(item.financial_year || "").trim();
      if (year) years.add(year);
    });
    years.add(CURRENT_FINANCIAL_YEAR);
    return [...years].sort((a, b) => {
      if (a === CURRENT_FINANCIAL_YEAR) return -1;
      if (b === CURRENT_FINANCIAL_YEAR) return 1;
      return b.localeCompare(a);
    });
  }, [blockAllotments, districtAllotments]);

  const filteredBlockAllotments = useMemo(() => {
    return blockAllotments.filter((item) => {
      if (financialYear !== "All" && item.financial_year && getFinancialYear(item) !== financialYear) return false;
      if (schemeSector !== "All" && getSchemeSector(item) !== schemeSector) return false;
      if (selectedScheme && getReferenceId(item.scheme_id) !== selectedScheme) return false;
      if (selectedComponent && getReferenceId(item.component_id) !== selectedComponent) return false;
      const blockDistrict = getDistrictName(item.district);
      if (selectedDistrictFilter && blockDistrict !== selectedDistrictFilter) return false;
      return true;
    });
  }, [
    blockAllotments,
    financialYear,
    schemeSector,
    selectedScheme,
    selectedComponent,
    selectedDistrictFilter,
  ]);

  const filteredDistrictAllotments = useMemo(() => {
    return districtAllotments.filter((item) => {
      if (financialYear !== "All" && item.financial_year && getFinancialYear(item) !== financialYear) return false;
      if (schemeSector !== "All" && getSchemeSector(item) !== schemeSector) return false;
      if (selectedScheme && getReferenceId(item.scheme_id) !== selectedScheme) return false;
      if (selectedComponent && getReferenceId(item.component_id) !== selectedComponent) return false;
      const itemDistrict = getDistrictName(item.district);
      if (selectedDistrictFilter && itemDistrict !== selectedDistrictFilter) return false;
      return true;
    });
  }, [
    districtAllotments,
    financialYear,
    schemeSector,
    selectedScheme,
    selectedComponent,
    selectedDistrictFilter,
  ]);

  const schemeOptions = useMemo(() => {
    const schemes = new Map();
    [...filteredBlockAllotments, ...filteredDistrictAllotments].forEach((item) => {
      const schemeId = getReferenceId(item.scheme_id);
      const schemeName = String(item.scheme_name || "").trim();
      if (schemeId && schemeName && !schemes.has(schemeId)) {
        schemes.set(schemeId, schemeName);
      }
    });
    return Array.from(schemes.entries()).map(([id, name]) => ({ id, name }));
  }, [filteredBlockAllotments, filteredDistrictAllotments]);

  const componentOptions = useMemo(() => {
    if (!selectedScheme) return [];
    const components = new Map();
    [...filteredBlockAllotments, ...filteredDistrictAllotments].forEach((item) => {
      if (getReferenceId(item.scheme_id) !== selectedScheme) return;
      const componentId = getReferenceId(item.component_id);
      const componentName = String(item.component_name || "").trim();
      const unit = String(item.component_unit || item.unit || "").trim();
      if (componentId && componentName && !components.has(componentId)) {
        components.set(componentId, { name: componentName, unit });
      }
    });
    return Array.from(components.entries()).map(([id, data]) => ({ id, ...data }));
  }, [filteredBlockAllotments, filteredDistrictAllotments, selectedScheme]);

  const districtOptions = useMemo(() => {
    const districts = new Set();
    [...filteredBlockAllotments, ...filteredDistrictAllotments].forEach((item) => {
      const d = getDistrictName(item.district);
      if (d) districts.add(d);
    });
    return [...districts].sort();
  }, [filteredBlockAllotments, filteredDistrictAllotments]);

  const { tableRows, totals } = useMemo(() => {
    const districtDataMap = new Map();
    filteredDistrictAllotments.forEach((item) => {
      const schemeId = getReferenceId(item.scheme_id);
      const componentId = getReferenceId(item.component_id);
      if (!schemeId || !componentId) return;
      const year = getFinancialYear(item, financialYear === "All" ? CURRENT_FINANCIAL_YEAR : financialYear);
      const districtName = getDistrictName(item.district);
      const key = `${schemeId}::${componentId}::${year}::${districtName}`;
      const current = districtDataMap.get(key) || {
        districtTargetPhysical: 0, districtBudgetFinancial: 0,
        schemeName: String(item.scheme_name || "").trim(),
        componentName: String(item.component_name || "").trim(),
        unit: String(item.component_unit || item.unit || "").trim(),
      };
      current.districtTargetPhysical += toNumber(item.allot_physical_target);
      current.districtBudgetFinancial += toNumber(item.allot_financial_target);
      districtDataMap.set(key, current);
    });

    const groups = new Map();
    filteredBlockAllotments.forEach((item) => {
      const schemeId = getReferenceId(item.scheme_id);
      const componentId = getReferenceId(item.component_id);
      if (!schemeId || !componentId) return;
      const year = getFinancialYear(item, financialYear === "All" ? CURRENT_FINANCIAL_YEAR : financialYear);
      const districtName = getDistrictName(item.district);
      const key = `${schemeId}::${componentId}::${year}::${districtName}`;
      if (!groups.has(key)) {
        const districtData = districtDataMap.get(key) || {};
        groups.set(key, {
          key, schemeId, componentId, financialYear: year,
          schemeName: String(item.scheme_name || districtData.schemeName || schemeId).trim(),
          componentName: String(item.component_name || districtData.componentName || componentId).trim(),
          unit: String(item.component_unit || item.unit || districtData.unit || "Unit").trim(),
          district: districtName,
          districtTargetPhysical: toNumber(districtData.districtTargetPhysical),
          districtBudgetFinancial: toNumber(districtData.districtBudgetFinancial),
          blocks: [],
        });
      }
      groups.get(key).blocks.push({
        id: String(item.id), recordId: item.id,
        block: String(item.block || "-").trim(),
        blockAllottedPhysical: toNumber(item.allot_physical_target),
        // block-allotment API stores this amount in LAKHS, while the
        // single-district-allotment API stores its amount in RUPEES.
        // Keep all internal financial calculations in rupees.
        blockAllottedFinancial: toNumber(item.allot_financial_target) * 100000,
        achievementList: Array.isArray(item.achievement_list) ? item.achievement_list : [],
        expenditureList: Array.isArray(item.expenditure_list) ? item.expenditure_list : [],
      });
    });

    const rows = Array.from(groups.values()).map((group) => {
      group.blocks.sort((a, b) => a.block.localeCompare(b.block));
      group.blockAllottedPhysical = group.blocks.reduce((sum, block) => sum + block.blockAllottedPhysical, 0);
      group.blockAllottedFinancial = group.blocks.reduce((sum, block) => sum + block.blockAllottedFinancial, 0);
      group.availablePhysical = Math.max(group.districtTargetPhysical - group.blockAllottedPhysical, 0);
      group.availableFinancial = Math.max(group.districtBudgetFinancial - group.blockAllottedFinancial, 0);
      group.achievementTotal = group.blocks.reduce((sum, block) => sum + toNumber(block.achievementList?.[0]), 0);
      // Expenditure is entered/stored in lakhs; convert to rupees so it uses
      // the same internal unit as the district budget and display conversion.
      group.expenditureTotal = group.blocks.reduce(
        (sum, block) => sum + toNumber(block.expenditureList?.[0]) * 100000,
        0
      );
      return group;
    }).sort((a, b) => a.schemeName.localeCompare(b.schemeName) || a.componentName.localeCompare(b.componentName));

    const districtTotals = [...districtDataMap.values()];
    const totals = {
      districtTargetPhysical: districtTotals.reduce((sum, item) => sum + toNumber(item.districtTargetPhysical), 0),
      districtBudgetFinancial: districtTotals.reduce((sum, item) => sum + toNumber(item.districtBudgetFinancial), 0),
      blockAllottedPhysical: rows.reduce((sum, item) => sum + item.blockAllottedPhysical, 0),
      blockAllottedFinancial: rows.reduce((sum, item) => sum + item.blockAllottedFinancial, 0),
      achievementTotal: rows.reduce((sum, item) => sum + item.achievementTotal, 0),
      expenditureTotal: rows.reduce((sum, item) => sum + item.expenditureTotal, 0),
    };
    totals.availablePhysical = Math.max(totals.districtTargetPhysical - totals.blockAllottedPhysical, 0);
    totals.availableFinancial = Math.max(totals.districtBudgetFinancial - totals.blockAllottedFinancial, 0);
    return { tableRows: rows, totals };
  }, [filteredBlockAllotments, filteredDistrictAllotments, financialYear]);

  const getAchievementInput = (row) => {
    if (achievementInputs[row.key]) return achievementInputs[row.key];
    const list = row.achievementList || [];
    return { value: getListValue(list, 0), date: getListValue(list, 1, todayAsDateInput()), remark: getListValue(list, 2) };
  };

  const getExpenditureInput = (row) => {
    if (expenditureInputs[row.key]) return expenditureInputs[row.key];
    const list = row.expenditureList || [];
    return { value: getListValue(list, 0), date: getListValue(list, 1, todayAsDateInput()), remark: getListValue(list, 2) };
  };

  const updateAchievementInput = (row, field, value) => {
    const rowKey = row.key;
    setAchievementInputs((prev) => ({
      ...prev,
      [rowKey]: { ...getAchievementInput(row), [field]: value },
    }));
    setError("");
    setSuccess("");
  };

  const updateExpenditureInput = (row, field, value) => {
    const rowKey = row.key;
    setExpenditureInputs((prev) => ({
      ...prev,
      [rowKey]: { ...getExpenditureInput(row), [field]: value },
    }));
    setError("");
    setSuccess("");
  };

  const updateLocalBlockRecord = useCallback((recordId, patch) => {
    setBlockAllotments((previous) => previous.map((item) =>
      String(item.id) === String(recordId) ? { ...item, ...patch } : item
    ));
  }, []);

  const saveAchievement = async (row) => {
    const input = getAchievementInput(row);
    const value = input.value.trim();
    const date = input.date;
    const remark = input.remark.trim();

    if (!value) {
      setError("Please enter an achievement value.");
      return;
    }
    if (!date) {
      setError("Please select a date for achievement.");
      return;
    }
    if (!row.recordId) {
      setError("No record ID found for this entry. Cannot save achievement.");
      return;
    }

    setSavingAchievementId(row.key);
    setError("");
    setSuccess("");

    try {
      const existingExpenditure = row.expenditureList || ["", "", ""];
      const payload = {
        id: row.recordId,
        achievement_list: [value, date, remark],
        expenditure_list: existingExpenditure,
      };

      const savedResponse = await requestApi(BLOCK_ALLOTMENT_API, {
        method: "PUT",
        body: JSON.stringify(payload),
      });

      // Update the exact block record immediately. The aggregate view is
      // derived from blockAllotments, so this also refreshes its total.
      const responseRecord = savedResponse?.data || savedResponse?.result || savedResponse;
      updateLocalBlockRecord(row.recordId, {
        ...(responseRecord && typeof responseRecord === "object" ? responseRecord : {}),
        id: row.recordId,
        achievement_list: payload.achievement_list,
        expenditure_list: payload.expenditure_list,
      });
      setAchievementInputs((prev) => {
        const next = { ...prev };
        delete next[row.key];
        return next;
      });
      setSuccess(`Achievement saved for ${row.componentName}.`);
      await Promise.all([fetchBlockAllotments(), fetchDistrictAllotments()]);
    } catch (err) {
      setError(err.message || "Failed to save achievement.");
    } finally {
      setSavingAchievementId(null);
    }
  };

  const saveExpenditure = async (row) => {
    const input = getExpenditureInput(row);
    const value = input.value.trim();
    const date = input.date;
    const remark = input.remark.trim();

    if (!value) {
      setError("Please enter an expenditure value.");
      return;
    }
    if (!date) {
      setError("Please select a date for expenditure.");
      return;
    }
    if (!row.recordId) {
      setError("No record ID found for this entry. Cannot save expenditure.");
      return;
    }

    setSavingExpenditureId(row.key);
    setError("");
    setSuccess("");

    try {
      const existingAchievement = row.achievementList || ["", "", ""];
      const payload = {
        id: row.recordId,
        achievement_list: existingAchievement,
        expenditure_list: [value, date, remark],
      };

      const savedResponse = await requestApi(BLOCK_ALLOTMENT_API, {
        method: "PUT",
        body: JSON.stringify(payload),
      });

      const responseRecord = savedResponse?.data || savedResponse?.result || savedResponse;
      updateLocalBlockRecord(row.recordId, {
        ...(responseRecord && typeof responseRecord === "object" ? responseRecord : {}),
        id: row.recordId,
        achievement_list: payload.achievement_list,
        expenditure_list: payload.expenditure_list,
      });
      setExpenditureInputs((prev) => {
        const next = { ...prev };
        delete next[row.key];
        return next;
      });
      setSuccess(`Expenditure saved for ${row.componentName}.`);
      await Promise.all([fetchBlockAllotments(), fetchDistrictAllotments()]);
    } catch (err) {
      setError(err.message || "Failed to save expenditure.");
    } finally {
      setSavingExpenditureId(null);
    }
  };

  const handleFilterChange = (field, value) => {
    switch (field) {
      case "financialYear":
        setFinancialYear(value);
        break;
      case "schemeSector":
        setSchemeSector(value);
        break;
      case "scheme":
        setSelectedScheme(value);
        break;
      case "component":
        setSelectedComponent(value);
        break;
      case "district":
        setSelectedDistrictFilter(value);
        break;
      default:
        break;
    }
    setError("");
    setSuccess("");
    setAchievementInputs({});
    setExpenditureInputs({});
    setSelectedBlocks({});
  };

  const clearFilters = () => {
    setFinancialYear(CURRENT_FINANCIAL_YEAR);
    setSchemeSector("All");
    setSelectedScheme("");
    setSelectedComponent("");
    setSelectedDistrictFilter("");
    setError("");
    setSuccess("");
    setAchievementInputs({});
    setExpenditureInputs({});
    setSelectedBlocks({});
  };

  const hasFilters = schemeSector !== "All" || selectedScheme || selectedComponent || selectedDistrictFilter;

  const renderPageBody = () => {
    if (authLoading || loading) {
      return (
        <div className="bde-state">
          <Spinner animation="border" role="status" />
          <span>Loading district expenditure data...</span>
        </div>
      );
    }

    return (
      <>
        {error && (
          <Alert variant="danger" dismissible onClose={() => setError("")} className="bde-alert">
            <FaExclamationTriangle className="me-2" />
            {error}
          </Alert>
        )}
        {success && (
          <Alert variant="success" dismissible onClose={() => setSuccess("")} className="bde-alert">
            <FaCheckCircle className="me-2" />
            {success}
          </Alert>
        )}

        <section className="bde-hero">
          <div>
            <span className="bde-eyebrow">DISTRICT FINANCE • {district || "District"}</span>
            <h1>District Expenditure &amp; Achievement</h1>
            <p>Monitor physical and financial progress across schemes and components.</p>
          </div>
          <div className="bde-hero-badges">
            <Badge bg="light" text="primary" className="bde-session-badge">
              {financialYear}
            </Badge>
            {schemeSector !== "All" && (
              <Badge bg="secondary" className="bde-session-badge">
                {schemeSector}
              </Badge>
            )}
            {selectedScheme && (
              <Badge bg="info" text="dark" className="bde-session-badge">
                {schemeOptions.find((s) => s.id === selectedScheme)?.name || selectedScheme}
              </Badge>
            )}
            {selectedDistrictFilter && (
              <Badge bg="success" className="bde-session-badge">
                {selectedDistrictFilter}
              </Badge>
            )}
          </div>
        </section>

        <Card className="bde-filter-card">
          <Card.Header className="bde-filter-header">
            <span className="bde-filter-title">
              <FaFilter className="me-1" /> Filters
            </span>
            {hasFilters && (
              <Button variant="outline-secondary" size="sm" onClick={clearFilters}>
                Clear All
              </Button>
            )}
          </Card.Header>
          <Card.Body>
            <Row className="g-2 align-items-end">
              <Col xs={12} sm={6} md={4} lg={2}>
                <Form.Label htmlFor="bde-financial-year">Financial Year</Form.Label>
                <Form.Select
                  id="bde-financial-year"
                  value={financialYear}
                  onChange={(e) => handleFilterChange("financialYear", e.target.value)}
                >
                  <option value="All">All Years</option>
                  {financialYearOptions.map((year) => (
                    <option key={year} value={year}>{year}</option>
                  ))}
                </Form.Select>
              </Col>

              <Col xs={12} sm={6} md={4} lg={2}>
                <Form.Label htmlFor="bde-scheme-sector">Scheme Sector</Form.Label>
                <Form.Select
                  id="bde-scheme-sector"
                  value={schemeSector}
                  onChange={(e) => handleFilterChange("schemeSector", e.target.value)}
                >
                  <option value="All">All Sectors</option>
                  {SCHEME_SECTORS.map((sector) => (
                    <option key={sector.value} value={sector.value}>{sector.label}</option>
                  ))}
                  {schemeSectorOptions.filter((s) => !SCHEME_SECTORS.map(s2 => s2.value).includes(s)).map((sector) => (
                    <option key={sector} value={sector}>{sector}</option>
                  ))}
                </Form.Select>
              </Col>

              <Col xs={12} sm={6} md={4} lg={2}>
                <Form.Label htmlFor="bde-scheme">Scheme</Form.Label>
                <Form.Select
                  id="bde-scheme"
                  value={selectedScheme}
                  onChange={(e) => handleFilterChange("scheme", e.target.value)}
                  disabled={!schemeOptions.length}
                >
                  <option value="">All Schemes</option>
                  {schemeOptions.map((scheme) => (
                    <option key={scheme.id} value={scheme.id}>{scheme.name}</option>
                  ))}
                </Form.Select>
              </Col>

              <Col xs={12} sm={6} md={4} lg={2}>
                <Form.Label htmlFor="bde-component">Component</Form.Label>
                <Form.Select
                  id="bde-component"
                  value={selectedComponent}
                  onChange={(e) => handleFilterChange("component", e.target.value)}
                  disabled={!componentOptions.length}
                >
                  <option value="">All Components</option>
                  {componentOptions.map((comp) => (
                    <option key={comp.id} value={comp.id}>{comp.name}</option>
                  ))}
                </Form.Select>
              </Col>

              <Col xs={12} sm={6} md={4} lg={2}>
                <Form.Label htmlFor="bde-district">District</Form.Label>
                <Form.Select
                  id="bde-district"
                  value={selectedDistrictFilter}
                  onChange={(e) => handleFilterChange("district", e.target.value)}
                  disabled={!districtOptions.length}
                >
                  <option value="">All Districts</option>
                  {districtOptions.map((dist) => (
                    <option key={dist} value={dist}>{dist}</option>
                  ))}
                </Form.Select>
              </Col>

              <Col xs={12} sm={6} md={4} lg={2} className="bde-filter-actions">
                <Button
                  variant="primary"
                  onClick={refreshAllData}
                  disabled={blockDataLoading || districtDataLoading}
                  className="w-100 w-md-auto"
                >
                  {blockDataLoading || districtDataLoading ? (
                    <>
                      <Spinner size="sm" animation="border" className="me-2" />
                      Refreshing...
                    </>
                  ) : (
                    <>
                      <FaSyncAlt className="me-2" />
                      Refresh Data
                    </>
                  )}
                </Button>
              </Col>
            </Row>
          </Card.Body>
        </Card>

        <Row className="g-3 bde-summary-row">
          <Col xs={12} sm={6} md={4} lg={2}>
            <Card className="bde-summary-card bde-physical-card">
              <Card.Body>
                <span className="bde-summary-icon"><FaChartLine /></span>
                <div>
                  <span className="bde-summary-label">District Physical Target</span>
                  <strong>{formatNumber(totals.districtTargetPhysical)}</strong>
                  <small>Units</small>
                </div>
              </Card.Body>
            </Card>
          </Col>
          <Col xs={12} sm={6} md={4} lg={2}>
            <Card className="bde-summary-card bde-block-physical-card">
              <Card.Body>
                <span className="bde-summary-icon" style={{ background: "#e9f6f2", color: "#16836a" }}>
                  <FaLandmark />
                </span>
                <div>
                  <span className="bde-summary-label">Block Allotted Physical</span>
                  <strong>{formatNumber(totals.blockAllottedPhysical)}</strong>
                  <small>Units</small>
                </div>
              </Card.Body>
            </Card>
          </Col>
          <Col xs={12} sm={6} md={4} lg={2}>
            <Card className="bde-summary-card bde-available-physical-card">
              <Card.Body>
                <span className="bde-summary-icon" style={{ background: "#fff4e5", color: "#b87918" }}>
                  <FaExclamationTriangle />
                </span>
                <div>
                  <span className="bde-summary-label">Available Physical Balance</span>
                  <strong className={totals.availablePhysical <= 0 ? "bde-balance-negative" : ""}>
                    {formatNumber(totals.availablePhysical)}
                  </strong>
                  <small>Units</small>
                </div>
              </Card.Body>
            </Card>
          </Col>
          <Col xs={12} sm={6} md={4} lg={2}>
            <Card className="bde-summary-card bde-financial-card">
              <Card.Body>
                <span className="bde-summary-icon" style={{ background: "#e9f3ff", color: "#1672be" }}>
                  <FaCoins />
                </span>
                <div>
                  <span className="bde-summary-label">District Financial Budget</span>
                  <strong>{formatCurrency(totals.districtBudgetFinancial / 100000)} L</strong>
                  <small>in Lakhs</small>
                </div>
              </Card.Body>
            </Card>
          </Col>
          <Col xs={12} sm={6} md={4} lg={2}>
            <Card className="bde-summary-card bde-block-financial-card">
              <Card.Body>
                <span className="bde-summary-icon" style={{ background: "#fef3e2", color: "#d48806" }}>
                  <FaLandmark />
                </span>
                <div>
                  <span className="bde-summary-label">Block Allotted Budget</span>
                  <strong>{formatCurrency(totals.blockAllottedFinancial / 100000)} L</strong>
                  <small>in Lakhs</small>
                </div>
              </Card.Body>
            </Card>
          </Col>
          <Col xs={12} sm={6} md={4} lg={2}>
            <Card className="bde-summary-card bde-available-financial-card">
              <Card.Body>
                <span className="bde-summary-icon" style={{ background: "#fce4ec", color: "#c2185b" }}>
                  <FaExclamationTriangle />
                </span>
                <div>
                  <span className="bde-summary-label">Available Financial Balance</span>
                  <strong className={totals.availableFinancial <= 0 ? "bde-balance-negative" : ""}>
                    {formatCurrency(totals.availableFinancial / 100000)} L
                  </strong>
                  <small>in Lakhs</small>
                </div>
              </Card.Body>
            </Card>
          </Col>
        </Row>

        <Card className="bde-table-card">
          <Card.Header className="bde-table-heading">
            <div>
              <span className="bde-table-kicker">EXPENDITURE REGISTER</span>
              <h2>Scheme &amp; Component Wise Progress</h2>
            </div>
            <div className="bde-table-status">
              {blockDataLoading || districtDataLoading ? (
                <>
                  <Spinner size="sm" animation="border" className="me-1" />
                  Loading records...
                </>
              ) : (
                <span>{tableRows.length} scheme-components</span>
              )}
            </div>
          </Card.Header>
          <div className="bde-table-scroll">
            <Table className="bde-table mb-0">
              <thead>
                <tr>
                  <th rowSpan={2}>S.No.</th><th rowSpan={2}>Block</th><th rowSpan={2}>Scheme</th>
                  <th rowSpan={2}>Component</th><th rowSpan={2}>Unit</th>
                  <th colSpan={5} className="bde-header-group-physical">Physical Target</th>
                  <th colSpan={5} className="bde-header-group-financial">Financial Budget (₹ Lakh)</th>
                </tr>
                <tr>
                  <th>District Target</th><th>Block Allotted</th><th>Available</th>
                  <th>Achievement: Value / Date / Remark</th><th className="bde-action-th">Action</th>
                  <th>District Budget</th><th>Block Allotted</th><th>Available</th>
                  <th>Expenditure: Value / Date / Remark</th><th className="bde-action-th">Action</th>
                </tr>
              </thead>
              <tbody>
                {(blockDataLoading || districtDataLoading) ? (
                  <tr>
                    <td colSpan={15} className="bde-loading-cell">
                      <div className="bde-loading-content">
                        <Spinner animation="border" />
                        <span>Loading scheme component data...</span>
                      </div>
                    </td>
                  </tr>
                ) : tableRows.length === 0 ? (
                  <tr>
                    <td colSpan={15} className="bde-empty-cell">
                      <FaChartLine className="bde-empty-icon" />
                      <p>No scheme components found for the selected filters.</p>
                      <small>Try adjusting your filters or refresh the data.</small>
                    </td>
                  </tr>
                ) : (
                  tableRows.map((row, index) => {
                    const selectedBlockId = selectedBlocks[row.key] || "ALL";
                    const activeBlock = selectedBlockId === "ALL" ? null : row.blocks.find((block) => block.id === selectedBlockId);
                    const isAllBlocks = !activeBlock;
                    const displayRow = activeBlock ? {
                      ...row, ...activeBlock, key: activeBlock.id,
                      availablePhysical: row.availablePhysical,
                      availableFinancial: row.availableFinancial,
                    } : {
                      ...row, key: `${row.key}::ALL`, recordId: null,
                      achievementList: [String(row.achievementTotal), "", ""],
                      expenditureList: [String(row.expenditureTotal), "", ""],
                    };
                    const achievementInput = getAchievementInput(displayRow);
                    const expenditureInput = getExpenditureInput(displayRow);
                    const achievementFilled = Boolean(activeBlock?.achievementList?.[0] !== undefined && String(activeBlock?.achievementList?.[0]).trim() !== "");
                    const expenditureFilled = Boolean(activeBlock?.expenditureList?.[0] !== undefined && String(activeBlock?.expenditureList?.[0]).trim() !== "");
                    const isSavingAchievement = savingAchievementId === displayRow.key;
                    const isSavingExpenditure = savingExpenditureId === displayRow.key;
                    const canSaveBlock = Boolean(activeBlock?.recordId);
                    return (
                      <tr key={row.key} className={index % 2 === 0 ? "bde-row-even" : "bde-row-odd"}>
                        <td className="bde-sno">{index + 1}</td>
                        <td className="bde-blocks-cell">
                          <Form.Select size="sm" className="bde-block-select" value={selectedBlockId}
                            onChange={(e) => setSelectedBlocks((prev) => ({ ...prev, [row.key]: e.target.value }))}>
                            <option value="ALL">All Blocks</option>
                            {row.blocks.map((block) => <option key={block.id} value={block.id}>{block.block}</option>)}
                          </Form.Select>
                          {activeBlock && <small className="bde-selected-block-name">{activeBlock.block}</small>}
                        </td>
                        <td className="bde-scheme-cell" title={row.schemeName}>{row.schemeName}</td>
                        <td className="bde-component-cell" title={row.componentName}><strong>{row.componentName}</strong></td>
                        <td className="bde-unit-cell">{row.unit}</td>
                        <td className="text-end bde-target-cell"><strong>{formatNumber(row.districtTargetPhysical)}</strong></td>
                        <td className="text-end bde-allotted-cell">{formatNumber(isAllBlocks ? row.blockAllottedPhysical : activeBlock.blockAllottedPhysical)}</td>
                        <td className="text-end bde-balance-cell"><span className={row.availablePhysical <= 0 ? "bde-balance-negative" : "bde-balance-positive"}>{formatNumber(row.availablePhysical)}</span></td>
                        <td className={`bde-input-cell ${isAllBlocks ? "bde-aggregate-cell" : ""}`}>
                          {isAllBlocks ? (
                            <div className="bde-aggregate-summary">
                              <span className="bde-aggregate-label">Total Achievement</span>
                              <strong>{formatNumber(row.achievementTotal)}</strong>
                            </div>
                          ) : (
                            <div className="bde-inline-inputs">
                              <Form.Control type="number" min="0" step="0.01" placeholder="Value" value={achievementInput.value}
                                onChange={(e) => updateAchievementInput(displayRow, "value", e.target.value)}
                                disabled={achievementFilled || isSavingAchievement || isSavingExpenditure || !canSaveBlock} className="bde-number-input" />
                              <Form.Control type="date" value={achievementInput.date}
                                onChange={(e) => updateAchievementInput(displayRow, "date", e.target.value)}
                                disabled={achievementFilled || isSavingAchievement || isSavingExpenditure || !canSaveBlock} className="bde-date-input" />
                              <Form.Control type="text" placeholder="Remark" value={achievementInput.remark}
                                onChange={(e) => updateAchievementInput(displayRow, "remark", e.target.value)}
                                disabled={achievementFilled || isSavingAchievement || isSavingExpenditure || !canSaveBlock} className="bde-remark-input" />
                            </div>
                          )}
                        </td>
                        <td className="bde-action-cell">
                          {!isAllBlocks && (achievementFilled ? <Badge bg="success">Saved</Badge> :
                            <Button variant="success" size="sm" onClick={() => saveAchievement(displayRow)} disabled={isSavingAchievement || isSavingExpenditure || !canSaveBlock || !achievementInput.value.trim() || !achievementInput.date} className="bde-save-btn bde-achievement-btn">{isSavingAchievement ? <Spinner size="sm" animation="border" /> : <><FaSave className="me-1" /> Save</>}</Button>)}
                        </td>
                        <td className="text-end bde-target-cell"><strong>{formatCurrency(row.districtBudgetFinancial / 100000)}</strong></td>
                        <td className="text-end bde-allotted-cell">{formatCurrency((isAllBlocks ? row.blockAllottedFinancial : activeBlock.blockAllottedFinancial) / 100000)}</td>
                        <td className="text-end bde-balance-cell"><span className={row.availableFinancial <= 0 ? "bde-balance-negative" : "bde-balance-positive"}>{formatCurrency(row.availableFinancial / 100000)}</span></td>
                        <td className={`bde-input-cell ${isAllBlocks ? "bde-aggregate-cell" : ""}`}>
                          {isAllBlocks ? (
                            <div className="bde-aggregate-summary">
                              <span className="bde-aggregate-label">Total Expenditure</span>
                              <strong>{formatCurrency(row.expenditureTotal / 100000)} L</strong>
                            </div>
                          ) : (
                            <div className="bde-inline-inputs">
                              <Form.Control type="number" min="0" step="0.01" placeholder="Value" value={expenditureInput.value}
                                onChange={(e) => updateExpenditureInput(displayRow, "value", e.target.value)}
                                disabled={expenditureFilled || isSavingAchievement || isSavingExpenditure || !canSaveBlock} className="bde-number-input" />
                              <Form.Control type="date" value={expenditureInput.date}
                                onChange={(e) => updateExpenditureInput(displayRow, "date", e.target.value)}
                                disabled={expenditureFilled || isSavingAchievement || isSavingExpenditure || !canSaveBlock} className="bde-date-input" />
                              <Form.Control type="text" placeholder="Remark" value={expenditureInput.remark}
                                onChange={(e) => updateExpenditureInput(displayRow, "remark", e.target.value)}
                                disabled={expenditureFilled || isSavingAchievement || isSavingExpenditure || !canSaveBlock} className="bde-remark-input" />
                            </div>
                          )}
                        </td>
                        <td className="bde-action-cell">
                          {!isAllBlocks && (expenditureFilled ? <Badge bg="success">Saved</Badge> :
                            <Button variant="warning" size="sm" onClick={() => saveExpenditure(displayRow)} disabled={isSavingAchievement || isSavingExpenditure || !canSaveBlock || !expenditureInput.value.trim() || !expenditureInput.date} className="bde-save-btn bde-expenditure-btn">{isSavingExpenditure ? <Spinner size="sm" animation="border" /> : <><FaSave className="me-1" /> Save</>}</Button>)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
              <tfoot><tr className="bde-total-row">
                <th colSpan={5} className="text-end">TOTAL</th>
                <th className="text-end">{formatNumber(totals.districtTargetPhysical)}</th>
                <th className="text-end">{formatNumber(totals.blockAllottedPhysical)}</th>
                <th className="text-end">{formatNumber(totals.availablePhysical)}</th><th colSpan={2}></th>
                <th className="text-end">{formatCurrency(totals.districtBudgetFinancial / 100000)}</th>
                <th className="text-end">{formatCurrency(totals.blockAllottedFinancial / 100000)}</th>
                <th className="text-end">{formatCurrency(totals.availableFinancial / 100000)}</th><th colSpan={2}></th>
              </tr></tfoot>
            </Table>
          </div>
        </Card>
      </>
    );
  };

  return (
    <div className="dashboard-container bde-dashboard">
      <ADLeftNav
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        isMobile={isMobile}
        isTablet={isTablet}
        userRole={userRole}
        logout={logout}
      />
      <div className="main-content-dash">
        <AdHeader toggleSidebar={toggleSidebar} />
        <Container fluid className="dashboard-box bde-page">
          {renderPageBody()}
        </Container>
      </div>
    </div>
  );
};

export default BudgetDistrictExpenditure;