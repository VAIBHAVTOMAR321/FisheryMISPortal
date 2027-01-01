import React, { useState, useEffect, useCallback } from "react";
import { Container, Row, Col, Card, Spinner, Alert, Button, Modal, Form, Table, InputGroup, FormControl, FormSelect } from "react-bootstrap";
import {
  FaEdit,
  FaSearch,
  FaTimes,
  FaCheck,
  FaSpinner,
  FaExclamationTriangle,
  FaBuilding,
  FaMapMarkedAlt,
  FaUsers,
  FaClipboardList,
} from "react-icons/fa";
import { useAuth } from "../../../../context/AuthContext";
import { apiUrl } from "../../../../api";
import DirectorLeftNav from "../DirectorLeftNav";
import DirectorTopnav from "../DirectorTopnav";
import "../../dd_login/ad_list/ADList.css";

const ADMIN_DISTRICT_URL = apiUrl("administrative-district/");

const readApiResponse = async (response) => {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data?.message || data?.detail || data?.error;
    throw new Error(
      typeof message === "string"
        ? message
        : message
          ? JSON.stringify(message)
          : `Request failed (${response.status}).`
    );
  }
  return data;
};

const DirectorOurAD = ({ LeftNav = DirectorLeftNav, TopNav = DirectorTopnav }) => {
  const { authenticatedFetch, loading: authLoading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const [districts, setDistricts] = useState([]);
  const [filteredDistricts, setFilteredDistricts] = useState([]);
  const [districtOptions, setDistrictOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingDistrict, setEditingDistrict] = useState(null);
  const [formData, setFormData] = useState({
    district: "",
    off_name: "",
  });
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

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

  const fetchDistricts = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await authenticatedFetch(ADMIN_DISTRICT_URL, {
        method: "GET",
        credentials: "include",
        headers: { Accept: "application/json" },
      });
      const data = await readApiResponse(response);
      const records = Array.isArray(data)
        ? data
        : Array.isArray(data?.results)
          ? data.results
          : Array.isArray(data?.data)
            ? data.data
            : Array.isArray(data?.districts)
              ? data.districts
              : [];
      setDistricts(records);
      setDistrictOptions(records.map((d) => ({ value: d.district || d.id, label: d.district })));
      setFilteredDistricts(records);
    } catch (err) {
      setError(err.message);
      console.error("Error fetching districts:", err);
    } finally {
      setLoading(false);
    }
  }, [authenticatedFetch]);

  useEffect(() => {
    if (authLoading) return;
    fetchDistricts();
  }, [authLoading, fetchDistricts]);

  useEffect(() => {
    let filtered = districts;
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (d) =>
          d.district?.toLowerCase().includes(term) ||
          d.off_name?.toLowerCase().includes(term) ||
          String(d.id).includes(term)
      );
    }
    setFilteredDistricts(filtered);
  }, [districts, searchTerm]);

  const validateForm = () => {
    const errors = {};
    if (!formData.district.trim()) errors.district = "District is required";
    if (!formData.off_name.trim()) errors.off_name = "Officer name is required";
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (formErrors[name]) {
      setFormErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const openEditModal = (district) => {
    setEditingDistrict(district);
    setFormData({
      district: district.district || "",
      off_name: district.off_name || "",
    });
    setFormErrors({});
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingDistrict(null);
    setFormErrors({});
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      const payload = {
        id: editingDistrict?.id,
        district: formData.district.trim(),
        off_name: formData.off_name.trim(),
      };

      const response = await authenticatedFetch(ADMIN_DISTRICT_URL, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
      });

      await readApiResponse(response);
      closeModal();
      fetchDistricts();
    } catch (err) {
      setError(err.message);
      console.error("Error saving district:", err);
    } finally {
      setSubmitting(false);
    }
  };

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  if (loading) {
    return (
      <div className="dashboard-container">
        <LeftNav
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
          isMobile={isMobile}
          isTablet={isTablet}
        />
        <div className="main-content-dash">
          <TopNav toggleSidebar={toggleSidebar} />
          <Container fluid className="dashboard-box mt-3">
            <div className="loading-container">
              <Spinner animation="border" size="lg" className="text-primary" />
              <p className="mt-2 text-muted">Loading districts...</p>
            </div>
          </Container>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      <LeftNav
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        isMobile={isMobile}
        isTablet={isTablet}
      />
      <div className="main-content-dash">
        <TopNav toggleSidebar={toggleSidebar} />

        <Container fluid className="dashboard-box mt-3">
          <div className="page-header">
            <div className="header-content">
              <h2 className="page-title">
                <FaBuilding className="me-2" /> District Management
              </h2>
              <p className="page-subtitle">
                Manage administrative districts and responsible officers
              </p>
            </div>
          </div>

          {error && (
            <Alert variant="danger" dismissible onClose={() => setError(null)} className="alert-custom">
              <FaExclamationTriangle className="me-2" /> {error}
            </Alert>
          )}

          <div className="stat-cards-row">
            <div className="stat-card stat-total">
              <div className="stat-icon bg-primary-light text-primary">
                <FaBuilding />
              </div>
              <div className="stat-info">
                <div className="stat-title">Total Districts</div>
                <div className="stat-value">{districts.length}</div>
              </div>
            </div>
            <div className="stat-card stat-officers">
              <div className="stat-icon bg-success-light text-success">
                <FaUsers />
              </div>
              <div className="stat-info">
                <div className="stat-title">Officers Assigned</div>
                <div className="stat-value">
                  {districts.filter((d) => d.off_name).length}
                </div>
              </div>
            </div>
            <div className="stat-card stat-unassigned">
              <div className="stat-icon bg-warning-light text-warning">
                <FaClipboardList />
              </div>
              <div className="stat-info">
                <div className="stat-title">Unassigned</div>
                <div className="stat-value">
                  {districts.filter((d) => !d.off_name).length}
                </div>
              </div>
            </div>
          </div>

          <Card className="district-card">
            <Card.Header className="card-header-custom">
              <div className="header-row">
                <h5 className="mb-0">
                  <FaMapMarkedAlt className="me-2" /> District List
                </h5>
                <div className="header-actions">
                  <div className="search-filter-group">
                    <InputGroup className="search-input-group" size="sm">
                      <InputGroup.Text className="bg-transparent border-end-0">
                        <FaSearch className="text-muted" />
                      </InputGroup.Text>
                      <FormControl
                        placeholder="Search by district or officer name..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="border-start-0"
                      />
                    </InputGroup>
                  </div>
                </div>
              </div>
            </Card.Header>

            <Card.Body className="p-0">
              {filteredDistricts.length === 0 ? (
                <div className="empty-state">
                  <FaBuilding className="empty-icon" />
                  <h5 className="mt-3">No Districts Found</h5>
                  <p className="text-muted">
                    {searchTerm ? "Try adjusting your search criteria" : "No districts available"}
                  </p>
                </div>
              ) : (
                <div className="table-responsive-custom">
                  <Table className="district-table mb-0" responsive="sm">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>District</th>
                        <th>Officer Name</th>
                        <th className="text-end">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredDistricts.map((district) => (
                        <tr key={district.id}>
                          <td>{district.id}</td>
                          <td>
                            <div className="district-name">
                              <strong>{district.district}</strong>
                            </div>
                          </td>
                          <td>
                            {district.off_name ? (
                              <div className="officer-name">
                                <strong>{district.off_name}</strong>
                              </div>
                            ) : (
                              <span className="text-muted">Not assigned</span>
                            )}
                          </td>
                          <td>
                            <div className="action-buttons d-flex gap-1 justify-content-end">
                              <Button
                                variant="outline-primary"
                                size="sm"
                                onClick={() => openEditModal(district)}
                                className="action-btn"
                                title="Edit"
                              >
                                <FaEdit />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </div>
              )}
            </Card.Body>
          </Card>

          <Modal show={showModal} onHide={closeModal} size="lg" centered backdrop="static" keyboard={false}>
            <Modal.Header closeButton>
              <Modal.Title className="fw-bold">
                <FaEdit className="me-2 text-primary" /> Edit District Officer
              </Modal.Title>
            </Modal.Header>
            <Modal.Body>
              <Form onSubmit={handleSubmit} noValidate>
                <Row className="g-3">
                  <Col md={6}>
                    <Form.Group controlId="district">
                      <Form.Label className="fw-semibold">
                        District <span className="text-danger">*</span>
                      </Form.Label>
                      <FormSelect
                        name="district"
                        value={formData.district}
                        onChange={handleInputChange}
                        className={formErrors.district ? "is-invalid" : ""}
                      >
                        <option value="">Select District</option>
                        {districtOptions.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </FormSelect>
                      <Form.Control.Feedback type="invalid">{formErrors.district}</Form.Control.Feedback>
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group controlId="off_name">
                      <Form.Label className="fw-semibold">
                        Officer Name <span className="text-danger">*</span>
                      </Form.Label>
                      <Form.Control
                        type="text"
                        name="off_name"
                        value={formData.off_name}
                        onChange={handleInputChange}
                        placeholder="Enter responsible officer name"
                        className={formErrors.off_name ? "is-invalid" : ""}
                        autoFocus
                      />
                      <Form.Control.Feedback type="invalid">{formErrors.off_name}</Form.Control.Feedback>
                    </Form.Group>
                  </Col>
                </Row>
              </Form>
            </Modal.Body>
            <Modal.Footer>
              <Button variant="secondary" onClick={closeModal} disabled={submitting}>
                <FaTimes className="me-1" /> Cancel
              </Button>
              <Button variant="primary" type="submit" onClick={handleSubmit} disabled={submitting}>
                {submitting ? (
                  <>
                    <FaSpinner className="me-1 fa-spin" /> Saving...
                  </>
                ) : (
                  <>
                    <FaCheck className="me-1" /> Update District
                  </>
                )}
              </Button>
            </Modal.Footer>
          </Modal>
        </Container>
      </div>
    </div>
  );
};

export default DirectorOurAD;
