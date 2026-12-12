
import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Container,
  Row,
  Col,
  Card,
  Button,
  Form,
  Table,
  Spinner,
  Alert,
  Badge,
  Modal,
} from "react-bootstrap";
import {
  FaFish,
  FaPlus,
  FaEdit,
  FaTrash,
  FaSyncAlt,
  FaMapMarkerAlt,
  FaWarehouse,
  FaTimes,
  FaCheck,
} from "react-icons/fa";

import FinanceLeftNav from "../FinanceLeftNav";
import FinanceHeader from "../FinanceHeader";
import { useAuth } from "../../../../context/AuthContext";
import { apiUrl } from "../../../../api";

import "./HatcheryAdd.css";

const HATCHERY_API = apiUrl("hatchery/");
const DISTRICT_API = apiUrl("district-list/");

const getArray = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.results)) return response.results;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.districts)) return response.districts;
  if (Array.isArray(response?.hatcheries)) return response.hatcheries;
  return [];
};

const getErrorMessage = (error) => {
  const message =
    error?.message ||
    error?.response?.data?.detail ||
    error?.response?.data?.message ||
    "Something went wrong. Please try again.";

  return typeof message === "string" ? message : JSON.stringify(message);
};

const HatcheryAdd = () => {
  const { authenticatedFetch } = useAuth();

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);

  const [hatcheries, setHatcheries] = useState([]);
  const [districts, setDistricts] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [editingHatchery, setEditingHatchery] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteItem, setDeleteItem] = useState(null);

  const [form, setForm] = useState({
    hatchery_name: "",
    district: "",
  });

  const [formError, setFormError] = useState("");

  // Responsive sidebar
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

  const toggleSidebar = () => {
    setSidebarOpen((prev) => !prev);
  };

  // Common API request function - same pattern as BudgetScheme
  const requestApi = useCallback(
    async (url, options = {}) => {
      const response = await authenticatedFetch(url, {
        ...options,
        credentials: "include",
        headers: {
          Accept: "application/json",
          ...(options.body ? { "Content-Type": "application/json" } : {}),
          ...options.headers,
        },
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.message ||
            data?.detail ||
            data?.error ||
            `Request failed (${response.status}).`
        );
      }

      return data;
    },
    [authenticatedFetch]
  );

  // Fetch hatcheries and districts
  const fetchData = useCallback(
    async (showLoader = true) => {
      if (showLoader) setLoading(true);
      else setRefreshing(true);

      setError("");

      try {
        const [hatcheryResponse, districtResponse] =
          await Promise.allSettled([
            requestApi(HATCHERY_API),
            requestApi(DISTRICT_API),
          ]);

        if (hatcheryResponse.status === "fulfilled") {
          setHatcheries(getArray(hatcheryResponse.value));
        } else {
          throw hatcheryResponse.reason;
        }

        if (districtResponse.status === "fulfilled") {
          setDistricts(getArray(districtResponse.value));
        } else {
          console.error("District API:", districtResponse.reason);
          setError(
            `Hatcheries loaded, but districts could not be loaded: ${getErrorMessage(
              districtResponse.reason
            )}`
          );
        }
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [requestApi]
  );

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Form handlers
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));

    setFormError("");
    setSuccess("");
  };

  const resetForm = () => {
    setForm({
      hatchery_name: "",
      district: "",
    });
    setEditingHatchery(null);
    setFormError("");
  };

  const handleEdit = (hatchery) => {
    setEditingHatchery(hatchery);
    setForm({
      hatchery_name: hatchery.hatchery_name || "",
      district: hatchery.district || "",
    });
    setFormError("");
    setSuccess("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // POST / PUT
  const handleSubmit = async (e) => {
    e.preventDefault();

    const hatcheryName = form.hatchery_name.trim();
    const district = form.district.trim();

    if (!hatcheryName) {
      setFormError("Please enter the hatchery name.");
      return;
    }

    if (!district) {
      setFormError("Please select a district.");
      return;
    }

    const payload = {
      hatchery_name: hatcheryName,
      district,
    };

    setSaving(true);
    setFormError("");
    setError("");
    setSuccess("");

    try {
      if (editingHatchery) {
        // PUT: update existing hatchery
        await requestApi(HATCHERY_API, {
          method: "PUT",
          body: JSON.stringify({
            id: editingHatchery.id,
            ...payload,
          }),
        });

        setSuccess("Hatchery details updated successfully.");
      } else {
        // POST: create new hatchery
        await requestApi(HATCHERY_API, {
          method: "POST",
          body: JSON.stringify(payload),
        });

        setSuccess("New hatchery added successfully.");
      }

      resetForm();
      await fetchData(false);
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  // Open delete confirmation
  const confirmDelete = (hatchery) => {
    setDeleteItem(hatchery);
    setShowDeleteModal(true);
  };

  // DELETE
  const handleDelete = async () => {
    if (!deleteItem) return;

    setDeleting(true);
    setError("");

    try {
      await requestApi(HATCHERY_API, {
        method: "DELETE",
        body: JSON.stringify({
          hatchery_ids: [deleteItem.id],
        }),
      });

      setShowDeleteModal(false);
      setDeleteItem(null);

      if (editingHatchery?.id === deleteItem.id) {
        resetForm();
      }

      setSuccess("Hatchery deleted successfully.");
      await fetchData(false);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const totalHatcheries = hatcheries.length;

  const districtCount = useMemo(
    () => new Set(hatcheries.map((item) => item.district).filter(Boolean)).size,
    [hatcheries]
  );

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
            <div className="hatchery-loading">
              <Spinner animation="border" />
              <span>Loading hatchery records...</span>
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

        <Container fluid className="dashboard-box mt-3">
          <div className="hatchery-page">

            {/* Page heading */}
            <div className="hatchery-page-header">
              <div className="hatchery-heading-icon">
                <FaFish />
              </div>

              <div className="hatchery-heading-content">
                <span className="hatchery-eyebrow">
                  FISHERIES MANAGEMENT
                </span>
                <h4>Hatchery Management</h4>
                <p>
                  Register and manage hatchery details across districts.
                </p>
              </div>

              <Button
                className="hatchery-refresh-btn"
                onClick={() => fetchData(false)}
                disabled={refreshing}
              >
                <FaSyncAlt className={refreshing ? "hatchery-spin" : ""} />
                <span>Refresh</span>
              </Button>
            </div>

            {/* Alerts */}
            {error && (
              <Alert
                variant="danger"
                dismissible
                onClose={() => setError("")}
                className="hatchery-alert"
              >
                {error}
              </Alert>
            )}

            {success && (
              <Alert
                variant="success"
                dismissible
                onClose={() => setSuccess("")}
                className="hatchery-alert"
              >
                {success}
              </Alert>
            )}

            {/* Summary cards */}
            <Row className="g-3 hatchery-summary-row">
              <Col sm={6} lg={4}>
                <Card className="hatchery-summary-card">
                  <div className="hatchery-summary-icon">
                    <FaWarehouse />
                  </div>
                  <div>
                    <span>Total Registered Hatcheries</span>
                    <h3>{totalHatcheries}</h3>
                  </div>
                </Card>
              </Col>

              <Col sm={6} lg={4}>
                <Card className="hatchery-summary-card">
                  <div className="hatchery-summary-icon district-icon">
                    <FaMapMarkerAlt />
                  </div>
                  <div>
                    <span>Districts Covered</span>
                    <h3>{districtCount}</h3>
                  </div>
                </Card>
              </Col>
            </Row>

            {/* Registration form */}
            <Card className="hatchery-form-card">
              <div className="hatchery-card-heading">
                <div>
                  <span className="hatchery-section-label">
                    HATCHERY REGISTRATION
                  </span>
                  <h5>
                    {editingHatchery ? "Update Hatchery" : "Add New Hatchery"}
                  </h5>
                  <p>
                    Enter the hatchery name and select its district.
                  </p>
                </div>

                {editingHatchery && (
                  <Badge bg="warning" text="dark" className="hatchery-edit-badge">
                    Editing Record #{editingHatchery.id}
                  </Badge>
                )}
              </div>

              <Form onSubmit={handleSubmit}>
                {formError && (
                  <Alert variant="danger" className="hatchery-alert">
                    {formError}
                  </Alert>
                )}

                <Row className="g-3 align-items-end">
                  <Col lg={5} md={6}>
                    <Form.Group>
                      <Form.Label>
                        Hatchery Name <span className="text-danger">*</span>
                      </Form.Label>
                      <Form.Control
                        type="text"
                        name="hatchery_name"
                        placeholder="Enter hatchery name"
                        value={form.hatchery_name}
                        onChange={handleChange}
                        maxLength={200}
                        required
                      />
                    </Form.Group>
                  </Col>

                  <Col lg={4} md={6}>
                    <Form.Group>
                      <Form.Label>
                        District <span className="text-danger">*</span>
                      </Form.Label>
                      <Form.Select
                        name="district"
                        value={form.district}
                        onChange={handleChange}
                        required
                      >
                        <option value="">Select district</option>
                        {districts.map((district) => (
                          <option
                            key={district.id}
                            value={district.district}
                          >
                            {district.district}
                          </option>
                        ))}
                      </Form.Select>
                    </Form.Group>
                  </Col>

                  <Col lg={3} md={12}>
                    <div className="hatchery-form-actions">
                      <Button
                        type="submit"
                        className="hatchery-submit-btn"
                        disabled={saving}
                      >
                        {saving ? (
                          <Spinner size="sm" />
                        ) : editingHatchery ? (
                          <FaCheck />
                        ) : (
                          <FaPlus />
                        )}
                        {saving
                          ? "Saving..."
                          : editingHatchery
                          ? "Update Hatchery"
                          : "Add Hatchery"}
                      </Button>

                      {editingHatchery && (
                        <Button
                          type="button"
                          className="hatchery-cancel-btn"
                          onClick={resetForm}
                          disabled={saving}
                          title="Cancel editing"
                        >
                          <FaTimes />
                        </Button>
                      )}
                    </div>
                  </Col>
                </Row>
              </Form>
            </Card>

            {/* Hatchery register */}
            <Card className="hatchery-table-card">
              <div className="hatchery-table-heading">
                <div>
                  <span className="hatchery-section-label">
                    MASTER REGISTER
                  </span>
                  <h5>Registered Hatcheries</h5>
                  <p>
                    Hatchery records available in the Fisheries MIS portal.
                  </p>
                </div>

                <Badge className="hatchery-record-count">
                  {hatcheries.length} Records
                </Badge>
              </div>

              <div className="hatchery-table-wrap">
                <Table responsive className="hatchery-table mb-0">
                  <thead>
                      <tr>
                        <th className="text-center">S.No.</th>
                        <th>Hatchery Name</th>
                        <th>District</th>
                        <th className="text-center">Block</th>
                        <th className="text-center">Area (hect)</th>
                        <th className="text-center">Status</th>
                        <th className="text-center">Hatchery Type</th>
                        <th className="text-center">Actions</th>
                      </tr>
                  </thead>

                  <tbody>
                    {hatcheries.length === 0 ? (
                      <tr>
                        <td colSpan="4">
                          <div className="hatchery-empty-state">
                            <FaWarehouse />
                            <strong>No hatchery records found</strong>
                            <span>
                              Add a new hatchery using the registration form.
                            </span>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      hatcheries.map((hatchery, index) => (
                        <tr key={hatchery.id}>
                          <td className="text-center hatchery-sno">
                            {index + 1}
                          </td>

                          <td>
                            <div className="hatchery-name-cell">
                              <div className="hatchery-row-icon">
                                <FaFish />
                              </div>
                              <div>
                                <strong>{hatchery.hatchery_name || "-"}</strong>
                                <small>Record #{hatchery.id}</small>
                              </div>
                            </div>
                          </td>

                            <td>
                              <span className="hatchery-district">
                                <FaMapMarkerAlt />
                                {hatchery.district || "-"}
                              </span>
                            </td>

                            <td className="text-center hatchery-block">
                              {hatchery.block || "-"}
                            </td>

                            <td className="text-center hatchery-area">
                              {hatchery.area_in_hect !== null && hatchery.area_in_hect !== undefined
                                ? hatchery.area_in_hect
                                : "-"}
                            </td>

                            <td className="text-center hatchery-status">
                              <span
                                className={`hatchery-status-badge ${
                                  hatchery.hatc_is_active ? "hatchery-active" : "hatchery-inactive"
                                }`}
                              >
                                {hatchery.hatc_is_active ? "Active" : "Inactive"}
                              </span>
                            </td>

                            <td className="text-center hatchery-type">
                              {hatchery.hatchery_type || "-"}
                            </td>

                            <td>
                              <div className="hatchery-row-actions">
                              <Button
                                className="hatchery-edit-btn"
                                title="Edit hatchery"
                                aria-label={`Edit ${hatchery.hatchery_name}`}
                                onClick={() => handleEdit(hatchery)}
                              >
                                <FaEdit />
                              </Button>

                              <Button
                                className="hatchery-delete-btn"
                                title="Delete hatchery"
                                aria-label={`Delete ${hatchery.hatchery_name}`}
                                onClick={() => confirmDelete(hatchery)}
                              >
                                <FaTrash />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </Table>
              </div>

              <div className="hatchery-table-footer">
                Showing <strong>{hatcheries.length}</strong> registered
                hatchery records
              </div>
            </Card>
          </div>
        </Container>
      </div>

      {/* Delete confirmation */}
      <Modal
        show={showDeleteModal}
        onHide={() => !deleting && setShowDeleteModal(false)}
        centered
        size="sm"
        className="hatchery-delete-modal"
      >
        <Modal.Body>
          <div className="hatchery-delete-icon">
            <FaTrash />
          </div>

          <h5>Delete Hatchery?</h5>
          <p>
            Are you sure you want to delete{" "}
            <strong>{deleteItem?.hatchery_name}</strong>? This action cannot
            be undone.
          </p>

          <div className="hatchery-delete-actions">
            <Button
              variant="light"
              onClick={() => setShowDeleteModal(false)}
              disabled={deleting}
            >
              Cancel
            </Button>

            <Button
              variant="danger"
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting ? (
                <Spinner size="sm" />
              ) : (
                <>
                  <FaTrash className="me-1" />
                  Delete
                </>
              )}
            </Button>
          </div>
        </Modal.Body>
      </Modal>
    </div>
  );
};

export default HatcheryAdd;
