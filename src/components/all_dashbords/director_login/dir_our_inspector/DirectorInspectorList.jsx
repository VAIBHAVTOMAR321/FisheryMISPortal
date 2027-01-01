import React, { useState, useEffect, useCallback } from "react";
import { Container, Row, Col, Card, Spinner, Alert, Button, Modal, Form, Table, InputGroup, FormControl, Badge, Dropdown, DropdownButton } from "react-bootstrap";
import {
  FaPlus,
  FaEdit,
  FaTrashAlt,
  FaSearch,
  FaFilter,
  FaTimes,
  FaCheck,
  FaSpinner,
  FaExclamationTriangle,
  FaProjectDiagram,
  FaUsers,
  FaUserShield,
  FaMapMarkerAlt,
} from "react-icons/fa";
import { useAuth } from "../../../../context/AuthContext";
import { apiUrl } from "../../../../api";
import DirectorLeftNav from "../DirectorLeftNav";
import DirectorTopnav from "../DirectorTopnav";
import "../../dd_login/our_inspector/OurInspector.css";

const API_BASE_URL = apiUrl("administrative-inspector/");
const DISTRICT_LIST_URL = apiUrl("district-list/");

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

const DirectorInspectorList = ({ LeftNav = DirectorLeftNav, TopNav = DirectorTopnav }) => {
  const { authenticatedFetch, loading: authLoading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const [inspectors, setInspectors] = useState([]);
  const [filteredInspectors, setFilteredInspectors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showModal, setShowModal] = useState(false);
  const [editingInspector, setEditingInspector] = useState(null);
  const [formData, setFormData] = useState({
    full_name: "",
    phone: "",
    designation: "Inspector",
      district: "",
      allotted_blocks: [],
    password: "",
    inspec_is_active: true,
  });
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [deleteIds, setDeleteIds] = useState([]);
  const [deleteName, setDeleteName] = useState("");
  const [districtOptions, setDistrictOptions] = useState([]);
  const [blockOptions, setBlockOptions] = useState([]);
  const [blockLoading, setBlockLoading] = useState(false);
  const [blockError, setBlockError] = useState("");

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
      const response = await authenticatedFetch(DISTRICT_LIST_URL, {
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
      setDistrictOptions(records.map((d) => ({ value: d.district || d.id, label: d.district })));
    } catch (err) {
      console.error("Error fetching districts:", err);
    }
  }, [authenticatedFetch]);

  const fetchInspectors = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await authenticatedFetch(API_BASE_URL, {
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
            : Array.isArray(data?.inspectors)
              ? data.inspectors
              : [];
      setInspectors(records);
      setFilteredInspectors(records);
    } catch (err) {
      setError(err.message);
      console.error("Error fetching inspectors:", err);
    } finally {
      setLoading(false);
    }
  }, [authenticatedFetch]);

  useEffect(() => {
    if (authLoading) return;
    fetchDistricts();
    fetchInspectors();
  }, [authLoading, fetchDistricts, fetchInspectors]);

  useEffect(() => {
    const district = formData.district.trim();
    if (!showModal || !district) {
      setBlockOptions([]);
      setBlockError("");
      setBlockLoading(false);
      return;
    }

    let active = true;
    const fetchBlocks = async () => {
      setBlockLoading(true);
      setBlockError("");
      try {
        const url = apiUrl(`block-names/?district=${encodeURIComponent(district)}`);
        const response = await authenticatedFetch(url, {
          method: "GET",
          credentials: "include",
          headers: { Accept: "application/json" },
        });
        const data = await readApiResponse(response);
        const records = Array.isArray(data?.data)
          ? data.data
          : Array.isArray(data)
            ? data
            : [];
        const options = records
          .map((record) => (typeof record === "string" ? record : record?.project_name || record?.block_name))
          .filter((name) => typeof name === "string" && name.trim());

        if (active) setBlockOptions(options);
      } catch (err) {
        if (active) {
          setBlockOptions([]);
          setBlockError(err.message || "Unable to load blocks for this district.");
        }
      } finally {
        if (active) setBlockLoading(false);
      }
    };

    fetchBlocks();
    return () => {
      active = false;
    };
  }, [showModal, formData.district, authenticatedFetch]);

  useEffect(() => {
    let filtered = inspectors;
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (inspector) =>
          inspector.full_name?.toLowerCase().includes(term) ||
          inspector.phone?.includes(term) ||
          inspector.district?.toLowerCase().includes(term) ||
          inspector.inspector_id?.toLowerCase().includes(term) ||
          inspector.designation?.toLowerCase().includes(term) ||
          inspector.allotted_blocks?.some((block) => block.toLowerCase().includes(term))
      );
    }
    if (statusFilter !== "all") {
      filtered = filtered.filter(
        (inspector) => inspector.inspec_is_active === (statusFilter === "active")
      );
    }
    setFilteredInspectors(filtered);
  }, [inspectors, searchTerm, statusFilter]);

  const validateForm = () => {
    const errors = {};
    if (!formData.full_name.trim()) errors.full_name = "Full name is required";
    if (!formData.phone.trim()) errors.phone = "Phone number is required";
    else if (!/^\d{10}$/.test(formData.phone)) errors.phone = "Phone must be 10 digits";
    if (!formData.district.trim()) errors.district = "District is required";
    if (!formData.allotted_blocks.length) errors.allotted_blocks = "Select at least one block";
    if (!editingInspector && !formData.password.trim())
      errors.password = "Password is required for new inspector";
    if (editingInspector && formData.password && formData.password.length < 6)
      errors.password = "Password must be at least 6 characters";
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

  const handleBlocksChange = (e) => {
    const selectedBlocks = Array.from(e.target.selectedOptions, (option) => option.value);
    setFormData((prev) => ({ ...prev, allotted_blocks: selectedBlocks }));
    if (formErrors.allotted_blocks) {
      setFormErrors((prev) => ({ ...prev, allotted_blocks: "" }));
    }
  };

  const openAddModal = () => {
    setEditingInspector(null);
    setFormData({
      full_name: "",
      phone: "",
      designation: "Inspector",
      district: "",
      allotted_blocks: [],
      password: "",
      inspec_is_active: true,
    });
    setFormErrors({});
    setShowModal(true);
  };

  const openEditModal = (inspector) => {
    setEditingInspector(inspector);
    setFormData({
      full_name: inspector.full_name || "",
      phone: inspector.phone || "",
      designation: inspector.designation || "Inspector",
      district: inspector.district || "",
      allotted_blocks: Array.isArray(inspector.allotted_blocks) ? inspector.allotted_blocks : [],
      password: "",
      inspec_is_active: inspector.inspec_is_active !== false,
    });
    setFormErrors({});
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingInspector(null);
    setFormErrors({});
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      const payload = {
        ...(editingInspector && { id: editingInspector.id }),
        full_name: formData.full_name.trim(),
        phone: formData.phone.trim(),
        designation: formData.designation.trim(),
        district: formData.district.trim(),
        allotted_blocks: formData.allotted_blocks,
        ...(formData.password && { password: formData.password }),
      };

      let response;
      if (editingInspector) {
        response = await authenticatedFetch(API_BASE_URL, {
          method: "PUT",
          credentials: "include",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(payload),
        });
      } else {
        response = await authenticatedFetch(API_BASE_URL, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(payload),
        });
      }

      await readApiResponse(response);
      closeModal();
      fetchInspectors();
    } catch (err) {
      setError(err.message);
      console.error("Error saving inspector:", err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusToggle = async (inspector) => {
    const newStatus = !inspector.inspec_is_active;
    const confirmMessage = newStatus
      ? `Activate inspector "${inspector.full_name}"?`
      : `Deactivate inspector "${inspector.full_name}"? This will hide them from active lists.`;

    if (!window.confirm(confirmMessage)) return;

    try {
      const response = await authenticatedFetch(API_BASE_URL, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ id: inspector.id, inspec_is_active: newStatus }),
      });

      await readApiResponse(response);
      fetchInspectors();
    } catch (err) {
      setError(err.message);
      console.error("Error updating status:", err);
    }
  };

  const handleDelete = (id, name) => {
    setDeleteIds([id]);
    setDeleteName(name);
  };

  const confirmDelete = async () => {
    if (!deleteIds.length) return;

    try {
      const response = await authenticatedFetch(API_BASE_URL, {
        method: "DELETE",
        credentials: "include",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ inspector_ids: deleteIds }),
      });

      await readApiResponse(response);
      setDeleteIds([]);
      setDeleteName("");
      fetchInspectors();
    } catch (err) {
      setError(err.message);
      console.error("Error deleting inspector:", err);
    }
  };

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  const getStatusBadge = (isActive) => (
    <Badge className={isActive ? "status-badge-active" : "status-badge-inactive"}>
      {isActive ? "Active" : "Inactive"}
    </Badge>
  );

  const formatDate = (dateString) => {
    if (!dateString) return "-";
    try {
      return new Date(dateString).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "-";
    }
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
              <p className="mt-2 text-muted">Loading inspectors...</p>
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
                <FaUsers className="me-2" /> Inspector Management
              </h2>
              <p className="page-subtitle">
                Manage administrative inspector accounts and block assignments
              </p>
            </div>
            <Button variant="primary" className="btn-add" onClick={openAddModal}>
              <FaPlus className="me-1" /> Add Inspector
            </Button>
          </div>

          {error && (
            <Alert variant="danger" dismissible onClose={() => setError(null)} className="alert-custom">
              <FaExclamationTriangle className="me-2" /> {error}
            </Alert>
          )}

          <div className="stat-cards-row">
            <div className="stat-card stat-total">
              <div className="stat-icon bg-primary-light text-primary">
                <FaUserShield />
              </div>
              <div className="stat-info">
                <div className="stat-title">Total Inspectors</div>
                <div className="stat-value">{inspectors.length}</div>
              </div>
            </div>
            <div className="stat-card stat-active">
              <div className="stat-icon bg-success-light text-success">
                <FaCheck />
              </div>
              <div className="stat-info">
                <div className="stat-title">Active</div>
                <div className="stat-value">{inspectors.filter((i) => i.inspec_is_active).length}</div>
              </div>
            </div>
            <div className="stat-card stat-inactive">
              <div className="stat-icon bg-danger-light text-danger">
                <FaTimes />
              </div>
              <div className="stat-info">
                <div className="stat-title">Inactive</div>
                <div className="stat-value">{inspectors.filter((i) => !i.inspec_is_active).length}</div>
              </div>
            </div>
            <div className="stat-card stat-districts">
              <div className="stat-icon bg-warning-light text-warning">
                <FaMapMarkerAlt />
              </div>
              <div className="stat-info">
                <div className="stat-title">Districts</div>
                <div className="stat-value">
                  {new Set(inspectors.map((i) => i.district)).size}
                </div>
              </div>
            </div>
          </div>

          <Card className="inspector-card">
            <Card.Header className="card-header-custom">
              <div className="header-row">
                <h5 className="mb-0">
                  <FaProjectDiagram className="me-2" /> Inspector List
                </h5>
                <div className="header-actions">
                  <div className="search-filter-group">
                    <InputGroup className="search-input-group" size="sm">
                      <InputGroup.Text className="bg-transparent border-end-0">
                        <FaSearch className="text-muted" />
                      </InputGroup.Text>
                      <FormControl
                        placeholder="Search by name, phone, district, ID, designation, block..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="border-start-0"
                      />
                    </InputGroup>
                    <DropdownButton
                      variant="outline-secondary"
                      title={
                        <span>
                          <FaFilter className="me-1" />{" "}
                          {statusFilter === "all" ? "All" : statusFilter === "active" ? "Active" : "Inactive"}
                        </span>
                      }
                      id="status-filter-dropdown"
                      className="ms-2"
                    >
                      <Dropdown.Item onClick={() => setStatusFilter("all")}>All</Dropdown.Item>
                      <Dropdown.Item onClick={() => setStatusFilter("active")}>Active</Dropdown.Item>
                      <Dropdown.Item onClick={() => setStatusFilter("inactive")}>Inactive</Dropdown.Item>
                    </DropdownButton>
                  </div>
                </div>
              </div>
            </Card.Header>

            <Card.Body className="p-0">
              {filteredInspectors.length === 0 ? (
                <div className="empty-state">
                  <FaProjectDiagram className="empty-icon" />
                  <h5 className="mt-3">No Inspectors Found</h5>
                  <p className="text-muted">
                    {searchTerm || statusFilter !== "all"
                      ? "Try adjusting your search or filter criteria"
                      : "Click 'Add Inspector' to create the first inspector account"}
                  </p>
                  {!searchTerm && statusFilter === "all" && (
                    <Button variant="primary" onClick={openAddModal} className="mt-2">
                      <FaPlus className="me-1" /> Add First Inspector
                    </Button>
                  )}
                </div>
              ) : (
                <div className="table-responsive-custom">
                  <Table className="inspector-table mb-0" responsive="sm">
                    <thead>
                      <tr>
                        <th>Inspector ID</th>
                        <th>Name</th>
                        <th>Designation</th>
                        <th>Phone</th>
                        <th>District</th>
                        <th>Allotted Blocks</th>
                        <th>Status</th>
                        <th>Created</th>
                        <th className="text-end">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredInspectors.map((inspector) => (
                        <tr key={inspector.id} className={!inspector.inspec_is_active ? "inactive-row" : ""}>
                          <td>
                            <span className="inspector-id-badge">
                              {inspector.inspector_id || `ID-${inspector.id}`}
                            </span>
                          </td>
                          <td>
                            <div className="inspector-name">
                              <strong>{inspector.full_name}</strong>
                              <br />
                              <small className="text-muted">{inspector.phone}</small>
                            </div>
                          </td>
                          <td>
                            <span className="designation-chip">{inspector.designation || "-"}</span>
                          </td>
                          <td>{inspector.phone}</td>
                          <td>{inspector.district}</td>
                          <td>
                            <div className="blocks-list">
                              {inspector.allotted_blocks?.map((block, idx) => (
                                <Badge key={idx} className="block-badge me-1 mb-1">
                                  {block}
                                </Badge>
                              ))}
                            </div>
                          </td>
                          <td>{getStatusBadge(inspector.inspec_is_active)}</td>
                          <td className="text-nowrap">{formatDate(inspector.created_at)}</td>
                          <td>
                            <div className="action-buttons d-flex gap-1 justify-content-end">
                              <Button
                                variant="outline-primary"
                                size="sm"
                                onClick={() => openEditModal(inspector)}
                                className="action-btn"
                                title="Edit"
                              >
                                <FaEdit />
                              </Button>
                              <Button
                                variant={inspector.inspec_is_active ? "outline-warning" : "outline-success"}
                                size="sm"
                                onClick={() => handleStatusToggle(inspector)}
                                className="action-btn"
                                title={inspector.inspec_is_active ? "Deactivate" : "Activate"}
                              >
                                {inspector.inspec_is_active ? <FaTrashAlt /> : <FaCheck />}
                              </Button>
                              <Button
                                variant="outline-danger"
                                size="sm"
                                onClick={() => handleDelete(inspector.id, inspector.full_name)}
                                className="action-btn"
                                title="Delete"
                              >
                                <FaTimes />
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

            {filteredInspectors.length > 0 && (
              <Card.Footer className="card-footer-custom">
                <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                  <span className="text-muted">
                    Showing <strong>{filteredInspectors.length}</strong> of{" "}
                    <strong>{inspectors.length}</strong> inspectors
                  </span>
                  <div className="d-flex gap-2">
                    <Button
                      variant="outline-secondary"
                      size="sm"
                      onClick={() => setStatusFilter("active")}
                    >
                      <FaCheck className="me-1" />
                      Active ({inspectors.filter((i) => i.inspec_is_active).length})
                    </Button>
                    <Button
                      variant="outline-secondary"
                      size="sm"
                      onClick={() => setStatusFilter("inactive")}
                    >
                      <FaTimes className="me-1" />
                      Inactive ({inspectors.filter((i) => !i.inspec_is_active).length})
                    </Button>
                  </div>
                </div>
              </Card.Footer>
            )}
          </Card>

          <Modal show={showModal} onHide={closeModal} size="lg" centered backdrop="static" keyboard={false}>
            <Modal.Header closeButton>
              <Modal.Title className="fw-bold">
                {editingInspector ? (
                  <>
                    <FaEdit className="me-2 text-primary" /> Edit Inspector
                  </>
                ) : (
                  <>
                    <FaPlus className="me-2 text-success" /> Add New Inspector
                  </>
                )}
              </Modal.Title>
            </Modal.Header>
            <Modal.Body>
              <Form onSubmit={handleSubmit} noValidate>
                <Row className="g-3">
                  <Col md={6}>
                    <Form.Group controlId="full_name">
                      <Form.Label className="fw-semibold">
                        Full Name <span className="text-danger">*</span>
                      </Form.Label>
                      <Form.Control
                        type="text"
                        name="full_name"
                        value={formData.full_name}
                        onChange={handleInputChange}
                        placeholder="Enter full name"
                        className={formErrors.full_name ? "is-invalid" : ""}
                        autoFocus
                      />
                      <Form.Control.Feedback type="invalid">{formErrors.full_name}</Form.Control.Feedback>
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group controlId="phone">
                      <Form.Label className="fw-semibold">
                        Phone Number <span className="text-danger">*</span>
                      </Form.Label>
                      <Form.Control
                        type="tel"
                        name="phone"
                        value={formData.phone}
                        onChange={handleInputChange}
                        placeholder="10 digit phone number"
                        maxLength={10}
                        className={formErrors.phone ? "is-invalid" : ""}
                      />
                      <Form.Control.Feedback type="invalid">{formErrors.phone}</Form.Control.Feedback>
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group controlId="designation">
                      <Form.Label className="fw-semibold">Designation</Form.Label>
                      <Form.Select
                        name="designation"
                        value={formData.designation}
                        onChange={handleInputChange}
                      >
                        <option value="Inspector">Inspector</option>
                        <option value="Inspector / Senior Inspector">
                          Inspector / Senior Inspector
                        </option>
                        <option value="Senior Inspector">Senior Inspector</option>
                      </Form.Select>
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group controlId="district">
                      <Form.Label className="fw-semibold">
                        District <span className="text-danger">*</span>
                      </Form.Label>
                      <Form.Select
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
                      </Form.Select>
                      <Form.Control.Feedback type="invalid">{formErrors.district}</Form.Control.Feedback>
                    </Form.Group>
                  </Col>
                  <Col md={12}>
                    <Form.Group controlId="allotted_blocks">
                      <Form.Label className="fw-semibold">
                        Allotted Blocks <span className="text-danger">*</span>
                      </Form.Label>
                      <Form.Select
                        multiple
                        size={Math.min(Math.max(blockOptions.length, 3), 6)}
                        name="allotted_blocks"
                        value={formData.allotted_blocks}
                        onChange={handleBlocksChange}
                        disabled={blockLoading || !blockOptions.length || !formData.district}
                        className={formErrors.allotted_blocks ? "is-invalid" : ""}
                      >
                        {blockOptions.map((block) => (
                          <option key={block} value={block}>
                            {block}
                          </option>
                        ))}
                      </Form.Select>
                      <Form.Text>
                        {blockLoading
                          ? "Loading blocks..."
                          : "Select one or more blocks from the district list."}
                      </Form.Text>
                      {blockError && <Form.Text className="d-block text-danger">{blockError}</Form.Text>}
                      <Form.Control.Feedback type="invalid">{formErrors.allotted_blocks}</Form.Control.Feedback>
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group controlId="password">
                      <Form.Label className="fw-semibold">
                        {editingInspector ? "New Password (leave blank to keep current)" : "Password"}
                        <span className="text-danger">{editingInspector ? "" : "*"}</span>
                      </Form.Label>
                      <Form.Control
                        type="password"
                        name="password"
                        value={formData.password}
                        onChange={handleInputChange}
                        placeholder={editingInspector ? "Enter new password (min 6 chars)" : "Enter password (min 6 chars)"}
                        className={formErrors.password ? "is-invalid" : ""}
                        autoComplete={editingInspector ? "new-password" : "off"}
                      />
                      <Form.Control.Feedback type="invalid">{formErrors.password}</Form.Control.Feedback>
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group controlId="inspec_is_active">
                      <Form.Label className="fw-semibold">Status</Form.Label>
                      <div className="form-check form-switch mt-2">
                        <Form.Check
                          type="checkbox"
                          name="inspec_is_active"
                          checked={formData.inspec_is_active}
                          onChange={(e) =>
                            setFormData((prev) => ({ ...prev, inspec_is_active: e.target.checked }))
                          }
                          id="inspec_is_active"
                          label={formData.inspec_is_active ? "Active" : "Inactive"}
                          className="form-check-input-lg"
                        />
                      </div>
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
                ) : editingInspector ? (
                  <>
                    <FaCheck className="me-1" /> Update Inspector
                  </>
                ) : (
                  <>
                    <FaPlus className="me-1" /> Create Inspector
                  </>
                )}
              </Button>
            </Modal.Footer>
          </Modal>

          {deleteIds.length && (
            <Modal show={true} onHide={() => setDeleteIds([])} centered backdrop="static" keyboard={false}>
              <Modal.Header closeButton>
                <Modal.Title className="fw-bold text-danger">
                  <FaExclamationTriangle className="me-2" /> Confirm Delete
                </Modal.Title>
              </Modal.Header>
              <Modal.Body>
                <p>
                  Are you sure you want to delete <strong>{deleteName}</strong>?
                </p>
                <p className="text-muted small">
                  This action cannot be undone. The inspector record will be permanently removed.
                </p>
              </Modal.Body>
              <Modal.Footer>
                <Button variant="secondary" onClick={() => setDeleteIds([])}>
                  <FaTimes className="me-1" /> Cancel
                </Button>
                <Button variant="danger" onClick={confirmDelete} disabled={submitting}>
                  {submitting ? (
                    <>
                      <FaSpinner className="me-1 fa-spin" /> Deleting...
                    </>
                  ) : (
                    <>
                      <FaTrashAlt className="me-1" /> Yes, Delete
                    </>
                  )}
                </Button>
              </Modal.Footer>
            </Modal>
          )}
        </Container>
      </div>
    </div>
  );
};

export default DirectorInspectorList;
