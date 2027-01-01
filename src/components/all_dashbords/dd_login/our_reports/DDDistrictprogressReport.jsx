import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  Container,
  Form,
  Spinner,
  Table,
} from "react-bootstrap";
import {
  FaBuilding,
  FaExclamationTriangle,
  FaFish,
  FaMapMarkerAlt,
  FaMoneyBillWave,
  FaSeedling,
  FaSyncAlt,
  FaUsers,
} from "react-icons/fa";
import DDLeftnav from "../DDLeftnav";
import DDTopNav from "../DDTopNav";
import { useAuth } from "../../../../context/AuthContext";
import { apiUrl } from "../../../../api";
import "./DDDistrictprogressReport.css";

const REPORT_API = apiUrl("administrative-district-progress-report/");
const DISTRICT_API = apiUrl("district-list/");

const toNumber = (value) => {
  if (value === null || value === undefined || value === "") return 0;
  const parsed = Number(String(value).replace(/,/g, "").replace(/[₹\s]/g, ""));
  return Number.isFinite(parsed) ? parsed : 0;
};

const formatQuantity = (value) =>
  toNumber(value).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const formatCount = (value) =>
  toNumber(value).toLocaleString("en-IN", {
    maximumFractionDigits: 0,
  });

const formatCurrency = (value) =>
  `₹ ${toNumber(value).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const normalizeDistrict = (value) => {
  const name = String(value || "").trim().replace(/\s+/g, " ").toLowerCase();
  if (name === "nanital" || name === "nainital") return "nainital";
  return name;
};

const sumNumeric = (value) => {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value === "string") {
    const parsed = Number(value.replace(/,/g, "").replace(/[₹\s]/g, ""));
    return Number.isFinite(parsed) ? parsed : 0;
  }
  if (Array.isArray(value)) {
    return value.reduce((sum, item) => sum + sumNumeric(item), 0);
  }
  if (value && typeof value === "object") {
    return Object.values(value).reduce(
      (sum, item) => sum + sumNumeric(item),
      0
    );
  }
  return 0;
};

const districtScore = (row) => sumNumeric(row);

const normalizeSection = (section, keys) =>
  keys.reduce((accumulator, key) => {
    accumulator[key] = toNumber(section?.[key]);
    return accumulator;
  }, {});

const normalizeSummary = (summary) => {
  const fish = { ...(summary || {}), ...(summary?.fish_production || {}) };
  const hatcheries = {
    ...(summary || {}),
    ...(summary?.hatchery_summary || {}),
  };
  const seedProduction = {
    ...(summary || {}),
    ...(summary?.hatchery_seed_production || {}),
  };
  const seedDistribution = {
    ...(summary || {}),
    ...(summary?.hatchery_seed_distribution || {}),
  };
  const societies = { ...(summary || {}), ...(summary?.society_summary || {}) };
  const farmers = { ...(summary || {}), ...(summary?.farmer_summary || {}) };

  return {
    fish_production: normalizeSection(fish, [
      "total_pang",
      "total_carp",
      "total_trout",
    ]),
    hatchery_summary: normalizeSection(hatcheries, [
      "total_hatcheries",
      "active_hatcheries",
      "approved_hatcheries",
      "pending_hatcheries",
    ]),
    hatchery_seed_production: normalizeSection(seedProduction, [
      "total_spawn",
      "total_fry",
      "total_advance_fry",
      "total_fingerling",
      "total_received_eggs",
      "total_fertilized_eggs",
    ]),
    hatchery_seed_distribution: normalizeSection(seedDistribution, [
      "total_spawn",
      "total_spawn_amount",
      "total_fry",
      "total_fry_amount",
      "total_advanced_fry",
      "total_advanced_fry_amount",
      "total_fingerling",
      "total_fingerling_amount",
    ]),
    society_summary: normalizeSection(societies, ["total_societies"]),
    farmer_summary: normalizeSection(farmers, [
      "total_farmers",
      "approved_farmers",
      "pending_farmers",
    ]),
  };
};

const emptySummary = () => normalizeSummary({});

const extractDistrictList = (payload) => {
  const candidates = [
    payload,
    payload?.data,
    payload?.results,
    payload?.data?.data,
  ];
  for (const candidate of candidates) {
    if (Array.isArray(candidate)) return candidate;
    if (candidate && Array.isArray(candidate.districts)) {
      return candidate.districts;
    }
  }
  return [];
};

const extractReportData = (payload) => {
  const root =
    payload?.data && typeof payload.data === "object" && !Array.isArray(payload.data)
      ? payload.data
      : payload;
  const districts = Array.isArray(root?.district_wise_summary)
    ? root.district_wise_summary
    : Array.isArray(root?.data?.district_wise_summary)
      ? root.data.district_wise_summary
      : [];
  return {
    overall: root?.overall_summary || root?.data?.overall_summary || {},
    districts,
  };
};

const buildDistrictRows = (districtList, reportRows) => {
  const reportByKey = new Map();

  reportRows.forEach((row) => {
    const key = normalizeDistrict(row?.district || row?.district_name);
    if (!key) return;
    const existing = reportByKey.get(key);
    if (!existing || districtScore(row) > districtScore(existing)) {
      reportByKey.set(key, row);
    }
  });

  const list = districtList
    .map((item, index) => {
      const name = String(
        item?.district || item?.district_name || item?.name || ""
      ).trim();
      return {
        id: item?.id ?? index,
        name,
        key: normalizeDistrict(name),
      };
    })
    .filter((item) => item.name);

  const keys = new Set([...list.map((item) => item.key), ...reportByKey.keys()]);

  return [...keys]
    .map((key) => {
      const listItem = list.find((item) => item.key === key);
      const reportRow = reportByKey.get(key);
      return {
        id: listItem?.id ?? reportRow?.id ?? key,
        name: listItem?.name || reportRow?.district || reportRow?.district_name || key,
        key,
        summary: normalizeSummary(reportRow),
        hasReport: Boolean(reportRow),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
};

const readJson = async (response) => {
  try {
    return await response.json();
  } catch {
    return {};
  }
};

const getErrorMessage = (data, fallback) => {
  const message = data?.message || data?.detail || data?.error;
  if (typeof message === "string") return message;
  return message ? JSON.stringify(message) : fallback;
};

const Metric = ({ label, value, hint }) => (
  <div className="dpr-metric">
    <span>{label}</span>
    <strong>{value}</strong>
    {hint ? <small>{hint}</small> : null}
  </div>
);

const SummaryCard = ({ icon, tone, kicker, title, children }) => (
  <Card className={`dpr-summary-card dpr-summary-card--${tone}`}>
    <Card.Header className="dpr-summary-head">
      <span className="dpr-summary-icon">{icon}</span>
      <div>
        <span className="dpr-summary-kicker">{kicker}</span>
        <h2>{title}</h2>
      </div>
    </Card.Header>
    <Card.Body className="dpr-summary-body">{children}</Card.Body>
  </Card>
);

const MiniMetric = ({ label, value }) => (
  <div className="dpr-mini-metric">
    <span>{label}</span>
    <strong>{value}</strong>
  </div>
);

const DistrictFocus = ({ row }) => {
  const summary = row.summary;
  const hatcheryTotal = summary.hatchery_summary.total_hatcheries;
  const approvedHatcheries = summary.hatchery_summary.approved_hatcheries;
  const hatcheryApprovedPercent = hatcheryTotal
    ? Math.min(100, Math.round((approvedHatcheries / hatcheryTotal) * 100))
    : 0;

  const farmerTotal = summary.farmer_summary.total_farmers;
  const approvedFarmers = summary.farmer_summary.approved_farmers;
  const farmerApprovedPercent = farmerTotal
    ? Math.min(100, Math.round((approvedFarmers / farmerTotal) * 100))
    : 0;

  return (
    <section className="dpr-focus">
      <div className="dpr-focus-head">
        <div>
          <span className="dpr-kicker">District focus</span>
          <h2>{row.name}</h2>
        </div>
        <Badge
          bg={row.hasReport ? "success" : "secondary"}
          text={row.hasReport ? "light" : "dark"}
        >
          {row.hasReport ? "Report data available" : "No report data"}
        </Badge>
      </div>

      <div className="dpr-focus-grid">
        <div className="dpr-focus-card">
          <h3>
            <FaFish /> Fish Production
          </h3>
          <div className="dpr-mini-metrics">
            <MiniMetric
              label="Pang"
              value={formatQuantity(summary.fish_production.total_pang)}
            />
            <MiniMetric
              label="Carp"
              value={formatQuantity(summary.fish_production.total_carp)}
            />
            <MiniMetric
              label="Trout"
              value={formatQuantity(summary.fish_production.total_trout)}
            />
          </div>
        </div>

        <div className="dpr-focus-card">
          <h3>
            <FaBuilding /> Hatcheries
          </h3>
          <div className="dpr-mini-metrics">
            <MiniMetric
              label="Total"
              value={formatCount(summary.hatchery_summary.total_hatcheries)}
            />
            <MiniMetric
              label="Active"
              value={formatCount(summary.hatchery_summary.active_hatcheries)}
            />
            <MiniMetric
              label="Approved"
              value={formatCount(summary.hatchery_summary.approved_hatcheries)}
            />
            <MiniMetric
              label="Pending"
              value={formatCount(summary.hatchery_summary.pending_hatcheries)}
            />
          </div>
          <div className="dpr-bar">
            <span
              className="is-approved"
              style={{ width: `${hatcheryApprovedPercent}%` }}
            />
          </div>
          <div className="dpr-bar-legend">
            <span>Approved {hatcheryApprovedPercent}%</span>
            <span>Total {formatCount(hatcheryTotal)}</span>
          </div>
        </div>

        <div className="dpr-focus-card">
          <h3>
            <FaSeedling /> Seed Production
          </h3>
          <div className="dpr-mini-metrics">
            <MiniMetric
              label="Spawn"
              value={formatQuantity(summary.hatchery_seed_production.total_spawn)}
            />
            <MiniMetric
              label="Fry"
              value={formatQuantity(summary.hatchery_seed_production.total_fry)}
            />
            <MiniMetric
              label="Advance Fry"
              value={formatQuantity(
                summary.hatchery_seed_production.total_advance_fry
              )}
            />
            <MiniMetric
              label="Fingerling"
              value={formatQuantity(
                summary.hatchery_seed_production.total_fingerling
              )}
            />
            <MiniMetric
              label="Received Eggs"
              value={formatQuantity(
                summary.hatchery_seed_production.total_received_eggs
              )}
            />
            <MiniMetric
              label="Fertilized Eggs"
              value={formatQuantity(
                summary.hatchery_seed_production.total_fertilized_eggs
              )}
            />
          </div>
        </div>

        <div className="dpr-focus-card">
          <h3>
            <FaMoneyBillWave /> Seed Distribution
          </h3>
          <div className="dpr-mini-metrics">
            <MiniMetric
              label="Spawn"
              value={formatQuantity(summary.hatchery_seed_distribution.total_spawn)}
            />
            <MiniMetric
              label="Spawn Amount"
              value={formatCurrency(
                summary.hatchery_seed_distribution.total_spawn_amount
              )}
            />
            <MiniMetric
              label="Fry"
              value={formatQuantity(summary.hatchery_seed_distribution.total_fry)}
            />
            <MiniMetric
              label="Fry Amount"
              value={formatCurrency(
                summary.hatchery_seed_distribution.total_fry_amount
              )}
            />
            <MiniMetric
              label="Advanced Fry"
              value={formatQuantity(
                summary.hatchery_seed_distribution.total_advanced_fry
              )}
            />
            <MiniMetric
              label="Advanced Fry Amount"
              value={formatCurrency(
                summary.hatchery_seed_distribution.total_advanced_fry_amount
              )}
            />
            <MiniMetric
              label="Fingerling"
              value={formatQuantity(
                summary.hatchery_seed_distribution.total_fingerling
              )}
            />
            <MiniMetric
              label="Fingerling Amount"
              value={formatCurrency(
                summary.hatchery_seed_distribution.total_fingerling_amount
              )}
            />
          </div>
        </div>

        <div className="dpr-focus-card dpr-focus-card--wide">
          <h3>
            <FaUsers /> Society & Farmers
          </h3>
          <div className="dpr-mini-metrics">
            <MiniMetric
              label="Societies"
              value={formatCount(summary.society_summary.total_societies)}
            />
            <MiniMetric
              label="Total Farmers"
              value={formatCount(summary.farmer_summary.total_farmers)}
            />
            <MiniMetric
              label="Approved Farmers"
              value={formatCount(summary.farmer_summary.approved_farmers)}
            />
            <MiniMetric
              label="Pending Farmers"
              value={formatCount(summary.farmer_summary.pending_farmers)}
            />
          </div>
          <div className="dpr-bar">
            <span
              className="is-approved"
              style={{ width: `${farmerApprovedPercent}%` }}
            />
          </div>
          <div className="dpr-bar-legend">
            <span>Approved {farmerApprovedPercent}%</span>
            <span>Total {formatCount(farmerTotal)}</span>
          </div>
        </div>
      </div>
    </section>
  );
};

const DDDistrictprogressReport = ({ LeftNav = DDLeftnav, TopNav = DDTopNav }) => {
  const { authenticatedFetch } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const [selectedDistrict, setSelectedDistrict] = useState("all");
  const [overallSummary, setOverallSummary] = useState(emptySummary);
  const [districtRows, setDistrictRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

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

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) {
        setRefreshing(true);
        setError("");
        setNotice("");
      }

      try {
        const [reportResult, districtResult] = await Promise.allSettled([
          authenticatedFetch(REPORT_API),
          authenticatedFetch(DISTRICT_API),
        ]);

        if (reportResult.status === "rejected") {
          throw new Error(
            reportResult.reason?.message || "Unable to fetch district progress report."
          );
        }

        const reportResponse = reportResult.value;
        const reportPayload = await readJson(reportResponse);

        if (!reportResponse.ok) {
          throw new Error(
            getErrorMessage(
              reportPayload,
              `District progress report request failed (${reportResponse.status}).`
            )
          );
        }

        if (reportPayload?.success === false) {
          throw new Error(
            reportPayload?.message ||
              "Unable to fetch district progress report."
          );
        }

        const { overall, districts: reportDistricts } =
          extractReportData(reportPayload);

        let districtList = [];

        if (districtResult.status === "fulfilled") {
          const districtResponse = districtResult.value;
          const districtPayload = await readJson(districtResponse);

          if (districtResponse.ok) {
            districtList = extractDistrictList(districtPayload);
          } else {
            setNotice(
              getErrorMessage(
                districtPayload,
                "District list could not be loaded. Showing districts from the report."
              )
            );
          }
        } else {
          setNotice(
            "District list could not be loaded. Showing districts from the report."
          );
        }

        setOverallSummary(normalizeSummary(overall));
        const nextRows = buildDistrictRows(districtList, reportDistricts);
        setDistrictRows(nextRows);
        setSelectedDistrict((current) =>
          current !== "all" &&
          !nextRows.some((row) => row.key === normalizeDistrict(current))
            ? "all"
            : current
        );
      } catch (err) {
        setError(err.message || "Unable to load district progress report.");
      } finally {
        if (isRefresh) setRefreshing(false);
        else setLoading(false);
      }
    },
    [authenticatedFetch]
  );

  useEffect(() => {
    (async () => {
      await loadData();
    })();
  }, [loadData]);

  const districtOptions = useMemo(
    () => districtRows.map((row) => ({ id: row.id, name: row.name })),
    [districtRows]
  );

  const visibleRows = useMemo(() => {
    if (selectedDistrict === "all") return districtRows;
    return districtRows.filter(
      (row) => row.key === normalizeDistrict(selectedDistrict)
    );
  }, [districtRows, selectedDistrict]);

  const selectedRow = visibleRows[0] || null;
  const isFiltered = selectedDistrict !== "all";

  return (
    <div className="dashboard-container dpr-page">
      <LeftNav
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        isMobile={isMobile}
        isTablet={isTablet}
      />
      <div className="main-content-dash">
        <TopNav toggleSidebar={toggleSidebar} />
        <Container fluid className="dashboard-box dpr-shell">
          <header className="dpr-header">
            <div className="dpr-header-copy">
              <span className="dpr-eyebrow">DD Administrative Report</span>
              <h1>District Progress Report</h1>
              <p>
                Fisheries production, hatcheries, seed movement and farmer reach
                across districts.
              </p>
            </div>
            <div className="dpr-header-actions">
              <Badge bg="light" text="dark" className="dpr-header-badge">
                <FaMapMarkerAlt className="me-1" />
                {isFiltered ? selectedDistrict : "All districts"}
              </Badge>
              <Button
                className="dpr-refresh"
                size="sm"
                variant="light"
                onClick={() => loadData(true)}
                disabled={loading || refreshing}
              >
                {refreshing ? (
                  <Spinner size="sm" animation="border" className="me-1" />
                ) : (
                  <FaSyncAlt className="me-1" />
                )}
                {refreshing ? "Refreshing" : "Refresh"}
              </Button>
            </div>
          </header>

          {error && (
            <Alert variant="danger" className="dpr-alert">
              <FaExclamationTriangle className="me-2" />
              <span>{error}</span>
              <Button
                size="sm"
                variant="outline-danger"
                className="dpr-retry"
                onClick={() => loadData(true)}
                disabled={refreshing}
              >
                Retry
              </Button>
            </Alert>
          )}

          {notice && (
            <Alert variant="warning" className="dpr-alert">
              {notice}
            </Alert>
          )}

          <section className="dpr-filter-card">
            <div className="dpr-filter-head">
              <span className="dpr-filter-title">
                <FaMapMarkerAlt /> District filter
              </span>
              <span className="dpr-filter-hint">All districts by default</span>
            </div>
            <div className="dpr-filter-controls">
              <Form.Group className="dpr-filter-field">
                <Form.Label htmlFor="dpr-district-filter">District</Form.Label>
                <Form.Select
                  id="dpr-district-filter"
                  value={selectedDistrict}
                  onChange={(event) => setSelectedDistrict(event.target.value)}
                  disabled={loading}
                >
                  <option value="all">All Districts</option>
                  {districtOptions.map((district) => (
                    <option key={district.id ?? district.name} value={district.name}>
                      {district.name}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
              <div className="dpr-filter-meta">
                <span>
                  <Badge bg="light" text="dark">
                    {districtRows.length}
                  </Badge>{" "}
                  districts
                </span>
                <span>
                  <Badge bg="light" text="dark">
                    {visibleRows.length}
                  </Badge>{" "}
                  shown
                </span>
              </div>
            </div>
          </section>

          {loading ? (
            <div className="dpr-state">
              <Spinner animation="border" role="status" />
              <span>Loading district progress report...</span>
            </div>
          ) : error ? (
            <div className="dpr-error-state">
              <FaExclamationTriangle />
              <h2>Unable to load the report</h2>
              <p>{error}</p>
              <Button
                variant="primary"
                onClick={() => loadData(true)}
                disabled={refreshing}
              >
                {refreshing ? "Retrying..." : "Try again"}
              </Button>
            </div>
          ) : districtRows.length === 0 ? (
            <div className="dpr-empty-state">
              <FaBuilding />
              <h2>No district progress data found</h2>
              <p>
                The district progress report is empty. Try refreshing the page or
                check the data source later.
              </p>
            </div>
          ) : (
            <>
              <section className="dpr-summary-section">
                <div className="dpr-section-head">
                  <div>
                    <span className="dpr-kicker">Overall summary</span>
                    <h2>District performance at a glance</h2>
                  </div>
                  <span>All districts as returned by the API</span>
                </div>

                <div className="dpr-kpi-grid">
                  <SummaryCard
                    icon={<FaFish />}
                    tone="blue"
                    kicker="Overall"
                    title="Fish Production"
                  >
                    <div className="dpr-metric-grid">
                      <Metric
                        label="Pang"
                        value={formatQuantity(
                          overallSummary.fish_production.total_pang
                        )}
                      />
                      <Metric
                        label="Carp"
                        value={formatQuantity(
                          overallSummary.fish_production.total_carp
                        )}
                      />
                      <Metric
                        label="Trout"
                        value={formatQuantity(
                          overallSummary.fish_production.total_trout
                        )}
                      />
                    </div>
                  </SummaryCard>

                  <SummaryCard
                    icon={<FaBuilding />}
                    tone="teal"
                    kicker="Overall"
                    title="Hatcheries"
                  >
                    <div className="dpr-metric-grid">
                      <Metric
                        label="Total"
                        value={formatCount(
                          overallSummary.hatchery_summary.total_hatcheries
                        )}
                      />
                      <Metric
                        label="Active"
                        value={formatCount(
                          overallSummary.hatchery_summary.active_hatcheries
                        )}
                      />
                      <Metric
                        label="Approved"
                        value={formatCount(
                          overallSummary.hatchery_summary.approved_hatcheries
                        )}
                      />
                      <Metric
                        label="Pending"
                        value={formatCount(
                          overallSummary.hatchery_summary.pending_hatcheries
                        )}
                      />
                    </div>
                  </SummaryCard>

                  <SummaryCard
                    icon={<FaSeedling />}
                    tone="green"
                    kicker="Overall"
                    title="Seed Production"
                  >
                    <div className="dpr-metric-grid">
                      <Metric
                        label="Spawn"
                        value={formatQuantity(
                          overallSummary.hatchery_seed_production.total_spawn
                        )}
                      />
                      <Metric
                        label="Fry"
                        value={formatQuantity(
                          overallSummary.hatchery_seed_production.total_fry
                        )}
                      />
                      <Metric
                        label="Advance Fry"
                        value={formatQuantity(
                          overallSummary.hatchery_seed_production
                            .total_advance_fry
                        )}
                      />
                      <Metric
                        label="Fingerling"
                        value={formatQuantity(
                          overallSummary.hatchery_seed_production.total_fingerling
                        )}
                      />
                      <Metric
                        label="Received Eggs"
                        value={formatQuantity(
                          overallSummary.hatchery_seed_production
                            .total_received_eggs
                        )}
                      />
                      <Metric
                        label="Fertilized Eggs"
                        value={formatQuantity(
                          overallSummary.hatchery_seed_production
                            .total_fertilized_eggs
                        )}
                      />
                    </div>
                  </SummaryCard>

                  <SummaryCard
                    icon={<FaMoneyBillWave />}
                    tone="amber"
                    kicker="Overall"
                    title="Seed Distribution"
                  >
                    <div className="dpr-metric-grid">
                      <Metric
                        label="Spawn"
                        value={formatQuantity(
                          overallSummary.hatchery_seed_distribution.total_spawn
                        )}
                      />
                      <Metric
                        label="Spawn Amount"
                        value={formatCurrency(
                          overallSummary.hatchery_seed_distribution
                            .total_spawn_amount
                        )}
                      />
                      <Metric
                        label="Fry"
                        value={formatQuantity(
                          overallSummary.hatchery_seed_distribution.total_fry
                        )}
                      />
                      <Metric
                        label="Fry Amount"
                        value={formatCurrency(
                          overallSummary.hatchery_seed_distribution.total_fry_amount
                        )}
                      />
                      <Metric
                        label="Advanced Fry"
                        value={formatQuantity(
                          overallSummary.hatchery_seed_distribution
                            .total_advanced_fry
                        )}
                      />
                      <Metric
                        label="Advanced Fry Amount"
                        value={formatCurrency(
                          overallSummary.hatchery_seed_distribution
                            .total_advanced_fry_amount
                        )}
                      />
                      <Metric
                        label="Fingerling"
                        value={formatQuantity(
                          overallSummary.hatchery_seed_distribution.total_fingerling
                        )}
                      />
                      <Metric
                        label="Fingerling Amount"
                        value={formatCurrency(
                          overallSummary.hatchery_seed_distribution
                            .total_fingerling_amount
                        )}
                      />
                    </div>
                  </SummaryCard>

                  <SummaryCard
                    icon={<FaUsers />}
                    tone="navy"
                    kicker="Overall"
                    title="Society & Farmers"
                  >
                    <div className="dpr-metric-grid">
                      <Metric
                        label="Societies"
                        value={formatCount(
                          overallSummary.society_summary.total_societies
                        )}
                      />
                      <Metric
                        label="Total Farmers"
                        value={formatCount(
                          overallSummary.farmer_summary.total_farmers
                        )}
                      />
                      <Metric
                        label="Approved Farmers"
                        value={formatCount(
                          overallSummary.farmer_summary.approved_farmers
                        )}
                      />
                      <Metric
                        label="Pending Farmers"
                        value={formatCount(
                          overallSummary.farmer_summary.pending_farmers
                        )}
                      />
                    </div>
                  </SummaryCard>
                </div>
              </section>

              {isFiltered && selectedRow && <DistrictFocus row={selectedRow} />}

              <section className="dpr-table-section">
                <div className="dpr-section-head">
                  <div>
                    <span className="dpr-kicker">District-wise</span>
                    <h2>Progress by District</h2>
                  </div>
                  <span>
                    {visibleRows.length} of {districtRows.length} districts
                  </span>
                </div>

                <Card className="dpr-table-card">
                  <div className="dpr-table-scroll">
                    <Table className="dpr-table">
                      <thead>
                        <tr>
                          <th rowSpan={2}>District</th>
                          <th colSpan={3} className="dpr-group-fish">
                            Fish Production
                          </th>
                          <th colSpan={4} className="dpr-group-hatchery">
                            Hatcheries
                          </th>
                          <th colSpan={6} className="dpr-group-seed">
                            Hatchery Seed Production
                          </th>
                          <th colSpan={8} className="dpr-group-distribution">
                            Hatchery Seed Distribution
                          </th>
                          <th rowSpan={2}>Societies</th>
                          <th colSpan={3} className="dpr-group-farmers">
                            Farmers
                          </th>
                        </tr>
                        <tr>
                          <th>Pang</th>
                          <th>Carp</th>
                          <th>Trout</th>
                          <th>Total</th>
                          <th>Active</th>
                          <th>Approved</th>
                          <th>Pending</th>
                          <th>Spawn</th>
                          <th>Fry</th>
                          <th>Advance Fry</th>
                          <th>Fingerling</th>
                          <th>Received Eggs</th>
                          <th>Fertilized Eggs</th>
                          <th>Spawn</th>
                          <th>Spawn Amount</th>
                          <th>Fry</th>
                          <th>Fry Amount</th>
                          <th>Advanced Fry</th>
                          <th>Advanced Fry Amount</th>
                          <th>Fingerling</th>
                          <th>Fingerling Amount</th>
                          <th>Total</th>
                          <th>Approved</th>
                          <th>Pending</th>
                        </tr>
                      </thead>
                      <tbody>
                        {visibleRows.length === 0 ? (
                          <tr>
                            <td colSpan={26} className="dpr-empty-cell">
                              No district data is available for the selected
                              filter.
                            </td>
                          </tr>
                        ) : (
                          visibleRows.map((row) => {
                            const summary = row.summary;
                            return (
                              <tr key={row.key}>
                                <td className="dpr-district-cell">
                                  <strong>{row.name}</strong>
                                  <small>
                                    {row.hasReport ? "Report data" : "No report data"}
                                  </small>
                                </td>
                                <td>{formatQuantity(summary.fish_production.total_pang)}</td>
                                <td>{formatQuantity(summary.fish_production.total_carp)}</td>
                                <td>{formatQuantity(summary.fish_production.total_trout)}</td>
                                <td>{formatCount(summary.hatchery_summary.total_hatcheries)}</td>
                                <td>{formatCount(summary.hatchery_summary.active_hatcheries)}</td>
                                <td>{formatCount(summary.hatchery_summary.approved_hatcheries)}</td>
                                <td>{formatCount(summary.hatchery_summary.pending_hatcheries)}</td>
                                <td>{formatQuantity(summary.hatchery_seed_production.total_spawn)}</td>
                                <td>{formatQuantity(summary.hatchery_seed_production.total_fry)}</td>
                                <td>{formatQuantity(summary.hatchery_seed_production.total_advance_fry)}</td>
                                <td>{formatQuantity(summary.hatchery_seed_production.total_fingerling)}</td>
                                <td>{formatQuantity(summary.hatchery_seed_production.total_received_eggs)}</td>
                                <td>{formatQuantity(summary.hatchery_seed_production.total_fertilized_eggs)}</td>
                                <td>{formatQuantity(summary.hatchery_seed_distribution.total_spawn)}</td>
                                <td className="dpr-currency">
                                  {formatCurrency(summary.hatchery_seed_distribution.total_spawn_amount)}
                                </td>
                                <td>{formatQuantity(summary.hatchery_seed_distribution.total_fry)}</td>
                                <td className="dpr-currency">
                                  {formatCurrency(summary.hatchery_seed_distribution.total_fry_amount)}
                                </td>
                                <td>{formatQuantity(summary.hatchery_seed_distribution.total_advanced_fry)}</td>
                                <td className="dpr-currency">
                                  {formatCurrency(summary.hatchery_seed_distribution.total_advanced_fry_amount)}
                                </td>
                                <td>{formatQuantity(summary.hatchery_seed_distribution.total_fingerling)}</td>
                                <td className="dpr-currency">
                                  {formatCurrency(summary.hatchery_seed_distribution.total_fingerling_amount)}
                                </td>
                                <td>{formatCount(summary.society_summary.total_societies)}</td>
                                <td>{formatCount(summary.farmer_summary.total_farmers)}</td>
                                <td>{formatCount(summary.farmer_summary.approved_farmers)}</td>
                                <td>{formatCount(summary.farmer_summary.pending_farmers)}</td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </Table>
                  </div>
                </Card>
              </section>
            </>
          )}

          <footer className="dpr-footer">
            <span>
              Source: administrative-district-progress-report and district-list
              APIs.
            </span>
            <span>Values are displayed as returned; no unit conversion.</span>
          </footer>
        </Container>
      </div>
    </div>
  );
};

export default DDDistrictprogressReport;