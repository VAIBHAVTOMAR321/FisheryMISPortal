import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Badge, Button, Card, Container, Form, Spinner, Table } from "react-bootstrap";
import { FaCheck, FaRedoAlt, FaTimes } from "react-icons/fa";
import InspectorLeftNav from "../InspectorLeftNav";
import InspectorHeader from "../InspectorHeader";
import { useAuth } from "../../../../context/AuthContext";
import { apiUrl } from "../../../../api";
import "./MyFarmers.css";

const FARMERS_API = apiUrl("inspector/farmers/");

const getErrorMessage = (data, fallback) =>
  typeof data === "string" ? data : data?.detail || data?.message || data?.error || fallback;

const unwrapFarmers = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.results)) return payload.results;
  return [];
};

const MyFarmers = () => {
  const { authenticatedFetch, loading: authLoading } = useAuth();

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const [farmers, setFarmers] = useState([]);
  const [inspectorInfo, setInspectorInfo] = useState({
    inspectorId: "",
    district: "",
    allottedBlocks: [],
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const district = inspectorInfo.district;
  const allottedBlocks = inspectorInfo.allottedBlocks;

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

  const apiRequest = useCallback(async (url, options = {}) => {
    if (typeof authenticatedFetch !== "function") {
      throw new Error("Authentication is not ready. Please sign in again.");
    }

    const response = await authenticatedFetch(url, {
      ...options,
      credentials: "include",
      cache: "no-store",
      headers: {
        Accept: "application/json",
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        "Cache-Control": "no-cache",
        ...options.headers,
      },
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(getErrorMessage(data, `Request failed (${response.status}).`));
    }
    return data;
  }, [authenticatedFetch]);

  const fetchFarmers = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    setError("");
    try {
      const response = await apiRequest(FARMERS_API);

      setInspectorInfo({
        inspectorId: response?.inspector_id || "",
        district: response?.district || "",
        allottedBlocks: Array.isArray(response?.allotted_blocks)
          ? response.allotted_blocks
          : [],
      });
      setFarmers(unwrapFarmers(response));
    } catch (err) {
      setError(err.message || "Unable to fetch farmer records.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [apiRequest]);

  useEffect(() => {
    if (!authLoading) fetchFarmers();
  }, [authLoading, fetchFarmers]);

  const updateStatus = async (farmer, nextStatus) => {
    if (!farmer?.id || updatingId !== null) return;

    setUpdatingId(farmer.id);
    setError("");
    setSuccess("");

    const payload = {
      id: farmer.id,
      status: nextStatus,
    };

    try {
      await apiRequest(FARMERS_API, {
        method: "PUT",
        body: JSON.stringify(payload),
      });

      setSuccess(
        `${farmer.farmer_name || "Farmer"} marked as ${nextStatus}.`
      );

      // Fetch fresh server values after the PUT rather than relying only on optimistic state.
      await fetchFarmers(true);
    } catch (err) {
      setError(err.message || "Unable to update farmer status.");
    } finally {
      setUpdatingId(null);
    }
  };

  const visibleFarmers = useMemo(() => {
    const query = search.trim().toLowerCase();

    return farmers.filter((farmer) => {
      const status = String(farmer.status || "").toLowerCase();
      const statusMatches = statusFilter === "all" || status === statusFilter;
      const searchMatches =
        !query ||
        [
          farmer.farmer_name,
          farmer.reg_no,
          farmer.mobile_num,
          farmer.block,
          farmer.far_id,
        ].some((value) => String(value || "").toLowerCase().includes(query));

      return statusMatches && searchMatches;
    });
  }, [farmers, search, statusFilter]);

  const approvedCount = farmers.filter(
    (farmer) => String(farmer.status).toLowerCase() === "approved"
  ).length;
  const unapprovedCount = farmers.filter(
    (farmer) => String(farmer.status).toLowerCase() === "unapproved"
  ).length;

  const toggleSidebar = () => setSidebarOpen((previous) => !previous);

  return (
    <div className="dashboard-container myfarmers-dashboard">
      <InspectorLeftNav
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        isMobile={isMobile}
        isTablet={isTablet}
      />

      <div className="main-content-dash">
        <InspectorHeader toggleSidebar={toggleSidebar} />

        <Container fluid className="dashboard-box mt-3 myfarmers-page">
          <div className="myfarmers-heading">
            <div>
              <span className="myfarmers-eyebrow">FARMER MANAGEMENT</span>
              <h1>My Farmers</h1>
              <p>
                Farmer registrations assigned to your district
                {district ? <strong> · {district}</strong> : ""}
                {allottedBlocks.length > 0 ? (
                  <strong> · {allottedBlocks.join(", ")}</strong>
                ) : ""}
              </p>
            </div>
            <Button
              variant="outline-primary"
              size="sm"
              className="myfarmers-refresh"
              onClick={() => fetchFarmers(true)}
              disabled={loading || refreshing || authLoading}
            >
              {refreshing ? <Spinner size="sm" animation="border" /> : <FaRedoAlt />}
              Refresh
            </Button>
          </div>

          {error && (
            <Alert
              variant="danger"
              dismissible
              className="myfarmers-alert"
              onClose={() => setError("")}
            >
              {error}
            </Alert>
          )}
          {success && (
            <Alert
              variant="success"
              dismissible
              className="myfarmers-alert"
              onClose={() => setSuccess("")}
            >
              {success}
            </Alert>
          )}

          <div className="myfarmers-summary">
            <Card className="myfarmers-stat-card">
              <Card.Body>
                <span>Total Farmers</span>
                <strong>{farmers.length}</strong>
              </Card.Body>
            </Card>
            <Card className="myfarmers-stat-card approved">
              <Card.Body>
                <span>Approved</span>
                <strong>{approvedCount}</strong>
              </Card.Body>
            </Card>
            <Card className="myfarmers-stat-card unapproved">
              <Card.Body>
                <span>Unapproved</span>
                <strong>{unapprovedCount}</strong>
              </Card.Body>
            </Card>
          </div>

          <Card className="myfarmers-list-card">
            <Card.Header className="myfarmers-toolbar">
              <div>
                <span className="myfarmers-section-label">DISTRICT REGISTRATIONS</span>
                <h2>Farmer List</h2>
                <small>{visibleFarmers.length} records shown</small>
              </div>

              <div className="myfarmers-filters">
                <Form.Control
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search name, reg. no., mobile..."
                  aria-label="Search farmers"
                />
                <Form.Select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  aria-label="Filter by approval status"
                >
                  <option value="all">All Statuses</option>
                  <option value="approved">Approved</option>
                  <option value="unapproved">Unapproved</option>
                </Form.Select>
              </div>
            </Card.Header>

            <div className="myfarmers-table-wrap">
              <Table className="myfarmers-table mb-0">
                <thead>
                  <tr>
                    <th>S.No.</th>
                    <th>Farmer Name</th>
                    <th>Reg. No.</th>
                    <th>Mobile Number</th>
                    <th>Block</th>
                    <th>Status</th>
                    <th className="myfarmers-action-heading">Approval Action</th>
                  </tr>
                </thead>
                <tbody>
                  {loading || authLoading ? (
                    <tr>
                      <td colSpan={7} className="myfarmers-state">
                        <Spinner size="sm" animation="border" /> Loading farmer records...
                      </td>
                    </tr>
                  ) : visibleFarmers.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="myfarmers-state">
                        No farmer records found for {district || "your district"}.
                      </td>
                    </tr>
                  ) : (
                    visibleFarmers.map((farmer, index) => {
                      const status = String(farmer.status || "unapproved").toLowerCase();
                      const isApproved = status === "approved";
                      const isUpdating = updatingId === farmer.id;

                      return (
                        <tr key={farmer.id}>
                          <td>{index + 1}</td>
                          <td className="myfarmers-name">{farmer.farmer_name || "—"}</td>
                          <td>{farmer.reg_no || "—"}</td>
                          <td>{farmer.mobile_num || "—"}</td>
                          <td>{farmer.block || "—"}</td>
                          <td>
                            <Badge className={`myfarmers-status ${isApproved ? "is-approved" : "is-unapproved"}`}>
                              {isApproved ? "Approved" : status === "unapproved" ? "Unapproved" : status}
                            </Badge>
                          </td>
                          <td>
                            {isApproved ? (
                              <Button
                                size="sm"
                                variant="outline-danger"
                                className="myfarmers-status-btn"
                                onClick={() => updateStatus(farmer, "unapproved")}
                                disabled={updatingId !== null}
                              >
                                {isUpdating ? <Spinner size="sm" animation="border" /> : <FaTimes />}
                                Mark Unapproved
                              </Button>
                            ) : (
                              <Button
                                size="sm"
                                variant="success"
                                className="myfarmers-status-btn"
                                onClick={() => updateStatus(farmer, "approved")}
                                disabled={updatingId !== null}
                              >
                                {isUpdating ? <Spinner size="sm" animation="border" /> : <FaCheck />}
                                Approve
                              </Button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </Table>
            </div>

            <Card.Footer className="myfarmers-footer">
              <span>District: <strong>{district || "Not available"}</strong></span>
              <span>Allotted Blocks: <strong>{allottedBlocks.length ? allottedBlocks.join(", ") : "Not available"}</strong></span>
              <span>Total: <strong>{farmers.length}</strong></span>
              <span>Approved: <strong>{approvedCount}</strong></span>
              <span>Unapproved: <strong>{unapprovedCount}</strong></span>
            </Card.Footer>
          </Card>
        </Container>
      </div>
    </div>
  );
};

export default MyFarmers;
