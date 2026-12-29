
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Form, Button } from 'react-bootstrap';
import {
  FaChartLine,
  FaCoins,
  FaEnvelope,
  FaFish,
  FaFileAlt,
  FaHandsHelping,
  FaLock,
  FaUserShield,
} from 'react-icons/fa';
import { useAuth } from '../../context/AuthContext';
import { apiUrl, getCsrfHeaders } from '../../api';
import './Home.css';

const KEY_FEATURES = [
  {
    id: 'fisheries-development',
    title: 'Fisheries Development',
    description: 'Support fisheries programs and departmental workflows.',
    details: 'Coordinate development activities and keep program information organized.',
    icon: FaFish,
  },
  {
    id: 'farmer-welfare',
    title: 'Farmer Welfare',
    description: 'Make farmer-focused services easier to access.',
    details: 'Help farmers find the services and support relevant to their needs.',
    icon: FaHandsHelping,
  },
  {
    id: 'subsidy-management',
    title: 'Subsidy Management',
    description: 'Follow subsidy activity from application to disbursement.',
    details: 'Keep application progress and subsidy information visible in one place.',
    icon: FaCoins,
  },
  {
    id: 'data-analytics',
    title: 'Data & Analytics',
    description: 'Use operational data to understand program activity.',
    details: 'Review clear summaries that support informed planning and decisions.',
    icon: FaChartLine,
  },
  {
    id: 'reports-dashboards',
    title: 'Reports & Dashboards',
    description: 'Review useful summaries of departmental work.',
    details: 'Bring key information together for quick review and reporting.',
    icon: FaFileAlt,
  },
];

const QUICK_ACCESS = [
  { id: 'farmer-registration', title: 'New Farmer Registration', details: 'Farmer registration information and entry point.' },
  { id: 'application-submission', title: 'Application Submission', details: 'Information for submitting scheme and service applications.' },
  { id: 'subsidy-tracking', title: 'Subsidy Tracking', details: 'A quick reference for subsidy application progress.' },
  { id: 'scheme-guidelines', title: 'Scheme Guidelines', details: 'Guidance and eligibility information for department schemes.' },
  { id: 'notices-circulars', title: 'Notices & Circulars', details: 'Updates and circulars issued by the department.' },
  { id: 'contact-directory', title: 'Contact Directory', details: 'Department contact information and support details.' },
];

const KEY_STATISTICS = [
  { id: 'registered-farmers', value: '12,458', label: 'Registered Fish Farmers', details: 'Fish farmers registered in the portal.' },
  { id: 'registered-ponds', value: '8,732', label: 'Ponds Registered', details: 'Ponds recorded in the portal.' },
  { id: 'subsidy-disbursed', value: '₹24.68 Cr', label: 'Subsidy Disbursed', details: 'Total subsidy disbursed as shown on the portal.' },
  { id: 'processed-applications', value: '1,356', label: 'Applications Processed', details: 'Applications processed as shown on the portal.' },
];

const RESOURCES = [
  { id: 'user-manual', title: 'User Manual', details: 'Instructions for using the portal.' },
  { id: 'help-support', title: 'Help & Support', details: 'Support information for portal users.' },
  { id: 'downloads', title: 'Downloads', details: 'Available documents and downloadable resources.' },
  { id: 'rti', title: 'RTI', details: 'Right to Information resources.' },
  { id: 'privacy-policy', title: 'Privacy Policy', details: 'Information about privacy and personal data.' },
  { id: 'terms-conditions', title: 'Terms & Conditions', details: 'Terms for using the portal.' },
];

const ROLES = [
  { label: 'Secretary Login', value: 'Secretary' },
  { label: 'Director Login', value: 'Director' },
  { label: 'Deputy Director Login (Region)', value: 'Deputy Director' },
  { label: 'AD Login (District)', value: 'AD' },
  { label: 'Inspector Login', value: 'Inspector' },
  { label: 'Farmer Login', value: 'Farmer' },
  { label: 'Finance Login', value: 'Finance' },
];

const LOGIN_API = apiUrl('login/');
const ACTIVE_ROLE_USERS_API = apiUrl('active-role-users/');

const toUserOptions = (users) =>
  (Array.isArray(users) ? users : [])
    .map((user) => {
      const username =
        typeof user === 'string'
          ? user
          : user?.username || user?.value || user?.name || '';
      return { value: username, label: username };
    })
    .filter((option) => option.value);

const API_ROLE_NAMES = {
  Secretary: 'Secretary',
  Director: 'Director',
  'Deputy Director': 'Deputy Director',
  AD: 'district',
  Inspector: 'inspector',
  Farmer: 'farmer',
  Finance: 'finance',
};

const SECRETARY_OPTIONS = [
  { value: 'Dr. BVRC Purushottam', label: 'Dr. BVRC Purushottam ( Secretary )' },
];

const DIRECTOR_OPTIONS = [
  { value: 'Shri Chandra Singh Dharmshaktu', label: 'Shri Chandra Singh Dharmshaktu ( Director )' },
];

const REGION_OPTIONS = [
  { value: 'Mrs. Alpana Haldia', label: 'Mrs. Alpana Haldia' },
  { value: 'Mr. Pramod Kumar Shukla', label: 'Mr. Pramod Kumar Shukla' },
  { value: 'Mr. Anil Kumar', label: 'Mr. Anil Kumar' },
];

const INSPECTOR_DISTRICTS = [
  'Almora',
  'Bageshwar',
  'Chamoli',
  'Champawat',
  'Dehradun',
  'Haridwar',
  'Nanital',
  'Pauri Garhwal',
  'Pithoragarh',
  'Rudraprayag',
  'Tehri Garhwal',
  'Udham Singh nagar',
  'Uttarkashi',
];

const INSPECTOR_OPTIONS = {
  Almora: [
    { value: 'Almora-02', label: 'Aashu Upreti' },
    { value: 'Almora-05', label: 'Saima Tabassum' },
    { value: 'Almora-06', label: 'Mayank Pandey' },
    { value: 'Almora-07', label: 'Nisha Chuphal' },
    { value: 'Almora-03', label: 'Abhinendra Kumar' },
    { value: 'Almora-07', label: 'Nisha Chufal' },
    { value: 'Almora-01', label: 'Neeta Pandey' },
  ],
  Bageshwar: [
    { value: 'Bageshwar-03', label: 'Mr. Naveen Joshi' },
    { value: 'Bageshwar-02', label: 'Mrs. Rashmi Rawat' },
    { value: 'Bageshwar-01', label: 'Mr. Birendra Mohan' },
  ],
  Chamoli: [
    { value: 'Chamoli-01', label: 'Mr. Yogesh Khati' },
    { value: 'Chamoli-02', label: 'Mr. Jagdmba Kumar' },
    { value: 'Chamoli-04', label: 'Mr. Kanak Shah' },
    { value: 'Chamoli-03', label: 'Soniya Nischal' },
  ],
  Champawat: [
    { value: 'Champawat-01', label: 'Karun Kant Yadava' },
    { value: 'Champawat-02', label: 'Preeti Sah' },
    { value: 'Champawat-03', label: 'Kuwer Singh Bagdwal' },
  ],
  Dehradun: [
    { value: 'Dehradun-02', label: 'Faisal ' },
    { value: 'Dehradun-04', label: 'Shalini Rastogi' },
  ],
  Haridwar: [
    { value: 'Haridwar-01', label: 'Jay Prakash' },
    { value: 'INSPEC-00064', label: 'Renu Beriya' },
    { value: 'INSPEC-00063', label: 'Anurag Semwal' },
    { value: 'Haridwar-02', label: 'Amit Kumar Painuly' },
    { value: 'Haridwar-06', label: 'Rajveer singh' },
  ],
  Nanital: [
    { value: 'Nanital-07', label: 'Manoj Karayat' },
    { value: 'Nanital-05', label: 'Dr Bipin Kumar vishwakarma' },
    { value: 'Nanital-04', label: 'Mohan Singh Kirola' },
    { value: 'Nanital-03', label: 'Uma Negi' },
    { value: 'Nanital-01', label: 'Deepa Budhlakoti' },
    { value: 'Nanital-06', label: 'vijaydeep Dhapola' },
    { value: 'Nanital-02', label: 'Deepa Dorvi' },
  ],
  'Pauri Garhwal': [
    { value: 'Pauri Garhwal-09', label: 'sourav joshi' },
    { value: 'Pauri Garhwal-01', label: 'Purusotam Gusain' },
    { value: 'Pauri Garhwal-08', label: 'Priyanka Arya' },
    { value: 'Pauri Garhwal-06', label: 'Saket' },
    { value: 'Pauri Garhwal-07', label: 'Ekta Deopa' },
  ],
  Pithoragarh: [
    { value: 'Pithoragarh-05', label: 'Archana Naganyal' },
    { value: 'Pithoragarh-02', label: 'Azad Shah' },
    { value: 'Pithoragarh-03', label: 'Dinesh Mohan' },
    { value: 'Pithoragarh-04', label: 'Pooja Mehta' },
  ],
  Rudraprayag: [
    { value: 'Rudraprayag-01', label: 'Hemlata Dangwal' },
    { value: 'Rudraprayag-04', label: 'Ganesh Agrawal' },
  ],
  'Tehri Garhwal': [
    { value: 'Tehri Garhwal-02', label: 'Amod Nautiyal' },
    { value: 'Tehri Garhwal-03', label: 'Vijaylaxmi Negi' },
    { value: 'Tehri Garhwal-04', label: 'Sarvan Kumar' },
    { value: 'Tehri Garhwal-05', label: 'Anil Singh Rawat' },
  ],
  'Udham Singh nagar': [
    { value: 'Udham Singh nagar-05', label: 'Raj Kumar Sharma' },
    { value: 'Udham Singh nagar-04', label: 'Neelu Nagarkoti' },
    { value: 'Udham Singh nagar-06', label: 'Vikas Kumar Singh' },
    { value: 'Udham Singh nagar-01', label: 'Amit Kumar Kushwah' },
    { value: 'Udham Singh nagar-02', label: 'Jagdish Bora' },
  ],
  Uttarkashi: [
    { value: 'Uttarkashi-04', label: 'Anil Kumar uniyal' },
    { value: 'Uttarkashi-02', label: 'Birendra Butt Kukreti' },
    { value: 'Uttarkashi-03', label: 'Rita ' },
    { value: 'Uttarkashi-05', label: 'Alok Panwar' },
    { value: 'Uttarkashi-01', label: 'Suresh Dutt Joshi' },
  ],
};

function Home() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [activeFeature, setActiveFeature] = useState(null);
  const [activePortalItem, setActivePortalItem] = useState(null);
  const [form, setForm] = useState({
    role: ROLES[0].value,
    username: '',
    mobile: '',
    password: '',
    captcha: '',
  });
  const [captcha, setCaptcha] = useState(
    Math.random().toString(36).substring(2, 8).toUpperCase()
  );
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState(null);
  const [error, setError] = useState(null);
  const [activeRoleUsers, setActiveRoleUsers] = useState(null);
  const responseUser = response && (response.user || response.data || response);

  useEffect(() => {
    let isMounted = true;

    (async () => {
      try {
        const res = await fetch(ACTIVE_ROLE_USERS_API);
        const data = await res.json().catch(() => ({}));
        if (!isMounted || !res.ok) return;
        const users = data?.data || data;
        if (users && typeof users === 'object') {
          setActiveRoleUsers(users);
        }
      } catch {
        // Keep the hardcoded fallback users if the API is unavailable.
      }
    })();

    return () => {
      isMounted = false;
    };
  }, []);

  const secretaryOptions = activeRoleUsers
    ? toUserOptions(activeRoleUsers.Secretary)
    : SECRETARY_OPTIONS;
  const directorOptions = activeRoleUsers
    ? toUserOptions(activeRoleUsers.Director)
    : DIRECTOR_OPTIONS;
  const deputyDirectorOptions = activeRoleUsers
    ? toUserOptions(
        activeRoleUsers['Deputy Director'] || activeRoleUsers.DeputyDirector
      )
    : REGION_OPTIONS;
  const apiDistrictOptions = activeRoleUsers
    ? toUserOptions(
        activeRoleUsers.district || activeRoleUsers.districts
      ).map((option) => option.value)
    : [];
  const districtOptions =
    apiDistrictOptions.length > 0 ? apiDistrictOptions : INSPECTOR_DISTRICTS;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleRoleChange = (value) => {
    setForm((prev) => ({ ...prev, role: value, username: '', mobile: '' }));
    setResponse(null);
    setError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResponse(null);

    try {
      const res = await fetch(LOGIN_API, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getCsrfHeaders(),
        },
        credentials: 'include',
        body: JSON.stringify({
          ...(['AD', 'Deputy Director', 'Secretary', 'Director'].includes(
            form.role
          )
            ? { username: form.username }
            : {
                email_or_phone:
                  form.role === 'Inspector' ? form.mobile : form.username,
              }),
          password: form.password,
          role: API_ROLE_NAMES[form.role] || form.role,
        }),
      });

      let data = {};
      let rawBody = '';
      try {
        data = await res.json();
        if (typeof data !== 'object' || data === null) data = {};
      } catch {
        try {
          rawBody = await res.text();
        } catch {
          rawBody = '';
        }
      }

      const responseUserData =
        data.user || data.data?.user || data.data || data;
      const parsedResponseUser =
        responseUserData && typeof responseUserData === 'object'
          ? {
              username: responseUserData.username,
              email_or_phone: responseUserData.email_or_phone,
              role: responseUserData.role,
              unique_id: responseUserData.unique_id,
              full_name: responseUserData.full_name,
              district:
                responseUserData.district ??
                responseUserData.district_name ??
                data.district ??
                data.data?.district ??
                '',
              message: responseUserData.message,
            }
          : {};

      const isSuccess =
        res.ok &&
        data.success !== false &&
        data.status !== 'error' &&
        !data.error;

      if (!isSuccess) {
        const backendMessage =
          data.message ||
          data.detail ||
          data.error ||
          (Array.isArray(data.non_field_errors) && data.non_field_errors[0]) ||
          (Array.isArray(data.errors) && data.errors[0]) ||
          (rawBody ? rawBody.trim() : '') ||
          `Login failed (${res.status}). Please try again.`;
        setError(backendMessage);
        return;
      }

      setResponse({
        user: parsedResponseUser,
        role: parsedResponseUser.role || data.role || form.role,
        unique_id: parsedResponseUser.unique_id || data.unique_id,
        message: data.message || parsedResponseUser.message,
      });

      const accessToken =
        data.access_token ||
        data.access ||
        data.token ||
        data.data?.access_token ||
        data.data?.access ||
        data.data?.token;
      await login(parsedResponseUser, accessToken);

      const userRole = String(
        parsedResponseUser.role || data.role || form.role || ''
      )
        .trim()
        .toLowerCase();

      if (userRole === 'secretary') {
        navigate('/SecretaryDashBoard');
      } else if (userRole === 'director') {
        navigate('/DirectorDashBoard');
      } else if (userRole === 'deputy director') {
        navigate('/DDdashBoard');
      } else if (userRole === 'finance') {
        navigate('/FinanceDashBoard');
      } else if (userRole === 'ad' || userRole === 'district') {
        navigate('/ADDashBoard');
      } else if (userRole === 'inspector') {
        navigate('/InspectorDashBoard');
      } else if (userRole === 'farmer') {
        navigate('/FarmerDashBoard');
      } else {
        navigate('/DisDashboard');
      }
    } catch {
      setError('Network error. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  const renderRoleSelector = () => {
    switch (form.role) {
      case 'Secretary':
        return (
          <select
            name="username"
            className="form-control"
            value={form.username}
            onChange={handleChange}
            required
          >
            <option value="" disabled>
              {activeRoleUsers && secretaryOptions.length === 0
                ? 'No active Secretary available'
                : 'Choose Secretary'}
            </option>
            {secretaryOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        );
      case 'Director':
        return (
          <select
            name="username"
            className="form-control"
            value={form.username}
            onChange={handleChange}
            required
          >
            <option value="" disabled>
              {activeRoleUsers && directorOptions.length === 0
                ? 'No active Director available'
                : 'Choose Director'}
            </option>
            {directorOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        );
      case 'Deputy Director':
        return (
          <select
            name="username"
            className="form-control"
            value={form.username}
            onChange={handleChange}
            required
          >
            <option value="" disabled>
              {activeRoleUsers && deputyDirectorOptions.length === 0
                ? 'No active user available'
                : 'Choose for Login'}
            </option>
            {deputyDirectorOptions.map((opt) => (
              <option key={opt.value + opt.label} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        );
      case 'Inspector':
        return (
          <select
            name="username"
            className="form-control"
            value={form.username}
            onChange={handleChange}
            required
          >
            <option value="" disabled>
              Choose Inspector
            </option>
            {INSPECTOR_DISTRICTS.flatMap((d) =>
              (INSPECTOR_OPTIONS[d] || []).map((opt) => (
                <option key={`${opt.value}-${opt.label}`} value={opt.value}>
                  {opt.label}
                </option>
              ))
            )}
          </select>
        );
      case 'AD':
        return (
          <select
            name="username"
            className="form-control"
            value={form.username}
            onChange={handleChange}
            required
          >
            <option value="" disabled>
              {activeRoleUsers && districtOptions.length === 0
                ? 'No active district available'
                : 'Choose District'}
            </option>
            {districtOptions.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        );
      default:
        return (
          <Form.Control
            type="text"
            name="username"
            placeholder="Enter your username"
            value={form.username}
            onChange={handleChange}
            required
          />
        );
    }
  };

  return (
    <section className="drc-login">
      <div className="hero-section">
        <div className="login-container">
          <div className="login-side login-left">
            <div className="login-brand">
              <FaUserShield className="brand-icon" />
              <span className="brand-text">MIS Portal</span>
            </div>
            <h1 className="login-title">
              <span>Fisheries</span> <strong>MIS Portal</strong>
            </h1>
            <p className="login-desc">
              Management <span>|</span> Information <span>|</span> System for Fisheries Department, Uttarakhand
            </p>
            <p className="login-desc login-desc-sm">
              Empowering fisheries administration with digital solutions for a sustainable and prosperous Uttarakhand.
            </p>
            <div className="hero-feature-grid" aria-label="Portal highlights">
              {KEY_FEATURES.slice(0, 4).map((feature) => {
                const FeatureIcon = feature.icon;
                return (
                  <div className="hero-feature-card" key={feature.id}>
                    <span className="hero-feature-icon" aria-hidden="true">
                      <FeatureIcon />
                    </span>
                    <span>
                      <strong>{feature.title}</strong>
                      <small>{feature.description}</small>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="login-side login-right">
            <div className="login-card">
              <div className="login-card-heading">
                <span className="login-card-icon" aria-hidden="true">
                  <FaLock />
                </span>
                <div>
                  <h2 className="card-title">{form.role} Login</h2>
                  <p className="card-subtitle">Select Role</p>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="login-form">
                <div className="role-group">
                  <div className="role-options">
                    {ROLES.map((role) => (
                      <label key={role.value} className="role-option">
                        <input
                          type="radio"
                          name="role"
                          value={role.value}
                          checked={form.role === role.value}
                          onChange={(e) => handleRoleChange(e.target.value)}
                        />
                        <span>{role.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="login-fields-grid">
                  {form.role !== 'Inspector' && (
                    <div className="field-group">
                      <label className="form-label">
                        {form.role === 'Deputy Director'
                          ? 'Select Region User'
                          : ['Farmer', 'Finance', 'AD'].includes(form.role)
                            ? 'Email or Phone'
                            : 'Select User'}
                      </label>
                      <div className="input-with-icon">
                        {['Farmer', 'Finance'].includes(form.role) && (
                          <FaEnvelope aria-hidden="true" />
                        )}
                        {renderRoleSelector()}
                      </div>
                    </div>
                  )}

                  {form.role === 'Inspector' && (
                    <div className="field-group">
                      <label className="form-label">Enter Mobile Number</label>
                      <Form.Control
                        type="tel"
                        name="mobile"
                        placeholder="Enter your mobile number"
                        value={form.mobile || ''}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, mobile: e.target.value }))
                        }
                        required
                      />
                    </div>
                  )}

                  <div className="field-group">
                    <label className="form-label">
                      <FaLock className="field-icon" /> Password
                    </label>
                    <div className="input-with-icon">
                      <FaLock aria-hidden="true" />
                      <Form.Control
                        type="password"
                        name="password"
                        placeholder="Enter your password"
                        value={form.password}
                        onChange={handleChange}
                        required
                      />
                    </div>
                  </div>

                  <div
                    className={`field-group ${
                      form.role !== 'Inspector' ? 'full' : ''
                    }`}
                  >
                    <label className="form-label">Enter Captcha</label>
                    <div className="captcha-inline">
                      <div className="captcha-box">
                        <span className="captcha-text">{captcha}</span>
                        <button
                          type="button"
                          className="captcha-refresh"
                          onClick={() =>
                            setCaptcha(
                              Math.random()
                                .toString(36)
                                .substring(2, 8)
                                .toUpperCase()
                            )
                          }
                          aria-label="Refresh captcha"
                        >
                          ↻
                        </button>
                      </div>
                      <Form.Control
                        type="text"
                        name="captcha"
                        placeholder="Type the code above"
                        value={form.captcha}
                        onChange={handleChange}
                        required
                      />
                    </div>
                  </div>
                </div>

                {error && <div className="alert-error">{error}</div>}

                <Button
                  type="submit"
                  variant="primary"
                  className="login-btn w-100"
                  disabled={
                    loading ||
                    (form.role !== 'Inspector' && !form.username) ||
                    !form.password ||
                    !form.captcha ||
                    (form.role === 'Inspector' && !form.mobile)
                  }
                >
                  {loading ? 'Logging in...' : 'Login'}
                </Button>
              </form>

              {response && (
                <div className="login-success">
                  <h3>Login Successful</h3>
                  <p>
                    <strong>Username:</strong>{' '}
                    {responseUser.username ||
                      responseUser.email_or_phone ||
                      (form.role === 'Inspector' ? form.mobile : form.username)}
                  </p>
                  <p>
                    <strong>Role:</strong>{' '}
                    {responseUser.role || response.role || form.role}
                  </p>
                  {(responseUser.unique_id || response.unique_id) && (
                    <p>
                      <strong>Unique ID:</strong>{' '}
                      {responseUser.unique_id || response.unique_id}
                    </p>
                  )}
                  {(response.message || responseUser.message) && (
                    <p>
                      <strong>Message:</strong>{' '}
                      {response.message || responseUser.message}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <section
        className="key-features-section"
        aria-labelledby="key-features-title"
      >
        <div className="key-features-heading">
          <div>
            <p className="key-features-eyebrow">Fisheries MIS Portal</p>
            <h2 id="key-features-title">Key Features</h2>
            <p className="key-features-intro">
              Explore the tools that support fisheries administration and farmer services.
            </p>
          </div>
          <span className="key-features-count">05 features</span>
        </div>
        <div className="key-features-grid">
          {KEY_FEATURES.map((feature) => {
            const FeatureIcon = feature.icon;
            const isActive = activeFeature === feature.id;

            return (
              <button
                key={feature.id}
                type="button"
                className={`key-feature-card${isActive ? ' is-active' : ''}`}
                aria-expanded={isActive}
                aria-controls={`feature-detail-${feature.id}`}
                onClick={() => setActiveFeature(isActive ? null : feature.id)}
              >
                <span className="key-feature-card-top">
                  <span className="key-feature-icon" aria-hidden="true">
                    <FeatureIcon />
                  </span>
                  <span className="key-feature-toggle" aria-hidden="true">
                    {isActive ? '−' : '+'}
                  </span>
                </span>
                <span className="key-feature-title">{feature.title}</span>
                <span className="key-feature-description">
                  {feature.description}
                </span>
                <span
                  className="key-feature-detail"
                  id={`feature-detail-${feature.id}`}
                  hidden={!isActive}
                >
                  {feature.details}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="portal-sections-grid">
        <section
          className="portal-info-section"
          aria-labelledby="quick-access-title"
        >
          <div className="portal-section-heading">
            <div>
              <p className="key-features-eyebrow">Useful links</p>
              <h2 id="quick-access-title">Quick Access</h2>
            </div>
            <span className="portal-section-count">06 items</span>
          </div>
          <div className="portal-action-grid">
            {QUICK_ACCESS.map((item, index) => {
              const isActive = activePortalItem === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  className={`portal-action-card${isActive ? ' is-active' : ''}`}
                  aria-expanded={isActive}
                  aria-controls={`portal-detail-${item.id}`}
                  onClick={() =>
                    setActivePortalItem(isActive ? null : item.id)
                  }
                >
                  <span className="portal-action-card-top">
                    <span className="portal-action-number">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span className="portal-action-toggle" aria-hidden="true">
                      {isActive ? '−' : '+'}
                    </span>
                  </span>
                  <span className="portal-action-title">{item.title}</span>
                  <span
                    className="portal-card-detail"
                    id={`portal-detail-${item.id}`}
                    hidden={!isActive}
                  >
                    {item.details}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section
          className="portal-info-section"
          aria-labelledby="key-statistics-title"
        >
          <div className="portal-section-heading">
            <div>
              <p className="key-features-eyebrow">Portal overview</p>
              <h2 id="key-statistics-title">Key Statistics</h2>
            </div>
            <span className="portal-section-count">04 metrics</span>
          </div>
          <div className="portal-statistics-grid">
            {KEY_STATISTICS.map((stat) => {
              const isActive = activePortalItem === stat.id;

              return (
                <button
                  key={stat.id}
                  type="button"
                  className={`portal-stat-card${isActive ? ' is-active' : ''}`}
                  aria-expanded={isActive}
                  aria-controls={`portal-detail-${stat.id}`}
                  onClick={() =>
                    setActivePortalItem(isActive ? null : stat.id)
                  }
                >
                  <span className="portal-stat-value">{stat.value}</span>
                  <span className="portal-stat-label">{stat.label}</span>
                  <span
                    className="portal-card-detail"
                    id={`portal-detail-${stat.id}`}
                    hidden={!isActive}
                  >
                    {stat.details}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section
          className="portal-info-section"
          aria-labelledby="resources-title"
        >
          <div className="portal-section-heading">
            <div>
              <p className="key-features-eyebrow">Guides &amp; support</p>
              <h2 id="resources-title">Resources</h2>
            </div>
            <span className="portal-section-count">06 items</span>
          </div>
          <div className="portal-resource-grid">
            {RESOURCES.map((resource) => {
              const isActive = activePortalItem === resource.id;

              return (
                <button
                  key={resource.id}
                  type="button"
                  className={`portal-resource-card${isActive ? ' is-active' : ''}`}
                  aria-expanded={isActive}
                  aria-controls={`portal-detail-${resource.id}`}
                  onClick={() =>
                    setActivePortalItem(isActive ? null : resource.id)
                  }
                >
                  <span className="portal-resource-title">{resource.title}</span>
                  <span
                    className="portal-card-detail"
                    id={`portal-detail-${resource.id}`}
                    hidden={!isActive}
                  >
                    {resource.details}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </section>
  );
}

export default Home;

