import React, { useEffect, useState } from "react";
import { Alert, Card, Container, Spinner, Table } from "react-bootstrap";
import {
  FaBuilding,
  FaChartLine,
  FaCoins,
  FaMapMarkerAlt,
  FaSyncAlt,
  FaUserTie,
  FaUsers,
} from "react-icons/fa";
import DirectorLeftNav from "./DirectorLeftNav";
import DirectorTopnav from "./DirectorTopnav";
import useAdministrativeDashboardData, {
  formatAdministrativeAmount,
  formatAdministrativeNumber,
} from "../shared/useAdministrativeDashboardData";
import "./DirectorDashBoard.css";

const clampPercentage = (value) =>
  Math.min(Math.max(Number(value) || 0, 0), 100);

const DirectorDashBoard = () => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const {
    dashboardCounts,
    overallSummary,
    districtData,
    financialYear,
    loading,
    error,
    setError,
    refresh,
  } = useAdministrativeDashboardData();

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

  const toggleSidebar = () => setSidebarOpen((open) => !open);
  const financialProgress = clampPercentage(overallSummary.used_percentage);
  const physicalProgress = clampPercentage(
    overallSummary.physical_achievement_percentage
  );

  const metrics = [
    {
      label: "Active inspectors",
      value: dashboardCounts.total_active_inspectors || 0,
      icon: <FaUserTie aria-hidden="true" />,
    },
    {
      label: "Approved farmers",
      value: dashboardCounts.total_approved_farmers || 0,
      icon: <FaUsers aria-hidden="true" />,
    },
    {
      label: "Functional societies",
      value: dashboardCounts.total_functional_societies || 0,
      icon: <FaBuilding aria-hidden="true" />,
    },
    {
      label: "Districts covered",
      value: districtData.length,
      icon: <FaMapMarkerAlt aria-hidden="true" />,
    },
  ];

  return (
    <div className="dashboard-container director-dashboard-shell">
      <DirectorLeftNav
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        isMobile={isMobile}
        isTablet={isTablet}
      />
      <div className="main-content-dash">
        <DirectorTopnav toggleSidebar={toggleSidebar} />
        <Container fluid className="dashboard-box mt-3 director-command-dashboard">
          <header className="director-command-hero">
            <div>
              <span className="director-command-kicker">DIRECTORATE OVERVIEW</span>
              <h1>Leadership Dashboard</h1>
              <p>District performance and statewide program delivery</p>
            </div>
            <div className="director-command-tools">
              <span className="director-year-chip">
                Financial year <strong>{financialYear}</strong>
              </span>
              <button
                type="button"
                className="director-command-refresh"
                onClick={refresh}
                disabled={loading}
              >
                {loading ? (
                  <Spinner size="sm" animation="border" />
                ) : (
                  <FaSyncAlt aria-hidden="true" />
                )}
                Refresh
              </button>
            </div>
          </header>

          {error && (
            <Alert
              variant="danger"
              dismissible
              onClose={() => setError(null)}
              className="director-command-alert"
            >
              {error}
            </Alert>
          )}

          {loading ? (
            <div className="director-command-loading" role="status">
              <Spinner animation="border" />
              <span>Loading statewide dashboard data…</span>
            </div>
          ) : error ? null : (
            <>
              <section className="director-metric-strip" aria-label="Administrative totals">
                {metrics.map((metric) => (
                  <Card className="director-metric-card" key={metric.label}>
                    <Card.Body>
                      <span className="director-metric-icon">{metric.icon}</span>
                      <div>
                        <small>{metric.label}</small>
                        <strong>{formatAdministrativeNumber(metric.value)}</strong>
                      </div>
                    </Card.Body>
                  </Card>
                ))}
              </section>

              <section className="director-program-overview" aria-label="Program summary">
                <article className="director-program-card director-financial-card">
                  <div className="director-program-heading">
                    <span className="director-program-icon">
                      <FaCoins aria-hidden="true" />
                    </span>
                    <div>
                      <span>FINANCIAL PERFORMANCE</span>
                      <h2>Budget overview</h2>
                    </div>
                    <strong className="director-program-percent">
                      {Number(overallSummary.used_percentage || 0).toFixed(2)}%
                    </strong>
                  </div>
                  <div className="director-program-values">
                    <div>
                      <small>Total allocation</small>
                      <strong>{formatAdministrativeAmount(overallSummary.allocated)}</strong>
                    </div>
                    <div>
                      <small>Expenditure</small>
                      <strong>{formatAdministrativeAmount(overallSummary.spent)}</strong>
                    </div>
                  </div>
                  <div
                    className="director-progress-track"
                    role="progressbar"
                    aria-label="Budget utilization"
                    aria-valuenow={financialProgress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <span style={{ width: `${financialProgress}%` }} />
                  </div>
                </article>

                <article className="director-program-card director-physical-card">
                  <div className="director-program-heading">
                    <span className="director-program-icon">
                      <FaChartLine aria-hidden="true" />
                    </span>
                    <div>
                      <span>PHYSICAL PERFORMANCE</span>
                      <h2>Delivery overview</h2>
                    </div>
                    <strong className="director-program-percent">
                      {Number(
                        overallSummary.physical_achievement_percentage || 0
                      ).toFixed(2)}
                      %
                    </strong>
                  </div>
                  <div className="director-program-values">
                    <div>
                      <small>Physical allocation</small>
                      <strong>
                        {formatAdministrativeAmount(overallSummary.physical_allocated)}
                      </strong>
                    </div>
                    <div>
                      <small>Achievement</small>
                      <strong>{formatAdministrativeAmount(overallSummary.achieved)}</strong>
                    </div>
                  </div>
                  <div
                    className="director-progress-track"
                    role="progressbar"
                    aria-label="Physical achievement"
                    aria-valuenow={physicalProgress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <span style={{ width: `${physicalProgress}%` }} />
                  </div>
                </article>
              </section>

              <section className="director-district-section">
                <div className="director-district-title">
                  <div>
                    <span>DISTRICT MONITORING</span>
                    <h2>Performance comparison</h2>
                  </div>
                  <span>{districtData.length} districts</span>
                </div>
                <div className="director-district-table-wrap">
                  <Table className="director-district-table mb-0">
                    <thead>
                      <tr>
                        <th>District</th>
                        <th>Allocated</th>
                        <th>Spent</th>
                        <th>Utilization</th>
                        <th>Physical allocation</th>
                        <th>Achieved</th>
                        <th>Achievement</th>
                      </tr>
                    </thead>
                    <tbody>
                      {districtData.length ? (
                        districtData.map((district) => (
                          <tr key={district.id}>
                            <th scope="row">{district.district}</th>
                            <td>{formatAdministrativeAmount(district.allocated)}</td>
                            <td>{formatAdministrativeAmount(district.spent)}</td>
                            <td>
                              <span className="director-table-percent">
                                {Number(district.used_percentage || 0).toFixed(2)}%
                              </span>
                            </td>
                            <td>
                              {formatAdministrativeAmount(district.physical_allocated)}
                            </td>
                            <td>{formatAdministrativeAmount(district.achieved)}</td>
                            <td>
                              <span className="director-table-percent">
                                {Number(
                                  district.physical_achievement_percentage || 0
                                ).toFixed(2)}
                                %
                              </span>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={7} className="director-table-empty">
                            No district records are available.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </Table>
                </div>
              </section>
            </>
          )}
        </Container>
      </div>
    </div>
  );
};

export default DirectorDashBoard;
