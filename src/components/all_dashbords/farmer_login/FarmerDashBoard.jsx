import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Button,
  Card,
  Col,
  Container,
  Row,
  Spinner,
} from "react-bootstrap";
import {
  FaArrowRight,
  FaDrumstickBite,
  FaFish,
  FaRegClock,
  FaSeedling,
  FaSyncAlt,
} from "react-icons/fa";
import { Link } from "react-router-dom";
import { apiUrl } from "../../../api";
import { useAuth } from "../../../context/AuthContext";
import FarmerHeader from "./FarmerHeader";
import FarmerLeftNav from "./FarmerLeftNav";
import "./FarmerDashBoard.css";

const formatNumber = (value) => {
  if (value === null || value === undefined || value === "") return "—";
  const number = Number(value);
  if (!Number.isFinite(number)) return "—";
  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }).format(number);
};

const FarmerDashBoard = () => {
  const { authenticatedFetch, loading: authLoading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [updatedAt, setUpdatedAt] = useState(null);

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

  const fetchDashboard = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError("");

      try {
        if (typeof authenticatedFetch !== "function") {
          throw new Error("Authentication is not ready. Please sign in again.");
        }

        const response = await authenticatedFetch(
          apiUrl("farmer-dashboard-summary/"),
          {
            method: "GET",
            credentials: "include",
            cache: "no-store",
            headers: { Accept: "application/json" },
          },
        );
        const result = await response.json().catch(() => ({}));

        if (
          !response.ok ||
          result?.success !== true ||
          !result?.data ||
          typeof result.data !== "object"
        ) {
          throw new Error(
            result?.message ||
              `Unable to load dashboard data (${response.status}).`,
          );
        }

        setDashboard(result.data);
        setUpdatedAt(new Date());
      } catch (err) {
        setError(
          err.message || "Something went wrong while loading the dashboard.",
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [authenticatedFetch],
  );

  useEffect(() => {
    if (!authLoading) fetchDashboard();
  }, [authLoading, fetchDashboard]);

  const toggleSidebar = () => setSidebarOpen((current) => !current);

  const summaryCards = [
    {
      title: "Total Fish",
      value: dashboard?.total_fish,
      description: "Fish recorded in your account",
      icon: <FaFish />,
      tone: "fish",
    },
    {
      title: "Seeds Allotted",
      value: dashboard?.allotted_seeds,
      description: "Seed quantity allotted to your farm",
      icon: <FaSeedling />,
      tone: "seeds",
    },
    {
      title: "Feed Allotted",
      value: dashboard?.allotted_feed,
      description: "Feed quantity allotted to your farm",
      icon: <FaDrumstickBite />,
      tone: "feed",
    },
  ];

  const quickLinks = [
    {
      title: "My Fishes",
      description: "View and update your fish records",
      path: "/FarmerAddFish",
      icon: <FaFish />,
      tone: "fish",
    },
    {
      title: "Seed Info",
      description: "Review your seed requests and allotments",
      path: "/FarmerSeedRequest",
      icon: <FaSeedling />,
      tone: "seeds",
    },
    {
      title: "Feed Info",
      description: "Review your feed requests and allotments",
      path: "/FarmerFeedRequest",
      icon: <FaDrumstickBite />,
      tone: "feed",
    },
  ];

  return (
    <div className="dashboard-container farmer-dashboard">
      <FarmerLeftNav
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        isMobile={isMobile}
        isTablet={isTablet}
      />
      <div className="main-content-dash farmer-dashboard-main">
        <FarmerHeader toggleSidebar={toggleSidebar} />

        <Container fluid className="dashboard-box farmer-dashboard-content">
          <section className="farmer-dashboard-hero">
            <div className="farmer-dashboard-hero-copy">
              <span className="farmer-dashboard-eyebrow">
                FISHERIES MIS · FARMER PORTAL
              </span>
              <h1>Your farm at a glance</h1>
              <p>
                Track your fish records and the seed and feed allotted to your
                farm.
              </p>
            </div>
            <FaFish className="farmer-dashboard-hero-icon" aria-hidden="true" />
          </section>

          <div className="farmer-dashboard-section-heading">
            <div>
              <h2>Farm summary</h2>
              <p>Your latest fisheries activity and allotments.</p>
            </div>
            <div className="farmer-dashboard-controls">
              {updatedAt && (
                <span className="farmer-dashboard-updated">
                  <FaRegClock aria-hidden="true" />
                  Updated{" "}
                  {updatedAt.toLocaleTimeString("en-IN", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              )}
              <Button
                type="button"
                className="farmer-dashboard-refresh"
                onClick={() => fetchDashboard(true)}
                disabled={refreshing || loading || authLoading}
              >
                {refreshing ? (
                  <Spinner size="sm" animation="border" />
                ) : (
                  <FaSyncAlt aria-hidden="true" />
                )}
                <span>Refresh</span>
              </Button>
            </div>
          </div>

          {error && (
            <Alert variant="danger" className="farmer-dashboard-alert">
              <span>{error}</span>
              <Button
                type="button"
                variant="outline-danger"
                size="sm"
                onClick={() => fetchDashboard(true)}
                disabled={refreshing || authLoading}
              >
                Try again
              </Button>
            </Alert>
          )}

          <Row className="g-3 farmer-dashboard-summary">
            {summaryCards.map((card) => (
              <Col key={card.title} xs={12} sm={6} xl={4}>
                <Card className={`farmer-summary-card farmer-summary-${card.tone}`}>
                  <Card.Body>
                    <div className="farmer-summary-card-top">
                      <div className="farmer-summary-icon">{card.icon}</div>
                      <span className="farmer-summary-tag">CURRENT TOTAL</span>
                    </div>
                    <div className="farmer-summary-value" aria-live="polite">
                      {loading ? (
                        <Spinner
                          size="sm"
                          animation="border"
                          role="status"
                          aria-label={`Loading ${card.title.toLowerCase()}`}
                        />
                      ) : (
                        formatNumber(card.value)
                      )}
                    </div>
                    <h3>{card.title}</h3>
                    <p>{card.description}</p>
                  </Card.Body>
                </Card>
              </Col>
            ))}
          </Row>

          <section className="farmer-quick-access">
            <div className="farmer-dashboard-section-heading farmer-quick-access-heading">
              <div>
                <h2>Quick access</h2>
                <p>Go directly to your fish and allotment records.</p>
              </div>
            </div>
            <Row className="g-3">
              {quickLinks.map((item) => (
                <Col key={item.path} xs={12} md={4}>
                  <Link
                    to={item.path}
                    className={`farmer-quick-link farmer-quick-link-${item.tone}`}
                  >
                    <span className="farmer-quick-link-icon">{item.icon}</span>
                    <span className="farmer-quick-link-copy">
                      <strong>{item.title}</strong>
                      <small>{item.description}</small>
                    </span>
                    <FaArrowRight
                      className="farmer-quick-link-arrow"
                      aria-hidden="true"
                    />
                  </Link>
                </Col>
              ))}
            </Row>
          </section>
        </Container>
      </div>
    </div>
  );
};

export default FarmerDashBoard;
