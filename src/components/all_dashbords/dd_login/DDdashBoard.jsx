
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

const formatAmount = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;

const DDDashBoard = () => {
  // Same navigation state and responsive behavior as DDCooperatives.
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
  });

  const [districtData, setDistrictData] = useState([]);
  const [financialYear, setFinancialYear] = useState("All");

  const [activeView, setActiveView] = useState("financial");
  const [expandedDistricts, setExpandedDistricts] = useState({});

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Same responsive sidebar handling as DDCooperatives.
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
          headers: {
            Accept: "application/json",
          },
        }),

        fetch(apiUrl(EXPENDITURE_API), {
          method: "GET",
          credentials: "include",
          cache: "no-store",
          headers: {
            Accept: "application/json",
          },
        }),

        fetch(apiUrl(DISTRICT_API), {
          method: "GET",
          credentials: "include",
          cache: "no-store",
          headers: {
            Accept: "application/json",
          },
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

      // All districts from district-list API are retained.
      const completeDistrictData = allDistricts.map((district) => {
        const existingData = expenditureMap.get(
          normalizeDistrictName(district.district)
        );

        return {
          id: district.id,
          district: district.district,
          allocated: Number(existingData?.allocated || 0),
          spent: Number(existingData?.spent || 0),
          used_percentage: Number(
            existingData?.used_percentage || 0
          ),
          schemes: Array.isArray(existingData?.schemes)
            ? existingData.schemes
            : [],
        };
      });

      setDashboardCounts(countResult?.data || {});

      // Keep summary values as returned by expenditure API.
      setOverallSummary(
        expenditureResult?.overall_summary || {
          allocated: 0,
          spent: 0,
          used_percentage: 0,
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

  const chartMaximum = useMemo(() => {
    const maximum = Math.max(
      0,
      ...districtData.map((item) =>
        Math.max(item.allocated, item.spent)
      )
    );

    return maximum || 1;
  }, [districtData]);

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

  const allocatedTotal = Number(overallSummary.allocated || 0);
  const spentTotal = Number(overallSummary.spent || 0);
  const utilization = Number(overallSummary.used_percentage || 0);

  return (
    <div className="dashboard-container dddashboard-dashboard">
      {/* Same Leftnav integration as DDCooperatives */}
      <DDLeftnav
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        isMobile={isMobile}
        isTablet={isTablet}
      />

      <div className="main-content-dash">
        {/* Same TopNav integration as DDCooperatives */}
        <DDTopNav toggleSidebar={toggleSidebar} />

        <Container fluid className="dashboard-box mt-3 dddashboard-page">
          {/* Page heading */}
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

              {/* Scheme performance */}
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
                      className={
                        activeView === "financial" ? "active" : ""
                      }
                      onClick={() => setActiveView("financial")}
                    >
                      Financial
                    </button>

                    <button
                      type="button"
                      className={
                        activeView === "physical" ? "active" : ""
                      }
                      onClick={() => setActiveView("physical")}
                    >
                      Physical
                    </button>
                  </div>
                </div>

                {activeView === "financial" ? (
                  <>
                    {/* Financial summary */}
                    <div className="dddashboard-financial-grid">
                      <Card className="dddashboard-financial-card">
                        <Card.Body>
                          <span>Total Allocated Amount</span>
                          <strong>{formatAmount(allocatedTotal)}</strong>
                          <small>Total allocation</small>
                        </Card.Body>
                      </Card>

                      <Card className="dddashboard-financial-card">
                        <Card.Body>
                          <span>Total Expenditure</span>
                          <strong>{formatAmount(spentTotal)}</strong>
                          <small>Total expenditure reported</small>
                        </Card.Body>
                      </Card>

                      <Card className="dddashboard-financial-card">
                        <Card.Body>
                          <span>Budget Utilization</span>
                          <strong>{utilization.toFixed(2)}%</strong>

                          <div className="dddashboard-progress">
                            <div
                              style={{
                                width: `${Math.min(
                                  Math.max(utilization, 0),
                                  100
                                )}%`,
                              }}
                            />
                          </div>
                        </Card.Body>
                      </Card>
                    </div>

                    {/* District chart */}
                    <Card className="dddashboard-panel">
                      <Card.Body>
                        <div className="dddashboard-panel-heading">
                          <div>
                            <h3>District-wise Financial Summary</h3>
                            <p>
                              Allocated amount and expenditure for all
                              districts
                            </p>
                          </div>

                          <div className="dddashboard-legend">
                            <span>
                              <i className="allocated" />
                              Allocated
                            </span>
                            <span>
                              <i className="spent" />
                              Expenditure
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
                              {districtData.map((item) => (
                                <div
                                  className="dddashboard-chart-group"
                                  key={item.id}
                                >
                                  <div className="dddashboard-bars">
                                    <div className="dddashboard-bar-column">
                                      <span>
                                        {item.allocated.toLocaleString(
                                          "en-IN"
                                        )}
                                      </span>
                                      <div className="dddashboard-bar-track">
                                        <div
                                          className="dddashboard-bar allocated"
                                          style={{
                                            height: `${
                                              (item.allocated /
                                                chartMaximum) *
                                              100
                                            }%`,
                                          }}
                                        />
                                      </div>
                                    </div>

                                    <div className="dddashboard-bar-column">
                                      <span>
                                        {item.spent.toLocaleString(
                                          "en-IN"
                                        )}
                                      </span>
                                      <div className="dddashboard-bar-track">
                                        <div
                                          className="dddashboard-bar spent"
                                          style={{
                                            height: `${
                                              (item.spent /
                                                chartMaximum) *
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
                              ))}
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
                            <h3>District-wise Expenditure Details</h3>
                            <p>
                              Financial details for all available districts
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
                                <th>Allocated Amount</th>
                                <th>Expenditure</th>
                                <th>Utilization</th>
                                <th>Scheme Records</th>
                              </tr>
                            </thead>

                            <tbody>
                              {districtData.map((item) => (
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

                                    <td>{formatAmount(item.allocated)}</td>
                                    <td>{formatAmount(item.spent)}</td>

                                    <td>
                                      <div className="dddashboard-utilization">
                                        <span>
                                          {item.used_percentage.toFixed(2)}%
                                        </span>
                                        <div>
                                          <span
                                            style={{
                                              width: `${Math.min(
                                                Math.max(
                                                  item.used_percentage,
                                                  0
                                                ),
                                                100
                                              )}%`,
                                            }}
                                          />
                                        </div>
                                      </div>
                                    </td>

                                    <td>
                                      <span className="dddashboard-scheme-count">
                                        {item.schemes.length}
                                      </span>
                                    </td>
                                  </tr>

                                  {expandedDistricts[item.id] && (
                                    <tr className="dddashboard-expanded-row">
                                      <td colSpan={6}>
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
                                                  <th>Allocated</th>
                                                  <th>Spent</th>
                                                  <th>Utilization</th>
                                                </tr>
                                              </thead>

                                              <tbody>
                                                {item.schemes.map(
                                                  (scheme, index) => (
                                                    <tr
                                                      key={`${item.id}-${index}`}
                                                    >
                                                      <td>
                                                        {scheme.scheme_name ||
                                                          "—"}
                                                      </td>
                                                      <td>
                                                        {scheme.scheme_type ||
                                                          "—"}
                                                      </td>
                                                      <td>
                                                        {scheme.financial_year ||
                                                          "—"}
                                                      </td>
                                                      <td>
                                                        {formatAmount(
                                                          scheme.allocated
                                                        )}
                                                      </td>
                                                      <td>
                                                        {formatAmount(
                                                          scheme.spent
                                                        )}
                                                      </td>
                                                      <td>
                                                        {Number(
                                                          scheme.used_percentage ||
                                                            0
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
                              ))}
                            </tbody>
                          </Table>
                        </div>
                      </Card.Body>
                    </Card>
                  </>
                ) : (
                  <Card className="dddashboard-panel dddashboard-physical">
                    <Card.Body>
                      <div className="dddashboard-physical-icon">
                        <i className="bi bi-bar-chart-line" />
                      </div>
                      <h3>Physical Progress Report</h3>
                      <p>
                        Physical progress data is not currently available
                        through the connected dashboard APIs.
                      </p>
                    </Card.Body>
                  </Card>
                )}
              </section>
            </>
          )}
        </Container>
      </div>
    </div>
  );
};

export default DDDashBoard;
