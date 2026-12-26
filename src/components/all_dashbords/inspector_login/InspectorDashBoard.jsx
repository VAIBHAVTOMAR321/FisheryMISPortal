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
  FaBullseye,
  FaDrumstickBite,
  FaFish,
  FaMapMarkerAlt,
  FaRegClock,
  FaSeedling,
  FaSyncAlt,
  FaUsers,
  FaWallet,
} from "react-icons/fa";
import InspectorLeftNav from "./InspectorLeftNav";
import InspectorHeader from "./InspectorHeader";
import { apiUrl } from "../../../api";
import { useAuth } from "../../../context/AuthContext";
import "./InspectorDashBoard.css";

const formatNumber = (value, maximumFractionDigits = 2) => {
  if (value === null || value === undefined || value === "") return "—";
  const number = Number(value);
  if (!Number.isFinite(number)) return "—";
  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits,
    minimumFractionDigits: 0,
  }).format(number);
};

const seedProductionStages = [
  { key: "trout_eggs", label: "Trout Eggs" },
  { key: "spawn_production", label: "Spawn Production" },
  { key: "fry_production", label: "Fry Production" },
  { key: "advanced_fry_production", label: "Advanced Fry Production" },
  { key: "fingerling_fry_production", label: "Fingerling Production" },
];

const InspectorDashBoard = () => {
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
          apiUrl("inspector-dashboard-summary/"),
          {
            method: "GET",
            credentials: "include",
            cache: "no-store",
            headers: { Accept: "application/json" },
          },
        );
        const result = await response.json().catch(() => ({}));
        if (!response.ok || result?.status !== true || !result?.data) {
          throw new Error(
            result?.message || `Unable to load dashboard data (${response.status}).`,
          );
        }
        setDashboard(result.data);
        setUpdatedAt(new Date());
      } catch (err) {
        setError(err.message || "Something went wrong while loading the dashboard.");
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

  const overviewStats = [
    {
      title: "Farmers",
      value: formatNumber(dashboard?.total_farmer, 0),
      icon: <FaUsers />,
      tone: "blue",
      caption: "In your inspector area",
    },
    {
      title: "Financial Allotment",
      value: formatNumber(dashboard?.total_financial_allot, 5),
      icon: <FaWallet />,
      tone: "indigo",
      caption: "Reported allocation",
    },
    {
      title: "Physical Allotment",
      value: formatNumber(dashboard?.total_physical_allot),
      icon: <FaBullseye />,
      tone: "cyan",
      caption: "Assigned physical target",
    },
  ];

  const activityStats = [
    {
      title: "Fish Production Quantity",
      value: formatNumber(dashboard?.fish_production_quantity),
      icon: <FaFish />,
      tone: "blue",
    },
    {
      title: "Fish Production Weight",
      value: formatNumber(dashboard?.fish_production_weight),
      icon: <FaFish />,
      tone: "indigo",
    },
    {
      title: "Seed Stocking",
      value: formatNumber(dashboard?.seed_stocking),
      icon: <FaSeedling />,
      tone: "cyan",
    },
    {
      title: "Feed Utilized",
      value: formatNumber(dashboard?.feed_utilized),
      icon: <FaDrumstickBite />,
      tone: "slate",
    },
  ];

  return (
    <div className="dashboard-container inspector-dashboard">
      <InspectorLeftNav
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        isMobile={isMobile}
        isTablet={isTablet}
      />
      <div className="main-content-dash inspector-dashboard-main">
        <InspectorHeader toggleSidebar={toggleSidebar} />

        <Container fluid className="dashboard-box inspector-dashboard-content">
          <div className="inspector-dashboard-heading">
            <div>
              <span className="inspector-dashboard-eyebrow">FISHERIES MIS · INSPECTOR</span>
              <h1>Dashboard Overview</h1>
              <p>Area coverage, fisheries activity and seed production at a glance.</p>
            </div>
            <div className="inspector-dashboard-actions">
              {updatedAt && (
                <div className="inspector-dashboard-updated">
                  <FaRegClock />
                  <span>
                    Updated {updatedAt.toLocaleTimeString("en-IN", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              )}
              <Button
                type="button"
                className="inspector-dashboard-refresh"
                onClick={() => fetchDashboard(true)}
                disabled={refreshing || loading || authLoading}
              >
                {refreshing ? <Spinner size="sm" animation="border" /> : <FaSyncAlt />}
                <span>Refresh</span>
              </Button>
            </div>
          </div>

          {error && (
            <Alert
              variant="danger"
              dismissible
              className="inspector-dashboard-alert"
              onClose={() => setError("")}
            >
              <div className="inspector-dashboard-error-content">
                <span>{error}</span>
                {!dashboard && (
                  <Button
                    variant="outline-danger"
                    size="sm"
                    onClick={() => fetchDashboard()}
                    disabled={loading}
                  >
                    Try again
                  </Button>
                )}
              </div>
            </Alert>
          )}

          {loading && !dashboard ? (
            <div className="inspector-dashboard-loading">
              <Spinner animation="border" />
              <span>Loading your dashboard...</span>
            </div>
          ) : dashboard ? (
            <>
              <section className="inspector-dashboard-profile" aria-label="Inspector and area">
                <div className="inspector-dashboard-profile-main">
                  <div className="inspector-dashboard-avatar">
                    {dashboard.inspector_name?.trim()?.charAt(0)?.toUpperCase() || "I"}
                  </div>
                  <div>
                    <span className="inspector-dashboard-profile-label">INSPECTOR</span>
                    <h2>{dashboard.inspector_name || "Inspector"}</h2>
                    <p>
                      {dashboard.inspector_id || "Inspector ID unavailable"}
                      {dashboard.district ? ` · ${dashboard.district} District` : ""}
                    </p>
                  </div>
                </div>
                <div className="inspector-dashboard-blocks">
                  <span><FaMapMarkerAlt /> ALLOTTED BLOCKS</span>
                  <div>
                    {Array.isArray(dashboard.allotted_blocks) &&
                    dashboard.allotted_blocks.length > 0 ? (
                      dashboard.allotted_blocks.map((block) => (
                        <span className="inspector-dashboard-block-chip" key={block}>
                          {block}
                        </span>
                      ))
                    ) : (
                      <span className="inspector-dashboard-no-blocks">No blocks assigned</span>
                    )}
                  </div>
                </div>
              </section>

              <section className="inspector-dashboard-section">
                <div className="inspector-dashboard-section-heading">
                  <div>
                    <h2>Area Overview</h2>
                    <p>Inspector coverage and assigned targets</p>
                  </div>
                </div>
                <Row className="g-3">
                  {overviewStats.map((stat) => (
                    <Col key={stat.title} xl={4} md={4} sm={12}>
                      <Card className={`inspector-dashboard-overview-card tone-${stat.tone}`}>
                        <Card.Body>
                          <div className="inspector-dashboard-card-topline">
                            <span className="inspector-dashboard-card-icon">{stat.icon}</span>
                            <span className="inspector-dashboard-card-tag">OVERVIEW</span>
                          </div>
                          <strong className="inspector-dashboard-card-value">{stat.value}</strong>
                          <div className="inspector-dashboard-card-title">{stat.title}</div>
                          <p>{stat.caption}</p>
                        </Card.Body>
                      </Card>
                    </Col>
                  ))}
                </Row>
              </section>

              <section className="inspector-dashboard-section">
                <div className="inspector-dashboard-section-heading">
                  <div>
                    <h2>Fisheries Activity</h2>
                    <p>Production, stocking and feed utilization</p>
                  </div>
                </div>
                <Row className="g-3">
                  {activityStats.map((stat) => (
                    <Col key={stat.title} xl={3} sm={6}>
                      <Card className={`inspector-dashboard-activity-card tone-${stat.tone}`}>
                        <Card.Body>
                          <span className="inspector-dashboard-activity-icon">{stat.icon}</span>
                          <div>
                            <span>{stat.title}</span>
                            <strong>{stat.value}</strong>
                          </div>
                        </Card.Body>
                      </Card>
                    </Col>
                  ))}
                </Row>
              </section>

              <section className="inspector-dashboard-section inspector-dashboard-seed-section">
                <div className="inspector-dashboard-section-heading">
                  <div>
                    <h2>Seed Production</h2>
                    <p>Production recorded across each stage</p>
                  </div>
                  <span className="inspector-dashboard-stage-count">
                    {seedProductionStages.length} STAGES
                  </span>
                </div>
                <div className="inspector-dashboard-seed-grid">
                  {seedProductionStages.map((stage) => (
                    <Card className="inspector-dashboard-seed-card" key={stage.key}>
                      <Card.Body>
                        <span className="inspector-dashboard-seed-icon"><FaSeedling /></span>
                        <span className="inspector-dashboard-seed-label">{stage.label}</span>
                        <strong>
                          {formatNumber(dashboard.seed_production?.[stage.key])}
                        </strong>
                      </Card.Body>
                    </Card>
                  ))}
                </div>
              </section>
            </>
          ) : (
            <div className="inspector-dashboard-empty">
              Dashboard data is not available right now.
            </div>
          )}
        </Container>
      </div>
    </div>
  );
};

export default InspectorDashBoard;
