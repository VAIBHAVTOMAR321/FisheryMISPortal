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
  FaLandmark,
  FaSave,
  FaSyncAlt,
  FaTrash,
} from "react-icons/fa";
import ADLeftNav from "../ADLeftNav";
import AdHeader from "../AdHeader";
import { useAuth } from "../../../../context/AuthContext";
import { apiUrl, getCurrentFinancialYear } from "../../../../api";
import "./BudgetBlockAllotment.css";

const DISTRICT_ALLOTMENTS_API = apiUrl("single-district-allotment/");
const BLOCK_ALLOTMENTS_API = apiUrl("block-allotment/");
const CURRENT_FINANCIAL_YEAR = getCurrentFinancialYear();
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

const getArray = (value) => {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.results)) return value.results;
  if (Array.isArray(value?.data)) return value.data;
  if (Array.isArray(value?.schemes)) return value.schemes;
  if (Array.isArray(value?.components)) return value.components;
  if (Array.isArray(value?.allotments)) return value.allotments;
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

const normalizeMonth = (value) => {
  const month = String(value ?? "").trim().toLowerCase();
  const index = MONTHS.findIndex(
    (name, monthIndex) =>
      month === name.toLowerCase() ||
      month === name.slice(0, 3).toLowerCase() ||
      month === String(monthIndex + 1) ||
      month === String(monthIndex + 1).padStart(2, "0")
  );
  return index < 0 ? month : MONTHS[index].toLowerCase();
};

const inferFinancialYear = (schemeId) => {
  const year = String(schemeId ?? "").match(/SCH-(\d{4})-/i)?.[1];
  return year ? `${year}-${String(Number(year) + 1).slice(-2)}` : "";
};

const toNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

const formatNumber = (value, fractionDigits = 2) =>
  toNumber(value).toLocaleString("en-IN", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  });

// single-district-allotment API returns the remaining balance for a
// scheme/component as avail_phy_allo (units) / avail_fin_allo (rupees).
// Prefer those values for the Balance (available) columns; fall back to
// annual target - committed block allotments for records without them.
const hasAvailValue = (value) =>
  value !== null && value !== undefined && String(value).trim() !== "";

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

const BudgetBlockAllotment = () => {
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
  const [district, setDistrict] = useState(userDistrict);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const [districtAllotments, setDistrictAllotments] = useState([]);
  const [blockOptions, setBlockOptions] = useState([]);
  const [blockAllotments, setBlockAllotments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [allotmentsLoading, setAllotmentsLoading] = useState(true);
  const [savingKey, setSavingKey] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");
  const [allotmentsError, setAllotmentsError] = useState("");
  const [success, setSuccess] = useState("");
  const [financialYear, setFinancialYear] = useState(CURRENT_FINANCIAL_YEAR);
  const [month, setMonth] = useState(MONTHS[new Date().getMonth()]);
  const [drafts, setDrafts] = useState({});
  const isReadOnlyFilter = financialYear === "All" || month === "All";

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

  const requestApi = useCallback(
    async (url, options = {}) => {
      const response = await authenticatedFetch(url, {
        ...options,
        credentials: "include",
        headers: {
          Accept: "application/json",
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

  useEffect(() => {
    if (userDistrict) setDistrict(userDistrict);
  }, [userDistrict]);

  useEffect(() => {
    if (authLoading) return undefined;

    let active = true;
    const loadReferenceData = async () => {
      setLoading(true);
      setError("");
      try {
        const districtData = await requestApi(DISTRICT_ALLOTMENTS_API);
        const districtRecords = getArray(districtData);
        const accountDistrictRecord = userDistrict
          ? districtRecords.find(
              (item) =>
                getDistrictName(item.district).toLowerCase() ===
                userDistrict.toLowerCase()
            )
          : null;
        const apiDistrict = districtRecords
          .map((item) => getDistrictName(item.district))
          .find(Boolean);
        const resolvedDistrict =
          getDistrictName(accountDistrictRecord?.district) ||
          userDistrict ||
          apiDistrict;

        if (!resolvedDistrict) {
          throw new Error(
            "The district allotment API returned no district for this account."
          );
        }

        const blockData = await requestApi(
          apiUrl(`block-names/?district=${encodeURIComponent(resolvedDistrict)}`)
        );

        const blocks = getArray(blockData)
          .map((item) =>
            typeof item === "string" ? item : item?.project_name
          )
          .filter((name) => typeof name === "string" && name.trim());

        if (active) {
          setDistrictAllotments(districtRecords);
          setDistrict(resolvedDistrict);
          setBlockOptions(blocks);
        }
      } catch (loadError) {
        if (active) {
          setError(loadError.message || "Unable to load district budgets.");
          setAllotmentsLoading(false);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadReferenceData();
    return () => {
      active = false;
    };
  }, [authLoading, userDistrict, requestApi]);

  const refreshBlockAllotments = useCallback(async () => {
    if (!district) return;
    setAllotmentsLoading(true);
    setAllotmentsError("");
    try {
      const data = await requestApi(BLOCK_ALLOTMENTS_API);
      setBlockAllotments(getArray(data));
    } catch (loadError) {
      setBlockAllotments([]);
      setAllotmentsError(
        loadError.message || "Unable to load block allotments."
      );
    } finally {
      setAllotmentsLoading(false);
    }
  }, [district, requestApi]);

  useEffect(() => {
    if (authLoading || !district) return;
    refreshBlockAllotments();
  }, [authLoading, district, financialYear, month, refreshBlockAllotments]);

  const financialYearOptions = useMemo(() => {
    const years = new Set();
    districtAllotments.forEach((item) => {
      const year =
        String(item.financial_year ?? "").trim() ||
        inferFinancialYear(getReferenceId(item.scheme_id ?? item.scheme));
      if (year) years.add(year);
    });
    blockAllotments.forEach((item) => {
      const year = String(item.financial_year ?? "").trim();
      if (year) years.add(year);
    });
    years.add(CURRENT_FINANCIAL_YEAR);
    const sortedYears = [...years].sort((first, second) => {
      if (first === CURRENT_FINANCIAL_YEAR) return -1;
      if (second === CURRENT_FINANCIAL_YEAR) return 1;
      return first.localeCompare(second);
    });
    return sortedYears;
  }, [districtAllotments, blockAllotments]);

  const blockNameSet = useMemo(
    () => new Set(blockOptions.map((name) => name.trim().toLowerCase())),
    [blockOptions]
  );

  const allotmentsForDistrict = useMemo(
    () => {
      const districtTag = `${district.toLowerCase()} (district)`;
      return blockAllotments.filter((item) => {
        const block = String(item.block || "").trim().toLowerCase();
        const attributedToDistrict = [item.created_by, item.updated_by].some(
          (value) =>
            String(value || "").trim().toLowerCase().startsWith(districtTag)
        );
        return (
          (block && blockNameSet.has(block)) ||
          attributedToDistrict
        );
      });
    },
    [blockAllotments, blockNameSet, district]
  );

  const rows = useMemo(() => {
    const targetsByComponent = new Map();

    districtAllotments.forEach((item) => {
      const itemDistrict = getDistrictName(item.district);
      if (itemDistrict && itemDistrict.toLowerCase() !== district.toLowerCase()) {
        return;
      }

      const schemeId = getReferenceId(item.scheme_id ?? item.scheme);
      const componentId = getReferenceId(item.component_id ?? item.component);
      if (!schemeId || !componentId) return;

      const relatedYears = [
        ...new Set(
          allotmentsForDistrict
            .filter(
              (allotment) =>
                getReferenceId(allotment.scheme_id) === schemeId &&
                getReferenceId(allotment.component_id) === componentId
            )
            .map((allotment) =>
              String(allotment.financial_year ?? "").trim()
            )
            .filter(Boolean)
        ),
      ];
      const rowFinancialYear =
        String(item.financial_year ?? "").trim() ||
        (relatedYears.length === 1 ? relatedYears[0] : "") ||
        inferFinancialYear(schemeId) ||
        CURRENT_FINANCIAL_YEAR;
      if (financialYear !== "All" && rowFinancialYear !== financialYear) return;

      const key = `${schemeId}::${componentId}::${rowFinancialYear}`;
      const target = targetsByComponent.get(key) || {
        schemeId,
        componentId,
        financialYear: rowFinancialYear,
        annualPhysical: 0,
        annualFinancial: 0,
        availPhysical: 0,
        availFinancial: 0,
        hasAvailPhysical: false,
        hasAvailFinancial: false,
        schemeName: "",
        componentName: "",
        unit: "",
      };
      target.annualPhysical += toNumber(item.allot_physical_target);
      target.annualFinancial += toNumber(item.allot_financial_target);
      if (hasAvailValue(item.avail_phy_allo)) {
        target.hasAvailPhysical = true;
        target.availPhysical += toNumber(item.avail_phy_allo);
      }
      if (hasAvailValue(item.avail_fin_allo)) {
        target.hasAvailFinancial = true;
        // avail_fin_allo is in rupees, same unit as allot_financial_target.
        target.availFinancial += toNumber(item.avail_fin_allo);
      }
      target.schemeName = target.schemeName || item.scheme_name || "";
      target.componentName = target.componentName || item.component_name || "";
      target.unit = target.unit || item.unit || item.component_unit || "";
      targetsByComponent.set(key, target);
    });

    allotmentsForDistrict.forEach((item) => {
      const schemeId = getReferenceId(item.scheme_id);
      const componentId = getReferenceId(item.component_id);
      const rowFinancialYear = String(item.financial_year ?? "").trim();
      if (
        !schemeId ||
        !componentId ||
        !rowFinancialYear ||
        (financialYear !== "All" && rowFinancialYear !== financialYear) ||
        (month !== "All" &&
          normalizeMonth(item.month) !== normalizeMonth(month))
      ) {
        return;
      }

      const key = `${schemeId}::${componentId}::${rowFinancialYear}`;
      if (!targetsByComponent.has(key)) {
        targetsByComponent.set(key, {
          schemeId,
          componentId,
          financialYear: rowFinancialYear,
          annualPhysical: 0,
          annualFinancial: 0,
          availPhysical: 0,
          availFinancial: 0,
          hasAvailPhysical: false,
          hasAvailFinancial: false,
          schemeName: schemeId,
          componentName: componentId,
          unit: "",
        });
      }
    });

    return [...targetsByComponent.values()].flatMap((target) => {
      const {
        schemeId,
        componentId,
        financialYear: rowFinancialYear,
        annualPhysical,
        annualFinancial,
      } = target;
      const yearAllotments = allotmentsForDistrict.filter(
        (item) =>
          String(item.financial_year ?? "").trim() === rowFinancialYear &&
          getReferenceId(item.scheme_id) === schemeId &&
          getReferenceId(item.component_id) === componentId
      );
      const monthlyAllotments = yearAllotments
        .filter(
          (item) =>
            month === "All" ||
            normalizeMonth(item.month) === normalizeMonth(month)
        )
        .sort((first, second) => toNumber(second.id) - toNumber(first.id));
      const committedPhysical = yearAllotments.reduce(
        (total, item) => total + toNumber(item.allot_physical_target),
        0
      );
      const committedFinancial = yearAllotments.reduce(
        (total, item) => total + toNumber(item.allot_financial_target),
        0
      );

      const baseRow = {
        targetKey: `${schemeId}::${componentId}::${rowFinancialYear}`,
        schemeId,
        financialYear: rowFinancialYear,
        schemeName: target.schemeName || schemeId || "Unknown scheme",
        componentId,
        componentName: target.componentName || componentId,
        unit: target.unit || "Unit",
        annualPhysical,
        annualFinancial,
        // Balance (available) comes from avail_phy_allo/avail_fin_allo on
        // the district API when present, for every block row of this
        // scheme/component; otherwise annual target - block allotted.
        // Keep the API balance in rupees for display. Derive lakh units only
        // for validation against block allotment inputs, which use lakhs.
        balancePhysical: target.hasAvailPhysical
          ? toNumber(target.availPhysical)
          : Math.max(annualPhysical - committedPhysical, 0),
        balanceFinancial: target.hasAvailFinancial
          ? toNumber(target.availFinancial)
          : Math.max(annualFinancial - committedFinancial * 100000, 0),
        balanceFinancialLakhs: target.hasAvailFinancial
          ? toNumber(target.availFinancial) / 100000
          : Math.max(annualFinancial / 100000 - committedFinancial, 0),
        monthlyAllotments,
      };

      const allotmentRows = monthlyAllotments.map((allocation) => ({
        ...baseRow,
        key: `${baseRow.targetKey}::${allocation.id}`,
        allocation,
        isNew: false,
      }));

      if (!isReadOnlyFilter || allotmentRows.length === 0) {
        allotmentRows.push({
          ...baseRow,
          key: `${baseRow.targetKey}::new::${month}`,
          allocation: null,
          isNew: true,
        });
      }

      return allotmentRows;
    });
  }, [
    districtAllotments,
    allotmentsForDistrict,
    financialYear,
    month,
    district,
    isReadOnlyFilter,
  ]);

  const selectedMonthAllotments = useMemo(
    () =>
      allotmentsForDistrict.filter(
        (item) =>
          (financialYear === "All" ||
            String(item.financial_year ?? "").trim() === financialYear) &&
          (month === "All" ||
            normalizeMonth(item.month) === normalizeMonth(month))
      ),
    [allotmentsForDistrict, financialYear, month]
  );

  const totals = useMemo(
    () => {
      const targets = new Map(rows.map((row) => [row.targetKey, row]));
      const uniqueTargets = [...targets.values()];
      return {
      physical: uniqueTargets.reduce((total, row) => total + row.annualPhysical, 0),
      financial: uniqueTargets.reduce(
        (total, row) => total + row.annualFinancial,
        0
      ),
      allotted:
        selectedMonthAllotments.reduce(
          (total, item) => total + toNumber(item.allot_financial_target),
          0
        ),
      };
    },
    [rows, selectedMonthAllotments]
  );

  const getEntry = (row) => {
    if (drafts[row.key]) return drafts[row.key];
    const existing = row.allocation;
    const allocatedBlocks = new Set(
      row.monthlyAllotments.map((item) =>
        String(item.block || "").trim().toLowerCase()
      )
    );
    const availableBlock = blockOptions.find(
      (block) => !allocatedBlocks.has(block.trim().toLowerCase())
    );
    return {
      block: existing?.block || availableBlock || "",
      physical: existing ? String(existing.allot_physical_target ?? "") : "",
      financial: existing
        ? String(existing.allot_financial_target ?? "")
        : "",
      billDate: existing?.bill_date?.slice(0, 10) || todayAsDateInput(),
    };
  };

  const getExistingAllotment = (row, block) =>
    row.allocation ||
    row.monthlyAllotments.find(
      (item) =>
        String(item.block || "").trim().toLowerCase() ===
        String(block || "").trim().toLowerCase()
    );

  const updateEntry = (row, field, value) => {
    setDrafts((previous) => ({
      ...previous,
      [row.key]: {
        ...getEntry(row),
        [field]: value,
      },
    }));
    setError("");
    setSuccess("");
  };

  const handleBlockChange = (row, block) => {
    const currentEntry = getEntry(row);
    const existing = row.allocation || getExistingAllotment(row, block);
    setDrafts((previous) => ({
      ...previous,
      [row.key]: {
        block,
        physical: row.allocation
          ? currentEntry.physical
          : existing
          ? String(existing.allot_physical_target ?? "")
          : "",
        financial: row.allocation
          ? currentEntry.financial
          : existing
          ? String(existing.allot_financial_target ?? "")
          : "",
        billDate: row.allocation
          ? currentEntry.billDate
          : existing?.bill_date?.slice(0, 10) || todayAsDateInput(),
      },
    }));
    setError("");
    setSuccess("");
  };

  const handleYearChange = (event) => {
    setFinancialYear(event.target.value);
    setDrafts({});
    setError("");
    setSuccess("");
  };

  const handleMonthChange = (event) => {
    setMonth(event.target.value);
    setDrafts({});
    setError("");
    setSuccess("");
  };

  const saveAllotment = async (row) => {
    const entry = getEntry(row);
    const existing = getExistingAllotment(row, entry.block);
    const physical = Number(entry.physical);
    const financialLakhs = Number(entry.financial);

    if (!entry.block || !entry.billDate) {
      setError("Select a block and bill date before saving.");
      return;
    }
    if (
      entry.physical === "" ||
      entry.financial === "" ||
      !Number.isFinite(physical) ||
      !Number.isFinite(financialLakhs) ||
      physical <= 0 ||
      financialLakhs <= 0
    ) {
      setError("Enter valid positive physical and financial allotment values.");
      return;
    }

    const physicalLimit =
      row.balancePhysical + toNumber(existing?.allot_physical_target);
    const financialLimit =
      row.balanceFinancialLakhs + toNumber(existing?.allot_financial_target);
    if (physical > physicalLimit + 0.000001) {
      setError(
        `${row.componentName}: physical allotment exceeds the remaining target (${formatNumber(physicalLimit)} ${row.unit}).`
      );
      return;
    }
    if (financialLakhs > financialLimit + 0.000001) {
      setError(
        `${row.componentName}: financial allotment exceeds the remaining budget (${formatNumber(financialLimit)} lakh).`
      );
      return;
    }

    const payload = {
      scheme_id: row.schemeId,
      component_id: row.componentId,
      block: entry.block,
      financial_year: row.financialYear,
      month,
      allot_physical_target: physical.toFixed(5),
      allot_financial_target: financialLakhs.toFixed(5),
      bill_date: entry.billDate,
    };

    setSavingKey(row.key);
    setError("");
    setSuccess("");
    try {
      await requestApi(BLOCK_ALLOTMENTS_API, {
        method: existing ? "PUT" : "POST",
        body: JSON.stringify(
          existing ? { id: existing.id, ...payload } : payload
        ),
      });
      setSuccess(
        `${row.componentName} allotment ${existing ? "updated" : "saved"} successfully.`
      );
      setDrafts((previous) => {
        const next = { ...previous };
        delete next[row.key];
        return next;
      });
      await refreshBlockAllotments();
    } catch (saveError) {
      setError(saveError.message || "Unable to save this block allotment.");
    } finally {
      setSavingKey("");
    }
  };

  const deleteAllotment = async (row, existing) => {
    if (!window.confirm(`Delete the ${row.componentName} allotment for ${existing.block}?`)) {
      return;
    }
    setDeletingId(existing.id);
    setError("");
    setSuccess("");
    try {
      await requestApi(BLOCK_ALLOTMENTS_API, {
        method: "DELETE",
        body: JSON.stringify({ allotment_ids: [existing.id] }),
      });
      setSuccess("Block allotment deleted successfully.");
      setDrafts((previous) => {
        const next = { ...previous };
        delete next[row.key];
        return next;
      });
      await refreshBlockAllotments();
    } catch (deleteError) {
      setError(deleteError.message || "Unable to delete this block allotment.");
    } finally {
      setDeletingId(null);
    }
  };

  const renderPageBody = () => {
    if (authLoading || loading) {
      return (
        <div className="bba-state">
          <Spinner animation="border" role="status" />
          <span>Loading block budget data...</span>
        </div>
      );
    }

    return (
      <>
        {error && (
          <Alert variant="danger" dismissible onClose={() => setError("")}>
            {error}
          </Alert>
        )}
        {allotmentsError && (
          <Alert variant="danger" dismissible onClose={() => setAllotmentsError("")}>
            {allotmentsError}
          </Alert>
        )}
        {success && (
          <Alert variant="success" dismissible onClose={() => setSuccess("")}>
            {success}
          </Alert>
        )}
        {isReadOnlyFilter && (
          <Alert variant="info" className="bba-filter-notice">
            Select a specific financial year and month to create, edit, or delete an allotment.
          </Alert>
        )}

        <section className="bba-hero">
          <div>
            <span className="bba-eyebrow">DISTRICT FINANCE • {district || "District"}</span>
            <h1>Block Budget Allotment</h1>
            <p>Review district targets and allot physical and financial budgets to blocks.</p>
          </div>
          <Badge bg="light" text="primary" className="bba-session-badge">
            {financialYear}
          </Badge>
        </section>

        <Card className="bba-filter-card">
          <Card.Body>
            <Row className="g-3 align-items-end">
              <Col xs={12} sm={6} md={4}>
                <Form.Label htmlFor="bba-financial-year">Financial Year</Form.Label>
                <Form.Select
                  id="bba-financial-year"
                  value={financialYear}
                  onChange={handleYearChange}
                >
                  <option value="All">All Financial Years</option>
                  {financialYearOptions.map((year) => (
                    <option key={year} value={year}>{year}</option>
                  ))}
                </Form.Select>
              </Col>
              <Col xs={12} sm={6} md={4}>
                <Form.Label htmlFor="bba-month">Month</Form.Label>
                <Form.Select
                  id="bba-month"
                  value={month}
                  onChange={handleMonthChange}
                >
                  <option value="All">All Months</option>
                  {MONTHS.map((monthName) => (
                    <option key={monthName} value={monthName}>{monthName}</option>
                  ))}
                </Form.Select>
              </Col>
              <Col xs={12} md={4} className="bba-filter-context">
                <span>
                  <FaCalendarAlt /> Showing {month} / {financialYear} for {district || "your district"}
                </span>
                <Button
                  variant="outline-primary"
                  onClick={refreshBlockAllotments}
                  disabled={allotmentsLoading}
                >
                  {allotmentsLoading
                    ? <Spinner size="sm" animation="border" />
                    : <FaSyncAlt />}
                  <span className="ms-2">Refresh</span>
                </Button>
              </Col>
            </Row>
          </Card.Body>
        </Card>

        <Row className="g-3 bba-summary-row">
          <Col xs={12} md={4}>
            <Card className="bba-summary-card bba-physical-card">
              <Card.Body>
                <span className="bba-summary-icon"><FaChartLine /></span>
                <div>
                  <span className="bba-summary-label">Total Physical Target</span>
                  <strong>{formatNumber(totals.physical)}</strong>
                  <small>Across components in {financialYear}</small>
                </div>
              </Card.Body>
            </Card>
          </Col>
          <Col xs={12} md={4}>
            <Card className="bba-summary-card bba-financial-card">
              <Card.Body>
                <span className="bba-summary-icon"><FaLandmark /></span>
                <div>
                  <span className="bba-summary-label">Total Financial Budget (₹)</span>
                  <strong>₹ {formatNumber(totals.financial)}</strong>
                  <small>District component budget API value</small>
                </div>
              </Card.Body>
            </Card>
          </Col>
          <Col xs={12} md={4}>
            <Card className="bba-summary-card bba-allotted-card">
              <Card.Body>
                <span className="bba-summary-icon"><FaCoins /></span>
                <div>
                  <span className="bba-summary-label">Allotted Budget (₹ Lakh)</span>
                  <strong>₹ {formatNumber(totals.allotted)} L</strong>
                  <small>{month} block allotments</small>
                </div>
              </Card.Body>
            </Card>
          </Col>
        </Row>

        <Card className="bba-table-card">
          <Card.Header className="bba-table-heading">
            <div>
              <span className="bba-table-kicker">ALLOCATION REGISTER</span>
              <h2>Scheme and Component Targets</h2>
            </div>
            <div className="bba-table-status">
              {allotmentsLoading && (
                <><Spinner size="sm" animation="border" /> Refreshing records</>
              )}
              {!allotmentsLoading && <span>{rows.length} allotment rows</span>}
            </div>
          </Card.Header>
          <div className="bba-table-scroll">
            <Table className="bba-table mb-0">
              <thead>
                <tr>
                  <th rowSpan={2}>S.No.</th>
                  <th rowSpan={2}>Scheme</th>
                  <th rowSpan={2}>Component</th>
                  <th colSpan={3}>Physical Target (Unit)</th>
                  <th colSpan={2}>District Financial Budget (₹)</th>
                  <th>Block Allotment (₹ Lakh)</th>
                  <th rowSpan={2}>Block</th>
                  <th rowSpan={2}>Bill Date</th>
                  <th rowSpan={2}>Action</th>
                </tr>
                <tr>
                  <th>Annual Physical Target</th>
                  <th>Balance Physical Target</th>
                  <th>To be Allotted</th>
                  <th>Annual Financial Target</th>
                  <th>Balance Financial Target</th>
                  <th>To be Allotted</th>
                </tr>
              </thead>
              <tbody>
                {allotmentsError ? (
                  <tr>
                    <td colSpan={12} className="bba-empty-cell">
                      Allotment records could not be loaded.
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={12} className="bba-empty-cell">
                      No scheme components or district targets were found for {financialYear}.
                    </td>
                  </tr>
                ) : (
                  rows.map((row, index) => {
                    const entry = getEntry(row);
                    const existing = getExistingAllotment(row, entry.block);
                    const rowSaving = savingKey === row.key;
                    const canEditRow =
                      blockOptions.length > 0 || Boolean(row.allocation?.block);
                    return (
                      <tr key={row.key}>
                        <td className="bba-sno">{index + 1}</td>
                        <td className="bba-scheme-cell">{row.schemeName}</td>
                        <td>
                          <strong className="bba-component-name">{row.componentName}</strong>
                          <small className="bba-unit">{row.unit}</small>
                        </td>
                        <td className="text-end">{formatNumber(row.annualPhysical)}</td>
                        <td className="text-end">
                          <span className={row.balancePhysical <= 0 ? "bba-balance-empty" : ""}>
                            {formatNumber(row.balancePhysical)}
                          </span>
                        </td>
                        <td>
                          <Form.Control
                            type="number"
                            min="0"
                            step="0.00001"
                            aria-label={`${row.componentName} physical allotment`}
                            value={entry.physical}
                            onChange={(event) => updateEntry(row, "physical", event.target.value)}
                            disabled={allotmentsLoading || !canEditRow || rowSaving || isReadOnlyFilter}
                            className="bba-number-input"
                          />
                        </td>
                        <td className="text-end">{formatNumber(row.annualFinancial)}</td>
                        <td className="text-end">
                          <span className={row.balanceFinancial <= 0 ? "bba-balance-empty" : ""}>
                            {formatNumber(row.balanceFinancial)}
                          </span>
                        </td>
                        <td>
                          <Form.Control
                            type="number"
                            min="0"
                            step="0.00001"
                            aria-label={`${row.componentName} financial allotment in lakh`}
                            value={entry.financial}
                            onChange={(event) => updateEntry(row, "financial", event.target.value)}
                            disabled={allotmentsLoading || !canEditRow || rowSaving || isReadOnlyFilter}
                            className="bba-number-input"
                          />
                        </td>
                        <td>
                          <Form.Select
                            aria-label={`${row.componentName} block`}
                            value={entry.block}
                            onChange={(event) => handleBlockChange(row, event.target.value)}
                            disabled={allotmentsLoading || !canEditRow || rowSaving || isReadOnlyFilter}
                            className="bba-block-select"
                          >
                            <option value="">Select block</option>
                            {row.allocation?.block &&
                              !blockOptions.some(
                                (block) =>
                                  block.toLowerCase() ===
                                  String(row.allocation.block).toLowerCase()
                              ) && (
                                <option value={row.allocation.block}>
                                  {row.allocation.block}
                                </option>
                              )}
                            {blockOptions.map((block) => (
                              <option key={block} value={block}>{block}</option>
                            ))}
                          </Form.Select>
                        </td>
                        <td>
                          <Form.Control
                            type="date"
                            aria-label={`${row.componentName} bill date`}
                            value={entry.billDate}
                            onChange={(event) => updateEntry(row, "billDate", event.target.value)}
                            disabled={allotmentsLoading || !canEditRow || rowSaving || isReadOnlyFilter}
                            className="bba-date-input"
                          />
                        </td>
                        <td>
                          <div className="bba-actions">
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => saveAllotment(row)}
                              disabled={
                                allotmentsLoading ||
                                rowSaving ||
                                !canEditRow ||
                                isReadOnlyFilter ||
                                !row.balancePhysical && !existing ||
                                !row.balanceFinancial && !existing
                              }
                            >
                              {rowSaving
                                ? <Spinner size="sm" animation="border" />
                                : <><FaSave className="me-1" />{existing ? "Update" : "Allot"}</>}
                            </Button>
                            {existing && (
                              <Button
                                variant="outline-danger"
                                size="sm"
                                title="Delete this allotment"
                                onClick={() => deleteAllotment(row, existing)}
                                disabled={deletingId === existing.id || rowSaving || isReadOnlyFilter}
                              >
                                {deletingId === existing.id
                                  ? <Spinner size="sm" animation="border" />
                                  : <FaTrash />}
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
          {!blockOptions.length && !loading && (
            <Card.Footer className="bba-footer-note">
              No blocks were returned for {district}. Block allotments are unavailable.
            </Card.Footer>
          )}
        </Card>
      </>
    );
  };

  return (
    <div className="dashboard-container bba-dashboard">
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
        <Container fluid className="dashboard-box bba-page">
          {renderPageBody()}
        </Container>
      </div>
    </div>
  );
};

export default BudgetBlockAllotment;
