
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  Alert,
  Card,
  Container,
  Spinner,
  Table,
} from "react-bootstrap";

import DDLeftnav from "./DDLeftnav";
import DDTopNav from "./DDTopNav";
import { apiUrl } from "../../../api";
import "./DDdashBoard.css";

const COUNT_API = "administrative-dashboard-count/";
const EXPENDITURE_API =
  "administrative-scheme-expenditure-summary/";
const DISTRICT_API = "district-list/";

const unwrapItems = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.results)) return payload.results;
  return [];
};

const normalizeDistrictName = (name) => {
  const normalized = String(name || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");

  if (normalized === "nanital" || normalized === "nainital") {
    return "nainital";
  }

  return normalized;
};

// Display API values as received. No unit conversion.
const formatAmount = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;

const formatNumber = (value) =>
  Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  });

const DDDashBoard = () => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);

  const [dashboardCounts, setDashboardCounts] = useState({
    total_active_inspectors: 0,
    total_approved_farmers: 0,
    total_functional_societies: 0,
  });

  const [overallSummary, setOverallSummary] = useState({
    allocated: 0,
    spent: 0,
    used_percentage: 0,
    physical_allocated: 0,
    achieved: 0,
    physical_achievement_percentage: 0,
  });

  const [districtData, setDistrictData] = useState([]);
  const [financialYear, setFinancialYear] = useState("All");

  const [activeView, setActiveView] = useState("financial");
  const [expandedDistricts, setExpandedDistricts] = useState({});

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Same responsive navigation behavior as DDCooperatives.
  useEffect(() => {
    const handleResize = () => {
      const width = window.innerWidth;

      setIsMobile(width < 768);
      setIsTablet(width >= 768 && width < 1024);
    };

    handleResize();

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  const toggleSidebar = () => {
    setSidebarOpen((previous) => !previous);
  };

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const [
        countResponse,
        expenditureResponse,
        districtResponse,
      ] = await Promise.all([
        fetch(apiUrl(COUNT_API), {
          method: "GET",
          credentials: "include",
          cache: "no-store",
          headers: { Accept: "application/json" },
        }),

        fetch(apiUrl(EXPENDITURE_API), {
          method: "GET",
          credentials: "include",
          cache: "no-store",
          headers: { Accept: "application/json" },
        }),

        fetch(apiUrl(DISTRICT_API), {
          method: "GET",
          credentials: "include",
          cache: "no-store",
          headers: { Accept: "application/json" },
        }),
      ]);

      if (!countResponse.ok) {
        throw new Error(
          `Dashboard Count API Error: ${countResponse.status}`
        );
      }

      if (!expenditureResponse.ok) {
        throw new Error(
          `Expenditure API Error: ${expenditureResponse.status}`
        );
      }

      if (!districtResponse.ok) {
        throw new Error(
          `District List API Error: ${districtResponse.status}`
        );
      }

      const countResult = await countResponse.json();
      const expenditureResult = await expenditureResponse.json();
      const districtResult = await districtResponse.json();

      if (countResult?.status === false) {
        throw new Error(
          countResult.message || "Unable to fetch dashboard counts."
        );
      }

      if (expenditureResult?.status === false) {
        throw new Error(
          expenditureResult.message ||
            "Unable to fetch expenditure summary."
        );
      }

      const allDistricts = unwrapItems(districtResult);
      const expenditureDistricts = unwrapItems(expenditureResult);

      const expenditureMap = new Map();

      expenditureDistricts.forEach((item) => {
        expenditureMap.set(
          normalizeDistrictName(item.district),
          item
        );
      });

      // Display all districts, including those without API records.
      const completeDistrictData = allDistricts.map((district) => {
        const existingData = expenditureMap.get(
          normalizeDistrictName(district.district)
        );

        return {
          id: district.id,
          district: district.district,

          // Financial fields
          allocated: Number(existingData?.allocated || 0),
          spent: Number(existingData?.spent || 0),
          used_percentage: Number(
            existingData?.used_percentage || 0
          ),

          // Physical fields
          physical_allocated: Number(
            existingData?.physical_allocated || 0
          ),
          achieved: Number(existingData?.achieved || 0),
          physical_achievement_percentage: Number(
            existingData?.physical_achievement_percentage || 0
          ),

          schemes: Array.isArray(existingData?.schemes)
            ? existingData.schemes
            : [],
        };
      });

      setDashboardCounts(countResult?.data || {});

      setOverallSummary(
        expenditureResult?.overall_summary || {
          allocated: 0,
          spent: 0,
          used_percentage: 0,
          physical_allocated: 0,
          achieved: 0,
          physical_achievement_percentage: 0,
        }
      );

      setFinancialYear(expenditureResult?.financial_year || "All");
      setDistrictData(completeDistrictData);
    } catch (err) {
      console.error("Administrative Dashboard Error:", err);
      setError(
        err.message || "Unable to fetch dashboard information."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const toggleDistrict = (districtId) => {
    setExpandedDistricts((previous) => ({
      ...previous,
      [districtId]: !previous[districtId],
    }));
  };

  const financialView = activeView === "financial";

  const chartMaximum = useMemo(() => {
    const maximum = Math.max(
      0,
      ...districtData.map((item) =>
        financialView
          ? Math.max(item.allocated, item.spent)
          : Math.max(item.physical_allocated, item.achieved)
      )
    );

    return maximum || 1;
  }, [districtData, financialView]);

  const summaryCards = financialView
    ? [
        {
          title: "Total Allocated Amount (₹ in Lakh)",
          value: formatAmount(overallSummary.allocated),
          note: "Total financial allocation",
          type: "amount",
        },
        {
          title: "Total Expenditure (₹ in Lakh)",
          value: formatAmount(overallSummary.spent),
          note: "Total expenditure reported",
          type: "amount",
        },
        {
          title: "Budget Utilization",
          value: `${Number(
            overallSummary.used_percentage || 0
          ).toFixed(2)}%`,
          note: "Financial utilization percentage",
          type: "percentage",
          percentage: overallSummary.used_percentage,
        },
      ]
    : [
        {
          title: "Total Physical Allocation (₹ in Lakh)",
          value: formatAmount(overallSummary.physical_allocated),
          note: "Total physical allocation",
          type: "amount",
        },
        {
          title: "Total Achievement (₹ in Lakh)",
          value: formatAmount(overallSummary.achieved),
          note: "Total physical achievement",
          type: "amount",
        },
        {
          title: "Physical Achievement",
          value: `${Number(
            overallSummary.physical_achievement_percentage || 0
          ).toFixed(2)}%`,
          note: "Physical achievement percentage",
          type: "percentage",
          percentage: overallSummary.physical_achievement_percentage,
        },
      ];

  const chartLabels = financialView
    ? {
        first: "Allocated (₹ in Lakh)",
        second: "Expenditure (₹ in Lakh)",
        firstKey: "allocated",
        secondKey: "spent",
      }
    : {
        first: "Physical Allocation (₹ in Lakh)",
        second: "Achieved (₹ in Lakh)",
        firstKey: "physical_allocated",
        secondKey: "achieved",
      };

  const districtTableLabels = financialView
    ? {
        first: "Allocated Amount (₹ in Lakh)",
        second: "Expenditure (₹ in Lakh)",
        percentage: "Utilization",
      }
    : {
        first: "Physical Allocation (₹ in Lakh)",
        second: "Achieved (₹ in Lakh)",
        percentage: "Achievement",
      };

  const countCards = [
    {
      title: "Total Active Inspectors",
      value: dashboardCounts.total_active_inspectors || 0,
      icon: "bi-person-badge",
      color: "blue",
    },
    {
      title: "Total Approved Farmers",
      value: dashboardCounts.total_approved_farmers || 0,
      icon: "bi-people",
      color: "green",
    },
    {
      title: "Functional Societies",
      value: dashboardCounts.total_functional_societies || 0,
      icon: "bi-building",
      color: "purple",
    },
  ];

  return (
    <div className="dashboard-container dddashboard-dashboard">
      <DDLeftnav
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        isMobile={isMobile}
        isTablet={isTablet}
      />

      <div className="main-content-dash">
        <DDTopNav toggleSidebar={toggleSidebar} />

        <Container fluid className="dashboard-box mt-3 dddashboard-page">
          <div className="dddashboard-heading">
            <div>
              <span className="dddashboard-eyebrow">
                ADMINISTRATIVE MANAGEMENT
              </span>

              <h1>Administrative Dashboard</h1>

              <p>
                Overview of administrative and scheme performance
              </p>
            </div>

            <button
              type="button"
              className="dddashboard-refresh"
              onClick={fetchDashboardData}
              disabled={loading}
            >
              {loading ? (
                <Spinner size="sm" animation="border" />
              ) : (
                <span className="dddashboard-refresh-icon">↻</span>
              )}
              Refresh
            </button>
          </div>

          {error && (
            <Alert
              variant="danger"
              dismissible
              onClose={() => setError(null)}
            >
              {error}
            </Alert>
          )}

          {loading ? (
            <div className="dddashboard-loading">
              <Spinner animation="border" variant="primary" />
              <p>Loading administrative dashboard...</p>
            </div>
          ) : (
            <>
              {/* Administrative count cards */}
              <div className="dddashboard-count-grid">
                {countCards.map((card) => (
                  <Card
                    className="dddashboard-count-card"
                    key={card.title}
                  >
                    <Card.Body>
                      <div
                        className={`dddashboard-count-icon ${card.color}`}
                      >
                        <i className={`bi ${card.icon}`} />
                      </div>

                      <div className="dddashboard-count-info">
                        <span>{card.title}</span>
                        <strong>
                          {Number(card.value).toLocaleString("en-IN")}
                        </strong>
                      </div>
                    </Card.Body>
                  </Card>
                ))}
              </div>

              <section className="dddashboard-performance">
                <div className="dddashboard-section-heading">
                  <div>
                    <h2>Scheme Performance Overview</h2>
                    <p>
                      Financial year: <strong>{financialYear}</strong>
                    </p>
                  </div>

                  <div className="dddashboard-toggle">
                    <button
                      type="button"
                      className={financialView ? "active" : ""}
                      onClick={() => setActiveView("financial")}
                    >
                      Financial
                    </button>

                    <button
                      type="button"
                      className={!financialView ? "active" : ""}
                      onClick={() => setActiveView("physical")}
                    >
                      Physical
                    </button>
                  </div>
                </div>

                {/* Summary cards */}
                <div className="dddashboard-financial-grid">
                  {summaryCards.map((card) => (
                    <Card
                      className="dddashboard-financial-card"
                      key={card.title}
                    >
                      <Card.Body>
                        <span>{card.title}</span>
                        <strong>{card.value}</strong>
                        <small>{card.note}</small>

                        {card.type === "percentage" && (
                          <div className="dddashboard-progress">
                            <div
                              style={{
                                width: `${Math.min(
                                  Math.max(
                                    Number(card.percentage || 0),
                                    0
                                  ),
                                  100
                                )}%`,
                              }}
                            />
                          </div>
                        )}
                      </Card.Body>
                    </Card>
                  ))}
                </div>

                {/* District chart */}
                <Card className="dddashboard-panel">
                  <Card.Body>
                    <div className="dddashboard-panel-heading">
                      <div>
                        <h3>
                          {financialView
                            ? "District-wise Financial Summary"
                            : "District-wise Physical Progress"}
                        </h3>

                        <p>
                          {financialView
                            ? "Allocated amount and expenditure (₹ in Lakh)"
                            : "Physical allocation and achievement (₹ in Lakh)"}
                        </p>
                      </div>

                      <div className="dddashboard-legend">
                        <span>
                          <i className="allocated" />
                          {chartLabels.first}
                        </span>

                        <span>
                          <i className="spent" />
                          {chartLabels.second}
                        </span>
                      </div>
                    </div>

                    {districtData.length === 0 ? (
                      <div className="dddashboard-empty">
                        No districts available.
                      </div>
                    ) : (
                      <div className="dddashboard-chart-scroll">
                        <div className="dddashboard-chart">
                          {districtData.map((item) => {
                            const firstValue =
                              Number(item[chartLabels.firstKey]) || 0;

                            const secondValue =
                              Number(item[chartLabels.secondKey]) || 0;

                            return (
                              <div
                                className="dddashboard-chart-group"
                                key={item.id}
                              >
                                <div className="dddashboard-bars">
                                  <div className="dddashboard-bar-column">
                                    <span>
                                      {formatNumber(firstValue)}
                                    </span>

                                    <div className="dddashboard-bar-track">
                                      <div
                                        className="dddashboard-bar allocated"
                                        style={{
                                          height: `${
                                            (firstValue / chartMaximum) *
                                            100
                                          }%`,
                                        }}
                                      />
                                    </div>
                                  </div>

                                  <div className="dddashboard-bar-column">
                                    <span>
                                      {formatNumber(secondValue)}
                                    </span>

                                    <div className="dddashboard-bar-track">
                                      <div
                                        className="dddashboard-bar spent"
                                        style={{
                                          height: `${
                                            (secondValue / chartMaximum) *
                                            100
                                          }%`,
                                        }}
                                      />
                                    </div>
                                  </div>
                                </div>

                                <div className="dddashboard-chart-label">
                                  {item.district}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </Card.Body>
                </Card>

                {/* District details table */}
                <Card className="dddashboard-panel">
                  <Card.Body>
                    <div className="dddashboard-panel-heading">
                      <div>
                        <h3>
                          {financialView
                            ? "District-wise Financial Details"
                            : "District-wise Physical Details"}
                        </h3>

                        <p>
                          All districts, including districts without
                          reported records
                        </p>
                      </div>

                      <span className="dddashboard-district-count">
                        {districtData.length} Districts
                      </span>
                    </div>

                    <div className="dddashboard-table-wrap">
                      <Table
                        responsive
                        className="dddashboard-table mb-0"
                      >
                        <thead>
                          <tr>
                            <th />
                            <th>District</th>
                            <th>{districtTableLabels.first}</th>
                            <th>{districtTableLabels.second}</th>
                            <th>{districtTableLabels.percentage}</th>
                          </tr>
                        </thead>

                        <tbody>
                          {districtData.map((item) => {
                            const firstValue = financialView
                              ? item.allocated
                              : item.physical_allocated;

                            const secondValue = financialView
                              ? item.spent
                              : item.achieved;

                            const percentage = financialView
                              ? item.used_percentage
                              : item.physical_achievement_percentage;

                            return (
                              <React.Fragment key={item.id}>
                                <tr>
                                  <td>
                                    <button
                                      type="button"
                                      className="dddashboard-expand"
                                      onClick={() =>
                                        toggleDistrict(item.id)
                                      }
                                    >
                                      {expandedDistricts[item.id]
                                        ? "−"
                                        : "+"}
                                    </button>
                                  </td>

                                  <td className="dddashboard-district-name">
                                    {item.district}
                                  </td>

                                  <td>{formatAmount(firstValue)}</td>
                                  <td>{formatAmount(secondValue)}</td>

                                  <td>
                                    <div className="dddashboard-utilization">
                                      <span>
                                        {Number(percentage || 0).toFixed(2)}
                                        %
                                      </span>

                                      <div>
                                        <span
                                          style={{
                                            width: `${Math.min(
                                              Math.max(
                                                Number(percentage || 0),
                                                0
                                              ),
                                              100
                                            )}%`,
                                          }}
                                        />
                                      </div>
                                    </div>
                                  </td>
                                </tr>

                                {expandedDistricts[item.id] && (
                                  <tr className="dddashboard-expanded-row">
                                    <td colSpan={5}>
                                      <div className="dddashboard-scheme-details">
                                        <h4>
                                          Scheme Details - {item.district}
                                        </h4>

                                        {item.schemes.length > 0 ? (
                                          <Table
                                            responsive
                                            className="dddashboard-inner-table mb-0"
                                          >
                                            <thead>
                                              <tr>
                                                <th>Scheme Name</th>
                                                <th>Scheme Type</th>
                                                <th>Financial Year</th>
                                                <th>
                                                  {financialView
                                                    ? "Allocated (₹ in Lakh)"
                                                    : "Physical Allocation (₹ in Lakh)"}
                                                </th>
                                                <th>
                                                  {financialView
                                                    ? "Spent (₹ in Lakh)"
                                                    : "Achieved (₹ in Lakh)"}
                                                </th>
                                                <th>
                                                  {financialView
                                                    ? "Utilization"
                                                    : "Achievement"}
                                                </th>
                                              </tr>
                                            </thead>

                                            <tbody>
                                              {item.schemes.map(
                                                (scheme, index) => (
                                                  <tr
                                                    key={`${item.id}-${index}`}
                                                  >
                                                    <td>
                                                      {scheme.scheme_name || "—"}
                                                    </td>

                                                    <td>
                                                      {scheme.scheme_type || "—"}
                                                    </td>

                                                    <td>
                                                      {scheme.financial_year || "—"}
                                                    </td>

                                                    <td>
                                                      {formatAmount(
                                                        financialView
                                                          ? scheme.allocated
                                                          : scheme.physical_allocated
                                                      )}
                                                    </td>

                                                    <td>
                                                      {formatAmount(
                                                        financialView
                                                          ? scheme.spent
                                                          : scheme.achieved
                                                      )}
                                                    </td>

                                                    <td>
                                                      {Number(
                                                        financialView
                                                          ? scheme.used_percentage || 0
                                                          : scheme.physical_achievement_percentage || 0
                                                      ).toFixed(2)}
                                                      %
                                                    </td>
                                                  </tr>
                                                )
                                              )}
                                            </tbody>
                                          </Table>
                                        ) : (
                                          <div className="dddashboard-no-scheme">
                                            No scheme data available for this
                                            district.
                                          </div>
                                        )}
                                      </div>
                                    </td>
                                  </tr>
                                )}
                              </React.Fragment>
                            );
                          })}
                        </tbody>
                      </Table>
                    </div>
                  </Card.Body>
                </Card>
              </section>
            </>
          )}
        </Container>
      </div>
    </div>
  );
};

export default DDDashBoard;
