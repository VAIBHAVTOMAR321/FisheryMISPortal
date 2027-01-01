import React, { useState, useEffect, useCallback, useRef } from "react";
import { Container, Card, Spinner, Alert, Form, Table, InputGroup, FormControl, FormSelect } from "react-bootstrap";
import {
  FaSearch,
  FaExclamationTriangle,
  FaBuilding,
  FaMapMarkedAlt,
  FaLayerGroup,
  FaListUl,
  FaMap,
} from "react-icons/fa";
import { useAuth } from "../../../../context/AuthContext";
import { apiUrl } from "../../../../api";
import DirectorLeftNav from "../DirectorLeftNav";
import DirectorTopnav from "../DirectorTopnav";
import "../../dd_login/our_inspector/DDBlockwiseList.css";

const BLOCK_NAMES_URL = (district) => apiUrl(`block-names/?district=${encodeURIComponent(district)}`);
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

const DirectorBlockwiseList = ({ LeftNav = DirectorLeftNav, TopNav = DirectorTopnav }) => {
  const { authenticatedFetch, loading: authLoading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const [districtOptions, setDistrictOptions] = useState([]);
  const [blocks, setBlocks] = useState([]);
  const [filteredBlocks, setFilteredBlocks] = useState([]);
  const [selectedDistrict, setSelectedDistrict] = useState("");
  const [blocksLoading, setBlocksLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const userSelectedDistrict = useRef(false);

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

  useEffect(() => {
    if (authLoading) return;
    fetchDistricts();
  }, [authLoading, fetchDistricts]);

  const fetchBlocks = useCallback(async (district) => {
    if (!district) {
      setBlocks([]);
      setFilteredBlocks([]);
      setBlocksLoading(false);
      return;
    }
    try {
      setBlocksLoading(true);
      setError(null);
      const response = await authenticatedFetch(BLOCK_NAMES_URL(district), {
        method: "GET",
        credentials: "include",
        headers: { Accept: "application/json" },
      });
      const data = await readApiResponse(response);
      const records = Array.isArray(data)
        ? data
        : Array.isArray(data?.data)
          ? data.data
          : Array.isArray(data?.results)
            ? data.results
            : Array.isArray(data?.blocks)
              ? data.blocks
              : [];
      const normalized = records.map((r) => ({
        district: r.district || district,
        project_name: r.project_name || r.block_name || r.name || "",
      }));
      setBlocks(normalized);
      setFilteredBlocks(normalized);
    } catch (err) {
      setError(err.message);
      console.error("Error fetching blocks:", err);
    } finally {
      setBlocksLoading(false);
    }
  }, [authenticatedFetch]);

  useEffect(() => {
    if (authLoading || userSelectedDistrict.current) return;
    if (districtOptions.length > 0 && !selectedDistrict) {
      const firstDistrict = districtOptions[0].value;
      userSelectedDistrict.current = true;
      setSelectedDistrict(firstDistrict);
      fetchBlocks(firstDistrict);
    }
  }, [authLoading, districtOptions, selectedDistrict, fetchBlocks]);

  useEffect(() => {
    let filtered = blocks;
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter((b) => b.project_name?.toLowerCase().includes(term));
    }
    setFilteredBlocks(filtered);
  }, [blocks, searchTerm]);

  const handleDistrictChange = (e) => {
    const val = e.target.value;
    userSelectedDistrict.current = true;
    setSelectedDistrict(val);
    if (val) {
      fetchBlocks(val);
    } else {
      setBlocks([]);
      setFilteredBlocks([]);
    }
  };

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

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
                <FaLayerGroup className="me-2" /> Block-wise List
              </h2>
              <p className="page-subtitle">
                View all blocks allotted under each district
              </p>
            </div>
          </div>

          {error && (
            <Alert variant="danger" dismissible onClose={() => setError(null)} className="alert-custom">
              <FaExclamationTriangle className="me-2" /> {error}
            </Alert>
          )}

          <div className="stat-cards-row">
            <div className="stat-card stat-districts">
              <div className="stat-icon bg-primary-light text-primary">
                <FaBuilding />
              </div>
              <div className="stat-info">
                <div className="stat-title">Districts</div>
                <div className="stat-value">{districtOptions.length}</div>
              </div>
            </div>
            <div className="stat-card stat-selected">
              <div className="stat-icon bg-success-light text-success">
                <FaMapMarkedAlt />
              </div>
              <div className="stat-info">
                <div className="stat-title">Selected District</div>
                <div className="stat-value">{selectedDistrict || "—"}</div>
              </div>
            </div>
            <div className="stat-card stat-blocks">
              <div className="stat-icon bg-warning-light text-warning">
                <FaListUl />
              </div>
              <div className="stat-info">
                <div className="stat-title">Blocks Listed</div>
                <div className="stat-value">{blocks.length}</div>
              </div>
            </div>
          </div>

          <Card className="block-card">
            <Card.Header className="card-header-custom">
              <div className="header-row">
                <h5 className="mb-0">
                  <FaMap className="me-2" /> Block Selection
                </h5>
                <div className="header-actions">
                  <div className="district-select-group">
                    <Form.Label className="mb-0 fw-semibold">Select District</Form.Label>
                    <FormSelect
                      value={selectedDistrict}
                      onChange={handleDistrictChange}
                      className="district-select"
                    >
                      <option value="">-- Select District --</option>
                      {districtOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </FormSelect>
                  </div>
                </div>
              </div>
            </Card.Header>

            <Card.Body className="p-0">
              {!selectedDistrict ? (
                <div className="empty-state">
                  <FaBuilding className="empty-icon" />
                  <h5 className="mt-3">Select a District</h5>
                  <p className="text-muted">
                    Choose a district from the dropdown above to view its allotted blocks.
                  </p>
                </div>
              ) : blocksLoading ? (
                <div className="loading-container">
                  <Spinner animation="border" size="lg" className="text-primary" />
                  <p className="mt-2 text-muted">Loading blocks...</p>
                </div>
              ) : filteredBlocks.length === 0 ? (
                <div className="empty-state">
                  <FaLayerGroup className="empty-icon" />
                  <h5 className="mt-3">No Blocks Found</h5>
                  <p className="text-muted">
                    {searchTerm
                      ? "Try adjusting your search criteria"
                      : `No blocks are allotted to ${selectedDistrict}.`}
                  </p>
                </div>
              ) : (
                <div className="table-responsive-custom">
                  <InputGroup className="search-input-group mb-3" size="sm">
                    <InputGroup.Text className="bg-transparent border-end-0">
                      <FaSearch className="text-muted" />
                    </InputGroup.Text>
                    <FormControl
                      placeholder="Search blocks..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="border-start-0"
                    />
                  </InputGroup>
                  <Table className="block-table mb-0" responsive="sm">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>District</th>
                        <th>Block Name</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredBlocks.map((block, idx) => (
                        <tr key={idx}>
                          <td>{idx + 1}</td>
                          <td>
                            <span className="district-badge">{block.district}</span>
                          </td>
                          <td>
                            <div className="block-name">
                              <strong>{block.project_name}</strong>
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
        </Container>
      </div>
    </div>
  );
};

export default DirectorBlockwiseList;
