import React, { useState, useEffect, useMemo, useCallback } from "react";
import { Container, Row, Col, Card, Spinner, Alert, Form, Table, Badge } from "react-bootstrap";
import {
  FaLayerGroup,
  FaCube,
  FaChartArea,
  FaFilter,
  FaClock,
  FaInfoCircle,
} from "react-icons/fa";
import FinanceLeftNav from "../FinanceLeftNav";
import FinanceHeader from "../FinanceHeader";
import { useAuth } from "../../../../context/AuthContext";
import { apiUrl } from "../../../../api";
import "./ComponentBudgetPhy.css";

const API_URL = apiUrl("scheme-component-summary/");

const getArray = (value) => {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.results)) return value.results;
  if (Array.isArray(value?.data)) return value.data;
  return [];
};

const extractFinancialYears = (records) => {
  const years = new Set();
  records.forEach((r) => {
    if (r.financial_year) years.add(String(r.financial_year));
    else if (r.session) years.add(String(r.session));
    else if (r.year) years.add(String(r.year));
  });
  return [...years].sort();
};

const formatNumber = (value, decimals = 2) => {
  const num = Number(value);
  if (!Number.isFinite(num)) return "0";
  return num.toLocaleString("en-IN", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
};

const getUnit = (record) => {
  return record.unit || record.component_unit || record.unit_name || "";
};

const ComponentBudgetPhy = () => {
  const { authenticatedFetch } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);

  const [records, setRecords] = useState([]);
  const [financialYears, setFinancialYears] = useState([]);
  const [selectedYear, setSelectedYear] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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

  const toggleSidebar = () => setSidebarOpen((prev) => !prev);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await authenticatedFetch(API_URL, {
        method: "GET",
        credentials: "include",
        headers: {
          Accept: "application/json",
        },
      });

      const data = await response.json().catch(() => null);
      if (!response.ok) {
        const message =
          data?.message ||
          data?.detail ||
          data?.error ||
          `Request failed (${response.status}).`;
        throw new Error(
          typeof message === "string" ? message : JSON.stringify(message)
        );
      }

      const raw = getArray(data);

      const years = extractFinancialYears(raw);
      setFinancialYears(years);
      setSelectedYear((current) => current || years[years.length - 1] || "");

      setRecords(raw);
    } catch (err) {
      setError(err.message || "Unable to load component physical budget.");
      setRecords([]);
    } finally {
      setLoading(false);
    }
  }, [authenticatedFetch]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleYearChange = (event) => {
    setSelectedYear(event.target.value);
  };

  const filteredRecords = useMemo(() => {
    if (!selectedYear) return records;
    return records.filter(
      (r) =>
        String(r.financial_year || r.session || r.year) === selectedYear
    );
  }, [records, selectedYear]);

  const schemeGroups = useMemo(() => {
    const map = new Map();
    filteredRecords.forEach((r) => {
      const key = r.scheme_name || "Unknown Scheme";
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(r);
    });
    return [...map.entries()];
  }, [filteredRecords]);

  const totalPhysical = useMemo(() => {
    return filteredRecords.reduce(
      (sum, r) => sum + Number(r.component_total_physical_allotment || 0),
      0
    );
  }, [filteredRecords]);

  const totalAllotted = useMemo(() => {
    return filteredRecords.reduce(
      (sum, r) => sum + Number(r.total_allot_physical_target || 0),
      0
    );
  }, [filteredRecords]);

  const totalAchieved = useMemo(() => {
    return filteredRecords.reduce((sum, r) => {
      const achieved =
        Number(r.total_achieved_physical_target ||
          r.achieved_target ||
          r.total_allot_physical_target ||
          0);
      return sum + achieved;
    }, 0);
  }, [filteredRecords]);

  if (loading) {
    return (
      <div className="dashboard-container">
        <FinanceLeftNav
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
          isMobile={isMobile}
          isTablet={isTablet}
        />
        <div className="main-content-dash">
          <FinanceHeader toggleSidebar={toggleSidebar} />
          <Container fluid className="dashboard-box mt-3">
            <div className="cbp-loading-wrapper">
              <Spinner animation="border" className="mb-3" />
              <p className="cbp-loading-text">Loading component physical budget...</p>
            </div>
          </Container>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dashboard-container">
        <FinanceLeftNav
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
          isMobile={isMobile}
          isTablet={isTablet}
        />
        <div className="main-content-dash">
          <FinanceHeader toggleSidebar={toggleSidebar} />
          <Container fluid className="dashboard-box mt-3">
            <Alert variant="danger" className="cbp-error-alert">
              <FaInfoCircle /> {error}
            </Alert>
          </Container>
        </div>
      </div>
    );
  }

  if (records.length === 0) {
    return (
      <div className="dashboard-container">
        <FinanceLeftNav
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
          isMobile={isMobile}
          isTablet={isTablet}
        />
        <div className="main-content-dash">
          <FinanceHeader toggleSidebar={toggleSidebar} />
          <Container fluid className="dashboard-box mt-3">
            <div className="cbp-empty-wrapper">
              <FaCube className="cbp-empty-icon" />
              <h3>No Records Found</h3>
              <p>
                No component physical budget records available for the selected
                session.
              </p>
            </div>
          </Container>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      <FinanceLeftNav
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        isMobile={isMobile}
        isTablet={isTablet}
      />
      <div className="main-content-dash">
        <FinanceHeader toggleSidebar={toggleSidebar} />

        <Container fluid className="dashboard-box mt-3 cbp-container">
          <header className="cbp-header">
            <div className="cbp-header-left">
              <div className="cbp-header-mark">
                <FaLayerGroup />
              </div>
              <div className="cbp-header-copy">
                <span className="cbp-kicker">
                  FINANCE MANAGEMENT &middot; COMPONENT BUDGET
                </span>
                <h1 className="cbp-title">Component-wise Physical Budget</h1>
                <p className="cbp-subtitle">
                  View and track scheme-wise component physical targets for
                  2026&ndash;27.
                </p>
              </div>
            </div>
            <div className="cbp-header-right">
              <Badge className="cbp-session-badge">
                {selectedYear || "All Sessions"}
              </Badge>
            </div>
          </header>

          <div className="cbp-toolbar">
            <Form.Group className="cbp-year-filter-group" as={Row}>
              <Form.Label column sm="3" className="cbp-year-label">
                <FaFilter /> Financial Year / Session
              </Form.Label>
              <Col sm={9}>
                <Form.Select
                  className="cbp-year-select"
                  value={selectedYear}
                  onChange={handleYearChange}
                >
                  <option value="">All Sessions</option>
                  {financialYears.map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </Form.Select>
              </Col>
            </Form.Group>
          </div>

          <Row className="g-3 cbp-stats-row">
            <Col sm={6} md={4} lg={3}>
              <Card className="cbp-stat-card cbp-stat-total">
                <div className="cbp-stat-icon"><FaChartArea /></div>
                <div>
                  <span className="cbp-stat-label">Total Physical Target</span>
                  <strong className="cbp-stat-value">
                    {formatNumber(totalPhysical)}
                  </strong>
                  <small className="cbp-stat-unit">units</small>
                </div>
              </Card>
            </Col>
            <Col sm={6} md={4} lg={3}>
              <Card className="cbp-stat-card cbp-stat-allotted">
                <div className="cbp-stat-icon"><FaCube /></div>
                <div>
                  <span className="cbp-stat-label">Total Allotted Target</span>
                  <strong className="cbp-stat-value">
                    {formatNumber(totalAllotted)}
                  </strong>
                  <small className="cbp-stat-unit">units</small>
                </div>
              </Card>
            </Col>
            <Col sm={6} md={4} lg={3}>
              <Card className="cbp-stat-card cbp-stat-achieved">
                <div className="cbp-stat-icon"><FaClock /></div>
                <div>
                  <span className="cbp-stat-label">Total Achieved Target</span>
                  <strong className="cbp-stat-value">
                    {formatNumber(totalAchieved)}
                  </strong>
                  <small className="cbp-stat-unit">units</small>
                </div>
              </Card>
            </Col>
            <Col sm={6} md={4} lg={3}>
              <Card className="cbp-stat-card cbp-stat-schemes">
                <div className="cbp-stat-icon"><FaLayerGroup /></div>
                <div>
                  <span className="cbp-stat-label">Schemes</span>
                  <strong className="cbp-stat-value">
                    {schemeGroups.length}
                  </strong>
                  <small className="cbp-stat-unit">in session</small>
                </div>
              </Card>
            </Col>
          </Row>

          <Card className="cbp-table-card">
            <div className="cbp-table-heading">
              <div>
                <span className="cbp-section-kicker">COMPONENT REGISTER</span>
                <h3>Scheme-wise Physical Budget Details</h3>
              </div>
              <span className="cbp-record-count">
                {schemeGroups.length} scheme{schemeGroups.length !== 1 ? "s" : ""} &middot;
                {filteredRecords.length} component record{filteredRecords.length !== 1 ? "s" : ""}
              </span>
            </div>
            <div className="cbp-table-wrap">
              <Table responsive striped bordered className="cbp-table cbp-table-striped mb-0">
                <thead className="cbp-thead">
                  <tr>
                    <th className="cbp-col-sno">S.No.</th>
                    <th className="cbp-col-scheme">Scheme Name</th>
                    <th className="cbp-col-component">Component Name</th>
                    <th className="cbp-col-numeric">Physical Target</th>
                    <th className="cbp-col-numeric">Allotted Target</th>
                    <th className="cbp-col-numeric">Achieved Target</th>
                  </tr>
                </thead>
                <tbody>
                   {schemeGroups.map(([schemeName, components], groupIndex) => {
                     return components.map((component, compIndex) => {
                       const isFirst = compIndex === 0;
                       const sno = groupIndex + 1;
                      const unit = getUnit(component);
                      const physical = Number(
                        component.component_total_physical_allotment || 0
                      );
                      const allotted = Number(
                        component.total_allot_physical_target || 0
                      );
                      const achieved = Number(
                        component.total_achieved_physical_target ||
                          component.achieved_target ||
                          component.total_allot_physical_target ||
                          0
                      );
                      return (
                        <tr key={`cbp-${schemeName}-${component.component_name}-${compIndex}`}>
                          {isFirst ? (
                            <td className="cbp-col-sno" rowSpan={components.length}>
                              {sno}
                            </td>
                          ) : null}
                          {isFirst ? (
                            <td
                              className="cbp-col-scheme cbp-scheme-group"
                              rowSpan={components.length}
                            >
                              {schemeName}
                            </td>
                          ) : null}
                          <td className="cbp-col-component">
                            <strong>{component.component_name}</strong>
                          </td>
                          <td className="cbp-col-numeric text-end">
                            {formatNumber(physical)} {unit}
                          </td>
                          <td className="cbp-col-numeric text-end cbp-val-allotted">
                            {formatNumber(allotted)} {unit}
                          </td>
                          <td className="cbp-col-numeric text-end cbp-val-achieved">
                            {formatNumber(achieved)} {unit}
                          </td>
                        </tr>
                      );
                    });
                  })}
                </tbody>
              </Table>
            </div>
          </Card>
        </Container>
      </div>
    </div>
  );
};

export default ComponentBudgetPhy;
