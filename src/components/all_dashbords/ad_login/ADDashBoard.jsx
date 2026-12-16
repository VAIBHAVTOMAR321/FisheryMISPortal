import React, { useCallback, useEffect, useState } from "react";
import { Container, Row, Col, Card, Spinner, Alert } from "react-bootstrap";
import {
  FaUsers,
  FaWallet,
  FaLandmark,
  FaMoneyBillWave,
  FaBullseye,
  FaFish,
  FaSeedling,
  FaDrumstickBite,
  FaChartLine,
  FaSyncAlt,
  FaRegClock,
} from "react-icons/fa";
import ADLeftNav from "./ADLeftNav";
import AdHeader from "./AdHeader";
import { apiUrl } from "../../../api";
import { useAuth } from "../../../context/AuthContext";
import "./ADDashBoard.css";

const numberFormat = (value, digits = 2) => {
  if (value === null || value === undefined || value === "") return "—";
  const number = Number(value);
  if (!Number.isFinite(number)) return "—";
  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: digits,
    minimumFractionDigits: 0,
  }).format(number);
};

const ADDashBoard = () => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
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
      const response = await authenticatedFetch(
        apiUrl("district-dashboard-summary/"),
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
          headers: { Accept: "application/json" },
        }
      );

      if (!response.ok) {
        throw new Error(`Unable to load dashboard data (${response.status}).`);
      }

      const result = await response.json();
      if (!result?.status || !result?.data) {
        throw new Error(result?.message || "Dashboard data could not be loaded.");
      }
      setDashboard(result.data);
    } catch (err) {
      setError(err.message || "Something went wrong while loading dashboard.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [authenticatedFetch]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const toggleSidebar = () => setSidebarOpen((current) => !current);

  const budgetCards = [
    {
      title: "Total Financial Allotment",
      value: numberFormat(dashboard?.total_financial_allot),
      unit: "",
      icon: <FaWallet />,
      tone: "blue",
      caption: "Total financial allocation",
    },
    {
      title: "District Financial Allotment",
      value: numberFormat(dashboard?.total_district_financial),
      unit: "",
      icon: <FaLandmark />,
      tone: "indigo",
      caption: "Financial allocation to district",
    },
    {
      title: "Financial Expenditure",
      value: numberFormat(dashboard?.financial_expenditure),
      unit: "",
      icon: <FaMoneyBillWave />,
      tone: "cyan",
      caption: "Financial expenditure recorded",
    },
    {
      title: "Available Financial Balance",
      value: numberFormat(dashboard?.available_financial_lakh),
      unit: "Lakh",
      icon: <FaChartLine />,
      tone: "green",
      caption: "Unspent financial balance available",
    },
  ];

  const performanceCards = [
    {
      title: "Total Farmers",
      value: numberFormat(dashboard?.total_farmer, 0),
      icon: <FaUsers />,
      tone: "blue",
    },
    {
      title: "Total Physical Achieved",
      value: numberFormat(dashboard?.total_physical_achieved),
      icon: <FaBullseye />,
      tone: "indigo",
    },
    {
      title: "Available Physical Target",
      value: numberFormat(dashboard?.available_physical),
      icon: <FaChartLine />,
      tone: "cyan",
    },
    {
      title: "Total Physical Allotment",
      value: numberFormat(dashboard?.total_physical_allot),
      icon: <FaLandmark />,
      tone: "slate",
    },
    {
      title: "District Physical Allotment",
      value: numberFormat(dashboard?.total_district_physical),
      icon: <FaBullseye />,
      tone: "purple",
    },
    {
      title: "Fish Production Quantity",
      value: numberFormat(dashboard?.fish_production_quantity),
      icon: <FaFish />,
      tone: "blue",
    },
    {
      title: "Fish Production Weight",
      value: numberFormat(dashboard?.fish_production_weight),
      icon: <FaFish />,
      tone: "cyan",
    },
    {
      title: "Seed Stocking",
      value: numberFormat(dashboard?.seed_stocking, 0),
      icon: <FaSeedling />,
      tone: "green",
    },
    {
      title: "Feed Utilized",
      value: numberFormat(dashboard?.feed_utilized, 0),
      icon: <FaDrumstickBite />,
      tone: "orange",
    },
    {
      title: "Seed Production",
      value: dashboard?.seed_production == null
        ? "Not reported"
        : numberFormat(dashboard.seed_production),
      icon: <FaSeedling />,
      tone: "purple",
      isText: dashboard?.seed_production == null,
    },
  ];

  return (
    <div className="dashboard-container ad-dashboard">
      <ADLeftNav
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        isMobile={isMobile}
        isTablet={isTablet}
      />

      <div className="main-content-dash ad-dashboard-main">
        <AdHeader toggleSidebar={toggleSidebar} />

        <Container fluid className="dashboard-box ad-dashboard-content">
          <div className="ad-dashboard-heading">
            <div>
              <span className="ad-dashboard-eyebrow">DISTRICT ADMINISTRATION</span>
              <h1>Dashboard Overview</h1>
              <p>District performance, budget position and fisheries activity.</p>
              {dashboard?.district && (
                <span className="ad-district-chip">{dashboard.district} District</span>
              )}
            </div>
            <div className="ad-dashboard-heading-actions">
              <div className="ad-dashboard-date">
                <FaRegClock />
                <span>{new Date().toLocaleDateString("en-IN", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })}</span>
              </div>
              <button
                type="button"
                className="ad-refresh-btn"
                onClick={() => fetchDashboard(true)}
                disabled={loading || refreshing}
              >
                <FaSyncAlt className={refreshing ? "ad-spin" : ""} />
                <span>{refreshing ? "Refreshing" : "Refresh"}</span>
              </button>
            </div>
          </div>

          {error && (
            <Alert variant="danger" className="ad-dashboard-alert">
              {error}
              <button type="button" onClick={() => fetchDashboard()} className="ad-retry-btn">
                Retry
              </button>
            </Alert>
          )}

          {loading ? (
            <div className="ad-dashboard-loading">
              <Spinner animation="border" size="sm" />
              <span>Loading district dashboard...</span>
            </div>
          ) : dashboard ? (
            <>
              <section className="ad-dashboard-section">
                <div className="ad-section-heading">
                  <div>
                    <h2>Budget Summary</h2>
                    <p>Financial allocation and available balance</p>
                  </div>
                  <span className="ad-section-count">04 METRICS</span>
                </div>
                <Row className="g-3">
                  {budgetCards.map((item, index) => (
                    <Col key={item.title} xs={12} sm={6} xl={3}>
                      <Card
                        className={`ad-overview-card ad-card-${item.tone}`}
                        style={{ animationDelay: `${index * 75}ms` }}
                      >
                        <Card.Body>
                          <div className="ad-card-topline">
                            <div className="ad-card-icon">{item.icon}</div>
                            <span className="ad-card-label">BUDGET</span>
                          </div>
                          <div className="ad-card-value-row">
                            <span className="ad-card-number">{item.value}</span>
                            <span className="ad-card-unit">{item.unit}</span>
                          </div>
                          <div className="ad-card-bottom">
                            <div>
                              <h3>{item.title}</h3>
                              <p>{item.caption}</p>
                            </div>
                          </div>
                        </Card.Body>
                      </Card>
                    </Col>
                  ))}
                </Row>
              </section>

              <section className="ad-dashboard-section ad-performance-section">
                <div className="ad-section-heading">
                  <div>
                    <h2>District Performance</h2>
                    <p>Farmers, physical targets and fisheries activity</p>
                  </div>
                  <span className="ad-section-count">10 METRICS</span>
                </div>
                <Row className="g-3">
                  {performanceCards.map((item, index) => (
                    <Col key={item.title} xs={12} sm={6} lg={4} xl={3}>
                      <Card
                        className={`ad-performance-card ad-card-${item.tone}`}
                        style={{ animationDelay: `${index * 55}ms` }}
                      >
                        <Card.Body>
                          <div className="ad-performance-icon">{item.icon}</div>
                          <div className={`ad-performance-value ${item.isText ? "ad-value-text" : ""}`}>
                            {item.value}
                          </div>
                          <div className="ad-performance-title">{item.title}</div>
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

export default ADDashBoard;
