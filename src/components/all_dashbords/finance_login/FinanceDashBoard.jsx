import React, { useCallback, useEffect, useState } from "react";
import { Alert, Card, Col, Container, Row, Spinner } from "react-bootstrap";
import {
  FaBullseye,
  FaChartLine,
  FaDrumstickBite,
  FaFish,
  FaLandmark,
  FaMoneyBillWave,
  FaRegClock,
  FaSeedling,
  FaSyncAlt,
  FaUsers,
  FaWallet,
} from "react-icons/fa";
import FinanceLeftNav from "./FinanceLeftNav";
import FinanceHeader from "./FinanceHeader";
import { apiUrl } from "../../../api";
import { useAuth } from "../../../context/AuthContext";
import "./FinanceDashBoard.css";

const numberFormat = (value) => {
  if (value === null || value === undefined || value === "") return "—";
  const number = Number(value);
  if (!Number.isFinite(number)) return "—";
  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 5,
    minimumFractionDigits: 0,
  }).format(number);
};

const currencyFormat = (value) => {
  if (value === null || value === undefined || value === "") return "—";
  const number = Number(value);
  if (!Number.isFinite(number)) return "—";
  return `₹ ${new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  }).format(number)}`;
};

const lakhValueToRupees = (value) => {
  if (value === null || value === undefined || value === "") return value;
  const number = Number(value);
  return Number.isFinite(number) ? number * 100000 : value;
};

const FinanceDashBoard = () => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [updatedAt, setUpdatedAt] = useState(null);
  const { authenticatedFetch } = useAuth();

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

  const fetchDashboard = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError("");

    try {
      const response = await authenticatedFetch(apiUrl("overall-dashboard/"), {
        method: "GET",
        cache: "no-store",
        headers: { Accept: "application/json" },
      });

      if (!response.ok) {
        throw new Error(`Unable to load dashboard data (${response.status}).`);
      }

      const result = await response.json();
      if (!result?.status || !result?.data) {
        throw new Error(result?.message || "Dashboard data could not be loaded.");
      }

      setDashboard(result.data);
      setUpdatedAt(new Date());
    } catch (err) {
      setError(err.message || "Something went wrong while loading the dashboard.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [authenticatedFetch]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const toggleSidebar = () => setSidebarOpen((current) => !current);
  const availableFinancialValue =
    dashboard?.available_financial !== null &&
    dashboard?.available_financial !== undefined
      ? dashboard.available_financial
      : lakhValueToRupees(dashboard?.available_financial_lakh);

  const budgetCards = [
    {
      title: "Total Financial Allotment",
      value: currencyFormat(lakhValueToRupees(dashboard?.total_financial_allot)),
      icon: <FaWallet />,
      tone: "blue",
      caption: "Overall financial allocation",
    },
    {
      title: "District Financial Allotment",
      value: currencyFormat(lakhValueToRupees(dashboard?.total_district_financial)),
      icon: <FaLandmark />,
      tone: "indigo",
      caption: "Allocation assigned to districts",
    },
    {
      title: "Financial Expenditure",
      value: currencyFormat(lakhValueToRupees(dashboard?.financial_expenditure)),
      icon: <FaMoneyBillWave />,
      tone: "cyan",
      caption: "Expenditure recorded to date",
    },
    {
      title: "Available Financial Balance",
      value: currencyFormat(availableFinancialValue),
      icon: <FaChartLine />,
      tone: "green",
      caption: "Displayed directly from the API",
    },
  ];

  const activityCards = [
    { title: "Total Farmers", value: numberFormat(dashboard?.total_farmer), icon: <FaUsers />, tone: "blue" },
    { title: "Total Physical Achieved", value: numberFormat(dashboard?.total_physical_achieved), icon: <FaBullseye />, tone: "indigo" },
    { title: "Available Physical", value: numberFormat(dashboard?.available_physical), icon: <FaChartLine />, tone: "cyan" },
    { title: "Total Physical Allotment", value: numberFormat(dashboard?.total_physical_allot), icon: <FaLandmark />, tone: "slate" },
    { title: "District Physical Allotment", value: numberFormat(dashboard?.total_district_physical), icon: <FaBullseye />, tone: "purple" },
    { title: "Fish Production Quantity", value: numberFormat(dashboard?.fish_production_quantity), icon: <FaFish />, tone: "blue" },
    { title: "Fish Production Weight", value: numberFormat(dashboard?.fish_production_weight), icon: <FaFish />, tone: "cyan" },
    { title: "Seed Stocking", value: numberFormat(dashboard?.seed_stocking), icon: <FaSeedling />, tone: "green" },
    { title: "Feed Utilized", value: numberFormat(dashboard?.feed_utilized), icon: <FaDrumstickBite />, tone: "orange" },
    {
      title: "Seed Production",
      value: dashboard?.seed_production == null ? "Not reported" : numberFormat(dashboard.seed_production),
      icon: <FaSeedling />,
      tone: "purple",
      isText: dashboard?.seed_production == null,
    },
  ];

  return (
    <div className="dashboard-container finance-dashboard">
      <FinanceLeftNav
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        isMobile={isMobile}
        isTablet={isTablet}
      />
      <div className="main-content-dash finance-dashboard-main">
        <FinanceHeader toggleSidebar={toggleSidebar} />

        <Container fluid className="dashboard-box finance-dashboard-content">
          <div className="finance-dashboard-heading">
            <div>
              <span className="finance-dashboard-eyebrow">FISHERIES MIS · FINANCE</span>
              <h1>Dashboard Overview</h1>
              <p>Financial position, programme targets and fisheries activity at a glance.</p>
            </div>
            <div className="finance-dashboard-actions">
              {updatedAt && (
                <div className="finance-dashboard-updated">
                  <FaRegClock />
                  <span>
                    Updated {updatedAt.toLocaleTimeString("en-IN", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              )}
              <button
                type="button"
                className="finance-refresh-btn"
                onClick={() => fetchDashboard(true)}
                disabled={loading || refreshing}
              >
                <FaSyncAlt className={refreshing ? "finance-spin" : ""} />
                <span>{refreshing ? "Refreshing" : "Refresh data"}</span>
              </button>
            </div>
          </div>

          {error && (
            <Alert variant="danger" className="finance-dashboard-alert">
              <span>{error}</span>
              <button
                type="button"
                onClick={() => fetchDashboard()}
                className="finance-retry-btn"
              >
                Try again
              </button>
            </Alert>
          )}

          {loading ? (
            <div className="finance-dashboard-loading" role="status">
              <Spinner animation="border" size="sm" />
              <span>Loading finance dashboard...</span>
            </div>
          ) : dashboard ? (
            <>
              <section className="finance-dashboard-section" aria-labelledby="finance-budget-heading">
                <div className="finance-section-heading">
                  <div>
                    <h2 id="finance-budget-heading">Financial Overview</h2>
                    <p>Allocation, expenditure and available balance</p>
                  </div>
                  <span className="finance-section-count">04 INDICATORS</span>
                </div>
                <Row className="g-3">
                  {budgetCards.map((item, index) => (
                    <Col key={item.title} xs={12} sm={6} xl={3}>
                      <Card
                        className={`finance-overview-card finance-tone-${item.tone}`}
                        style={{ animationDelay: `${index * 70}ms` }}
                      >
                        <Card.Body>
                          <div className="finance-card-topline">
                            <div className="finance-card-icon">{item.icon}</div>
                            <span className="finance-card-label">FINANCE</span>
                          </div>
                          <div className="finance-card-value-row">
                            <span className="finance-card-number">{item.value}</span>
                            {item.unit && <span className="finance-card-unit">{item.unit}</span>}
                          </div>
                          <div className="finance-card-bottom">
                            <h3>{item.title}</h3>
                            <p>{item.caption}</p>
                          </div>
                        </Card.Body>
                      </Card>
                    </Col>
                  ))}
                </Row>
              </section>

              <section className="finance-dashboard-section" aria-labelledby="finance-activity-heading">
                <div className="finance-section-heading">
                  <div>
                    <h2 id="finance-activity-heading">Programme &amp; Fisheries Activity</h2>
                    <p>Farmer reach, physical targets and reported production inputs</p>
                  </div>
                  <span className="finance-section-count">10 INDICATORS</span>
                </div>
                <Row className="g-3">
                  {activityCards.map((item, index) => (
                    <Col key={item.title} xs={12} sm={6} lg={4} xl={3}>
                      <Card
                        className={`finance-activity-card finance-tone-${item.tone}`}
                        style={{ animationDelay: `${index * 45}ms` }}
                      >
                        <Card.Body>
                          <div className="finance-activity-icon">{item.icon}</div>
                          <div className={`finance-activity-value ${item.isText ? "finance-value-text" : ""}`}>
                            {item.value}
                          </div>
                          <div className="finance-activity-title">{item.title}</div>
                        </Card.Body>
                      </Card>
                    </Col>
                  ))}
                </Row>
              </section>
            </>
          ) : null}
        </Container>
      </div>
    </div>
  );
};

export default FinanceDashBoard;
