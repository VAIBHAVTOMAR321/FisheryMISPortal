import React, { useEffect, useMemo, useState } from "react";
import { Alert, Spinner } from "react-bootstrap";
import {
  FaBuilding,
  FaCoins,
  FaSearch,
  FaSyncAlt,
  FaUserTie,
  FaUsers,
} from "react-icons/fa";
import SecretaryLeftNav from "./SecretaryLeftNav";
import SecretaryHeader from "./SecretaryHeader";
import useAdministrativeDashboardData, {
  formatAdministrativeAmount,
  formatAdministrativeNumber,
} from "../shared/useAdministrativeDashboardData";
import "./SecretaryDashBoard.css";

const clampPercentage = (value) =>
  Math.min(Math.max(Number(value) || 0, 0), 100);

const SecretaryDashBoard = () => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const [districtSearch, setDistrictSearch] = useState("");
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
  const filteredDistricts = useMemo(() => {
    const query = districtSearch.trim().toLowerCase();
    if (!query) return districtData;
    return districtData.filter((item) =>
      String(item.district || "").toLowerCase().includes(query)
    );
  }, [districtData, districtSearch]);

  const financialProgress = clampPercentage(overallSummary.used_percentage);
  const physicalProgress = clampPercentage(
    overallSummary.physical_achievement_percentage
  );

  const adminCounts = [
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
  ];

  return (
    <div className="dashboard-container secretary-dashboard-shell">
      <SecretaryLeftNav
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        isMobile={isMobile}
        isTablet={isTablet}
      />
      <div className="main-content-dash">
        <SecretaryHeader toggleSidebar={toggleSidebar} />
        <main className="dashboard-box mt-3 secretary-briefing-dashboard">
          <header className="secretary-briefing-hero">
            <div>
              <span className="secretary-briefing-kicker">
                SECRETARIAT · STATEWIDE BRIEFING
              </span>
              <h1>Program Delivery Brief</h1>
              <p>Administrative reach, district progress, and program totals</p>
            </div>
            <div className="secretary-briefing-tools">
              <span>
                Reporting year <strong>{financialYear}</strong>
              </span>
              <button
                type="button"
                className="secretary-briefing-refresh"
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
              className="secretary-briefing-alert"
            >
              {error}
            </Alert>
          )}

          {loading ? (
            <div className="secretary-briefing-loading" role="status">
              <Spinner animation="border" />
              <span>Preparing the statewide briefing…</span>
            </div>
          ) : error ? null : (
            <>
              <section className="secretary-admin-ribbon" aria-label="Administrative reach">
                {adminCounts.map((item) => (
                  <div className="secretary-admin-stat" key={item.label}>
                    <span className="secretary-admin-stat-icon">{item.icon}</span>
                    <div>
                      <small>{item.label}</small>
                      <strong>{formatAdministrativeNumber(item.value)}</strong>
                    </div>
                  </div>
                ))}
              </section>

              <div className="secretary-operations-layout">
                <aside className="secretary-program-health">
                  <div className="secretary-program-health-heading">
                    <span>STATEWIDE TOTALS</span>
                    <h2>Program health</h2>
                    <p>Combined results for {financialYear}</p>
                  </div>

                  <section className="secretary-rollup-block">
                    <div className="secretary-rollup-title">
                      <span className="secretary-rollup-icon">
                        <FaCoins aria-hidden="true" />
                      </span>
                      <div>
                        <small>Financial utilization</small>
                        <strong>{Number(overallSummary.used_percentage || 0).toFixed(2)}%</strong>
                      </div>
                    </div>
                    <div
                      className="secretary-rollup-track"
                      role="progressbar"
                      aria-label="Financial utilization"
                      aria-valuenow={financialProgress}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <span style={{ width: `${financialProgress}%` }} />
                    </div>
                    <div className="secretary-rollup-values">
                      <span>
                        Allocated <strong>{formatAdministrativeAmount(overallSummary.allocated)}</strong>
                      </span>
                      <span>
                        Spent <strong>{formatAdministrativeAmount(overallSummary.spent)}</strong>
                      </span>
                    </div>
                  </section>

                  <section className="secretary-rollup-block">
                    <div className="secretary-rollup-title">
                      <span className="secretary-rollup-icon">
                        <FaBuilding aria-hidden="true" />
                      </span>
                      <div>
                        <small>Physical achievement</small>
                        <strong>
                          {Number(
                            overallSummary.physical_achievement_percentage || 0
                          ).toFixed(2)}
                          %
                        </strong>
                      </div>
                    </div>
                    <div
                      className="secretary-rollup-track"
                      role="progressbar"
                      aria-label="Physical achievement"
                      aria-valuenow={physicalProgress}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <span style={{ width: `${physicalProgress}%` }} />
                    </div>
                    <div className="secretary-rollup-values">
                      <span>
                        Allocation{" "}
                        <strong>
                          {formatAdministrativeAmount(overallSummary.physical_allocated)}
                        </strong>
                      </span>
                      <span>
                        Achieved <strong>{formatAdministrativeAmount(overallSummary.achieved)}</strong>
                      </span>
                    </div>
                  </section>

                  <div className="secretary-district-total">
                    <span>Districts included</span>
                    <strong>{formatAdministrativeNumber(districtData.length)}</strong>
                  </div>
                </aside>

                <section className="secretary-district-board">
                  <div className="secretary-district-board-heading">
                    <div>
                      <span>DISTRICT PULSE</span>
                      <h2>Progress by district</h2>
                      <p>Financial and physical performance at a glance</p>
                    </div>
                    <label className="secretary-district-search">
                      <FaSearch aria-hidden="true" />
                      <input
                        type="search"
                        value={districtSearch}
                        onChange={(event) => setDistrictSearch(event.target.value)}
                        placeholder="Find a district"
                        aria-label="Find a district"
                      />
                    </label>
                  </div>

                  {filteredDistricts.length ? (
                    <div className="secretary-district-cards">
                      {filteredDistricts.map((district) => {
                        const financial = clampPercentage(district.used_percentage);
                        const physical = clampPercentage(
                          district.physical_achievement_percentage
                        );

                        return (
                          <article className="secretary-district-card" key={district.id}>
                            <div className="secretary-district-card-heading">
                              <h3>{district.district}</h3>
                              <span>
                                {formatAdministrativeNumber(district.schemes.length)} schemes
                              </span>
                            </div>

                            <div className="secretary-district-progress">
                              <div>
                                <span>Financial utilization</span>
                                <strong>{Number(district.used_percentage || 0).toFixed(2)}%</strong>
                              </div>
                              <div className="secretary-district-track">
                                <span style={{ width: `${financial}%` }} />
                              </div>
                              <small>
                                {formatAdministrativeAmount(district.spent)} of{" "}
                                {formatAdministrativeAmount(district.allocated)}
                              </small>
                            </div>

                            <div className="secretary-district-progress">
                              <div>
                                <span>Physical achievement</span>
                                <strong>
                                  {Number(
                                    district.physical_achievement_percentage || 0
                                  ).toFixed(2)}
                                  %
                                </strong>
                              </div>
                              <div className="secretary-district-track secretary-physical-track">
                                <span style={{ width: `${physical}%` }} />
                              </div>
                              <small>
                                {formatAdministrativeAmount(district.achieved)} of{" "}
                                {formatAdministrativeAmount(district.physical_allocated)}
                              </small>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="secretary-district-empty">
                      {districtSearch
                        ? "No districts match your search."
                        : "No district data is available."}
                    </div>
                  )}
                </section>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
};

export default SecretaryDashBoard;
