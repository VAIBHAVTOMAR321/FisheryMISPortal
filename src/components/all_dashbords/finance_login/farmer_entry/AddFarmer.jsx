import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Badge, Button, Card, Col, Container, Form, Modal, Row, Spinner, Table } from "react-bootstrap";
import { FaEdit, FaPlus, FaRedoAlt, FaSave, FaTimes, FaTrashAlt } from "react-icons/fa";
import FinanceLeftNav from "../FinanceLeftNav";
import FinanceHeader from "../FinanceHeader";
import { useAuth } from "../../../../context/AuthContext";
import { apiUrl } from "../../../../api";
import "./AddFarmer.css";

const FARMERS_API = apiUrl("farmers/");
const DISTRICTS_API = apiUrl("district-list/");
const BLOCKS_API = apiUrl("block-names/");
const EMPTY = {
  farmer_name:"", reg_no:"", password:"", mobile_num:"", district:"", block:"",
  adhar_num:"", grp_name:"", grp_reg_no:"", grp_mem_no:"", far_address:"", remark:""
};
const errorText = (data, fallback) => typeof data === "string" ? data : data?.detail || data?.message || data?.error || fallback;

export default function AddFarmer() {
  const { user, authenticatedFetch, loading: authLoading } = useAuth();
  const [sidebarOpen,setSidebarOpen] = useState(true);
  const [isMobile,setIsMobile] = useState(false);
  const [isTablet,setIsTablet] = useState(false);
  const [farmers,setFarmers] = useState([]);
  const [districts,setDistricts] = useState([]);
  const [blocks,setBlocks] = useState([]);
  const [form,setForm] = useState(EMPTY);
  const [editingId,setEditingId] = useState(null);
  const [loading,setLoading] = useState(true);
  const [districtLoading,setDistrictLoading] = useState(true);
  const [blockLoading,setBlockLoading] = useState(false);
  const [saving,setSaving] = useState(false);
  const [refreshing,setRefreshing] = useState(false);
  const [error,setError] = useState("");
  const [success,setSuccess] = useState("");
  const [fieldErrors,setFieldErrors] = useState({});
  const [search,setSearch] = useState("");
  const [statusFilter,setStatusFilter] = useState("all");
  const [deleteTarget,setDeleteTarget] = useState(null);

  useEffect(() => {
    const resize=()=>{const w=window.innerWidth;setIsMobile(w<768);setIsTablet(w>=768&&w<1024);};
    resize();window.addEventListener("resize",resize);return()=>window.removeEventListener("resize",resize);
  },[]);

  const apiRequest = useCallback(async (url, options={}) => {
    if(typeof authenticatedFetch!=="function") throw new Error("Authentication is not ready. Please try again.");
    const response=await authenticatedFetch(url,{
      ...options,credentials:"include",cache:"no-store",
      headers:{Accept:"application/json",...(options.body?{"Content-Type":"application/json"}:{}),"Cache-Control":"no-cache",...options.headers}
    });
    const data=await response.json().catch(()=>({}));
    if(!response.ok) throw new Error(errorText(data,`Request failed (${response.status}).`));
    return data;
  },[authenticatedFetch]);

  const fetchFarmers=useCallback(async(refresh=false)=>{
    refresh?setRefreshing(true):setLoading(true);
    try{
      const url=`${FARMERS_API}${FARMERS_API.includes("?")?"&":"?"}_refresh=${Date.now()}`;
      const result=await apiRequest(url);
      setFarmers(Array.isArray(result)?result:Array.isArray(result?.data)?result.data:Array.isArray(result?.results)?result.results:[]);
    }catch(e){setError(e.message||"Unable to load farmers.");}
    finally{setLoading(false);setRefreshing(false);}
  },[apiRequest]);

  const fetchDistricts=useCallback(async()=>{
    setDistrictLoading(true);
    try{const r=await apiRequest(DISTRICTS_API);setDistricts(Array.isArray(r)?r:r?.data||r?.results||[]);}
    catch(e){setError(e.message||"Unable to load districts.");}
    finally{setDistrictLoading(false);}
  },[apiRequest]);

  const fetchBlocks=useCallback(async(district)=>{
    if(!district){setBlocks([]);return;}
    setBlockLoading(true);
    try{
      const r=await apiRequest(`${BLOCKS_API}?district=${encodeURIComponent(district)}`);
      const list=Array.isArray(r)?r:r?.data||r?.results||[];
      setBlocks(list.map(x=>x.project_name||x.block).filter(Boolean));
    }catch(e){setBlocks([]);setError(e.message||"Unable to load blocks.");}
    finally{setBlockLoading(false);}
  },[apiRequest]);

  useEffect(()=>{if(!authLoading){fetchFarmers();fetchDistricts();}},[authLoading,user?.id,fetchFarmers,fetchDistricts]);
  useEffect(()=>{if(form.district)fetchBlocks(form.district);else setBlocks([]);},[form.district,fetchBlocks]);

  const validateField = (name, value, values = form) => {
    const v = String(value ?? "").trim();
    const namePattern = /^[\p{L}\p{M}][\p{L}\p{M}\s.'’-]*$/u;
    const regPattern = /^[A-Za-z0-9][A-Za-z0-9/-]*$/;
    const groupAny = Boolean(values.grp_name.trim() || values.grp_reg_no.trim() || values.grp_mem_no.trim());

    switch (name) {
      case "farmer_name":
        if (!v) return "Farmer name is required.";
        if (v.length < 2 || v.length > 100) return "Name must be between 2 and 100 characters.";
        if (!namePattern.test(v)) return "Use letters, spaces, dots, apostrophes or hyphens only.";
        return "";
      case "reg_no":
        if (!v) return "Registration number is required.";
        if (v.length < 4 || v.length > 40) return "Registration number must be 4–40 characters.";
        if (!regPattern.test(v)) return "Use letters, numbers, slash (/) or hyphen (-) only.";
        return "";
      case "mobile_num":
        if (!v) return "Mobile number is required.";
        if (!/^[6-9]\d{9}$/.test(v)) return "Enter a valid 10-digit Indian mobile number starting with 6–9.";
        return "";
      case "district":
        return v ? "" : "Please select a district.";
      case "block":
        if (!values.district) return "Select district first.";
        return v ? "" : "Please select a block.";
      case "password":
        if (!editingId && !v) return "Password is required for a new farmer.";
        if (v && v.length < 8) return "Password must be at least 8 characters.";
        if (v && !/[A-Z]/.test(v)) return "Include at least one uppercase letter.";
        if (v && !/[a-z]/.test(v)) return "Include at least one lowercase letter.";
        if (v && !/\d/.test(v)) return "Include at least one number.";
        if (v && !/[^A-Za-z0-9]/.test(v)) return "Include at least one special character.";
        return "";
      case "adhar_num":
        if (v && !/^[2-9]\d{11}$/.test(v)) return "Enter a valid 12-digit Aadhaar number starting with 2-9.";
        return "";
      case "grp_name":
        if (groupAny && !v) return "Group name is required when group details are entered.";
        if (v.length > 150) return "Group name cannot exceed 150 characters.";
        return "";
      case "grp_reg_no":
        if (groupAny && !v) return "Group registration number is required when group details are entered.";
        if (v && (v.length < 3 || v.length > 50)) return "Group registration number must be 3–50 characters.";
        if (v && !/^[A-Za-z0-9][A-Za-z0-9/-]*$/.test(v)) return "Use letters, numbers, slash (/) or hyphen (-) only.";
        return "";
      case "grp_mem_no":
        if (groupAny && !v) return "Number of group members is required when group details are entered.";
        if (v && (!/^\d+$/.test(v) || Number(v) < 1 || Number(v) > 100000)) return "Enter a whole number between 1 and 100000.";
        return "";
      case "far_address":
        if (v && v.length < 5) return "Address must contain at least 5 characters.";
        if (v.length > 250) return "Address cannot exceed 250 characters.";
        return "";
      case "remark":
        if (v.length > 500) return "Remark cannot exceed 500 characters.";
        return "";
      default:
        return "";
    }
  };

  const validate = (values = form) => {
    const fields = ["farmer_name", "reg_no", "mobile_num", "district", "block", "password",
      "adhar_num", "grp_name", "grp_reg_no", "grp_mem_no", "far_address", "remark"];
    const errors = {};
    fields.forEach((field) => {
      const message = validateField(field, values[field], values);
      if (message) errors[field] = message;
    });
    setFieldErrors(errors);
    return errors;
  };

  const change = (key, value) => {
    const next = { ...form, [key]: value };
    setForm(next);
    setFieldErrors((old) => {
      const updated = { ...old };
      delete updated[key];
      if (["grp_name", "grp_reg_no", "grp_mem_no"].includes(key)) {
        ["grp_name", "grp_reg_no", "grp_mem_no"].forEach((field) => {
          const message = validateField(field, next[field], next);
          if (message) updated[field] = message;
          else delete updated[field];
        });
      }
      return updated;
    });
    if (error) setError("");
  };

  const reset = () => {
    setForm(EMPTY);
    setEditingId(null);
    setBlocks([]);
    setFieldErrors({});
    setError("");
  };

  const districtChange = (value) => {
    setForm((old) => ({ ...old, district: value, block: "" }));
    setFieldErrors((old) => ({ ...old, district: value ? "" : "Please select a district.", block: "" }));
  };

  const submit=async(e)=>{
    e.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length) {
      setError("Please correct the highlighted fields before submitting.");
      const firstInvalid = document.querySelector(".addfarmer-page .is-invalid");
      firstInvalid?.scrollIntoView({ behavior: "smooth", block: "center" });
      firstInvalid?.focus();
      return;
    }
    setSaving(true);setError("");setSuccess("");
    const payload={...form};
    ["farmer_name","reg_no","mobile_num","adhar_num","grp_name","grp_reg_no","grp_mem_no","far_address","remark"].forEach(k=>payload[k]=String(payload[k]||"").trim());
    if(!payload.password)delete payload.password;
    if(editingId)payload.id=editingId;
    try{
      await apiRequest(FARMERS_API,{method:editingId?"PUT":"POST",body:JSON.stringify(payload)});
      setSuccess(editingId?"Farmer updated successfully.":"Farmer added successfully.");
      reset();await fetchFarmers(true);
    }catch(err){setError(err.message||"Unable to save farmer.");}
    finally{setSaving(false);}
  };

  const edit=farmer=>{
    setError("");setSuccess("");setFieldErrors({});setEditingId(farmer.id);
    setForm({
      farmer_name:farmer.farmer_name||"",reg_no:farmer.reg_no||"",password:"",mobile_num:farmer.mobile_num||"",
      district:farmer.district||"",block:farmer.block||"",adhar_num:farmer.adhar_num||"",grp_name:farmer.grp_name||"",
      grp_reg_no:farmer.grp_reg_no||"",grp_mem_no:farmer.grp_mem_no||"",far_address:farmer.far_address||"",
      remark:farmer.remark||""
    });
    window.scrollTo({top:0,behavior:"smooth"});
  };

  const remove=async()=>{
    if(!deleteTarget)return;setSaving(true);setError("");setSuccess("");
    try{
      await apiRequest(FARMERS_API,{method:"DELETE",body:JSON.stringify({farmer_ids:[deleteTarget.id]})});
      setSuccess("Farmer deleted successfully.");if(String(editingId)===String(deleteTarget.id))reset();
      setDeleteTarget(null);await fetchFarmers(true);
    }catch(e){setError(e.message||"Unable to delete farmer.");}
    finally{setSaving(false);}
  };

  const visible=useMemo(()=>{
    const q=search.trim().toLowerCase();
    return farmers.filter(f=>{
      const status=String(f.status||"").toLowerCase();
      const matchesStatus=statusFilter==="all"||status===statusFilter;
      const matchesSearch=!q||[f.farmer_name,f.reg_no,f.mobile_num,f.block,f.district,f.far_id].some(v=>String(v??"").toLowerCase().includes(q));
      return matchesStatus&&matchesSearch;
    });
  },[farmers,search,statusFilter]);
  const stats={
    total:farmers.length,
    approved:farmers.filter(f=>String(f.status).toLowerCase()==="approved").length,
    unapproved:farmers.filter(f=>String(f.status).toLowerCase()==="unapproved").length
  };

  return <div className="dashboard-container addfarmer-dashboard">
    <FinanceLeftNav sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} isMobile={isMobile} isTablet={isTablet}/>
    <div className="main-content-dash">
      <FinanceHeader toggleSidebar={()=>setSidebarOpen(v=>!v)}/>
      <Container fluid className="dashboard-box addfarmer-page">
        <div className="addfarmer-heading">
          <div><span className="addfarmer-eyebrow">FISHERIES MANAGEMENT · FINANCE</span><h1>{editingId?"Update Farmer":"Farmer Registration"}</h1><p>Add farmer details and manage registration records.</p></div>
          <Button size="sm" variant="outline-primary" className="addfarmer-refresh" onClick={()=>fetchFarmers(true)} disabled={loading||refreshing}>{refreshing?<Spinner size="sm" animation="border"/>:<FaRedoAlt/>} Refresh List</Button>
        </div>
        {error&&<Alert variant="danger" dismissible onClose={()=>setError("")} className="addfarmer-alert">{error}</Alert>}
        {success&&<Alert variant="success" dismissible onClose={()=>setSuccess("")} className="addfarmer-alert">{success}</Alert>}

        <Card className="addfarmer-form-card">
          <Card.Header className="addfarmer-card-header"><div><span className="addfarmer-section-kicker">{editingId?"EDIT RECORD":"NEW REGISTRATION"}</span><h2>{editingId?"Edit Farmer Information":"Add New Farmer"}</h2></div>{editingId&&<Badge bg="warning" text="dark">Editing ID: {editingId}</Badge>}</Card.Header>
          <Card.Body><Form onSubmit={submit}>
            <section className="addfarmer-form-section"><h3>Farmer Details</h3><Row className="g-3">
              <Col md={6} xl={4}><Form.Group><Form.Label>Farmer Name <b>*</b></Form.Label><Form.Control value={form.farmer_name} onChange={e=>change("farmer_name",e.target.value)} onBlur={e=>setFieldErrors(old=>({...old,farmer_name:validateField("farmer_name",e.target.value)}))} isInvalid={!!fieldErrors.farmer_name} maxLength={100} required placeholder="Enter farmer name"/><Form.Control.Feedback type="invalid">{fieldErrors.farmer_name}</Form.Control.Feedback></Form.Group></Col>
              <Col md={6} xl={4}><Form.Group><Form.Label>Registration Number <b>*</b></Form.Label><Form.Control value={form.reg_no} onChange={e=>change("reg_no",e.target.value.toUpperCase())} onBlur={e=>setFieldErrors(old=>({...old,reg_no:validateField("reg_no",e.target.value)}))} isInvalid={!!fieldErrors.reg_no} minLength={4} maxLength={40} required placeholder="FISH/ALM/2026/001"/><Form.Control.Feedback type="invalid">{fieldErrors.reg_no}</Form.Control.Feedback></Form.Group></Col>
              <Col md={6} xl={4}><Form.Group><Form.Label>Mobile Number <b>*</b></Form.Label><Form.Control type="tel" value={form.mobile_num} onChange={e=>change("mobile_num",e.target.value.replace(/\D/g,"").slice(0,10))} onBlur={e=>setFieldErrors(old=>({...old,mobile_num:validateField("mobile_num",e.target.value)}))} isInvalid={!!fieldErrors.mobile_num} required inputMode="numeric" autoComplete="tel-national" placeholder="10-digit mobile" maxLength={10}/><Form.Control.Feedback type="invalid">{fieldErrors.mobile_num}</Form.Control.Feedback></Form.Group></Col>
              <Col md={6} xl={4}><Form.Group><Form.Label>District <b>*</b></Form.Label><Form.Select value={form.district} onChange={e=>districtChange(e.target.value)} onBlur={e=>setFieldErrors(old=>({...old,district:validateField("district",e.target.value)}))} isInvalid={!!fieldErrors.district} disabled={districtLoading} required><option value="">{districtLoading?"Loading districts...":"Select district"}</option>{districts.map(d=><option key={d.id} value={d.district}>{d.district}</option>)}</Form.Select><Form.Control.Feedback type="invalid">{fieldErrors.district}</Form.Control.Feedback></Form.Group></Col>
              <Col md={6} xl={4}><Form.Group><Form.Label>Block <b>*</b></Form.Label><Form.Select value={form.block} onChange={e=>change("block",e.target.value)} onBlur={e=>setFieldErrors(old=>({...old,block:validateField("block",e.target.value)}))} isInvalid={!!fieldErrors.block} disabled={!form.district||blockLoading} required><option value="">{blockLoading?"Loading blocks...":"Select block"}</option>{blocks.map(b=><option key={b} value={b}>{b}</option>)}</Form.Select><Form.Control.Feedback type="invalid">{fieldErrors.block}</Form.Control.Feedback></Form.Group></Col>
              <Col md={6} xl={4}><Form.Group><Form.Label>Aadhaar Number</Form.Label><Form.Control value={form.adhar_num} onChange={e=>change("adhar_num",e.target.value.replace(/\D/g,"").slice(0,12))} onBlur={e=>setFieldErrors(old=>({...old,adhar_num:validateField("adhar_num",e.target.value)}))} isInvalid={!!fieldErrors.adhar_num} maxLength={12} inputMode="numeric" placeholder="12-digit Aadhaar (optional)"/><Form.Control.Feedback type="invalid">{fieldErrors.adhar_num}</Form.Control.Feedback></Form.Group></Col>
              <Col md={6} xl={4}><Form.Group><Form.Label>Password {editingId?"(leave blank to retain)":<b>*</b>}</Form.Label><Form.Control type="password" autoComplete="new-password" value={form.password} onChange={e=>change("password",e.target.value)} onBlur={e=>setFieldErrors(old=>({...old,password:validateField("password",e.target.value)}))} isInvalid={!!fieldErrors.password} required={!editingId} minLength={8} maxLength={128} placeholder={editingId?"Leave blank to keep current":"Minimum 8 characters"}/><Form.Text className="addfarmer-help-text">Use 8+ characters with uppercase, lowercase, number and special character.</Form.Text><Form.Control.Feedback type="invalid">{fieldErrors.password}</Form.Control.Feedback></Form.Group></Col>
            </Row></section>
            <section className="addfarmer-form-section"><h3>Society / Group Details</h3><Row className="g-3">
              <Col md={6} xl={4}><Form.Group><Form.Label>Society / Group Name</Form.Label><Form.Control value={form.grp_name} onChange={e=>change("grp_name",e.target.value)} onBlur={e=>setFieldErrors(old=>({...old,grp_name:validateField("grp_name",e.target.value)}))} isInvalid={!!fieldErrors.grp_name} maxLength={150} placeholder="Enter group name"/><Form.Control.Feedback type="invalid">{fieldErrors.grp_name}</Form.Control.Feedback></Form.Group></Col>
              <Col md={6} xl={4}><Form.Group><Form.Label>Group Registration Number</Form.Label><Form.Control value={form.grp_reg_no} onChange={e=>change("grp_reg_no",e.target.value.toUpperCase())} onBlur={e=>setFieldErrors(old=>({...old,grp_reg_no:validateField("grp_reg_no",e.target.value)}))} isInvalid={!!fieldErrors.grp_reg_no} maxLength={50} placeholder="Group registration number"/><Form.Control.Feedback type="invalid">{fieldErrors.grp_reg_no}</Form.Control.Feedback></Form.Group></Col>
              <Col md={6} xl={4}><Form.Group><Form.Label>Group Members</Form.Label><Form.Control type="number" min="1" max="100000" step="1" value={form.grp_mem_no} onChange={e=>change("grp_mem_no",e.target.value)} onBlur={e=>setFieldErrors(old=>({...old,grp_mem_no:validateField("grp_mem_no",e.target.value)}))} isInvalid={!!fieldErrors.grp_mem_no} placeholder="Number of members"/><Form.Control.Feedback type="invalid">{fieldErrors.grp_mem_no}</Form.Control.Feedback></Form.Group></Col>
              <Col md={8}><Form.Group><Form.Label>Farmer Address</Form.Label><Form.Control as="textarea" rows={2} value={form.far_address} onChange={e=>change("far_address",e.target.value)} onBlur={e=>setFieldErrors(old=>({...old,far_address:validateField("far_address",e.target.value)}))} isInvalid={!!fieldErrors.far_address} maxLength={250} placeholder="Village, block, district, state"/><Form.Control.Feedback type="invalid">{fieldErrors.far_address}</Form.Control.Feedback></Form.Group></Col>
              <Col md={4}><Form.Group><Form.Label>Remark</Form.Label><Form.Control as="textarea" rows={2} value={form.remark} onChange={e=>change("remark",e.target.value)} onBlur={e=>setFieldErrors(old=>({...old,remark:validateField("remark",e.target.value)}))} isInvalid={!!fieldErrors.remark} maxLength={500} placeholder="Optional remark"/><Form.Control.Feedback type="invalid">{fieldErrors.remark}</Form.Control.Feedback></Form.Group></Col>
            </Row></section>
            <div className="addfarmer-form-actions"><Button type="button" variant="outline-secondary" onClick={reset} disabled={saving}><FaTimes/> Clear</Button><Button type="submit" className="addfarmer-submit" disabled={saving||authLoading}>{saving?<Spinner size="sm" animation="border"/>:editingId?<FaSave/>:<FaPlus/>}{editingId?" Update Farmer":" Add Farmer"}</Button></div>
          </Form></Card.Body>
        </Card>

        <Card className="addfarmer-list-card">
           <Card.Header className="addfarmer-list-toolbar"><div><span className="addfarmer-section-kicker">REGISTRATION RECORDS</span><h2>Added Farmers</h2><small>{visible.length} of {farmers.length} records</small></div>
             <div className="addfarmer-list-filters"><Form.Control type="search" placeholder="Search name, registration, mobile..." value={search} onChange={e=>setSearch(e.target.value)}/><Form.Select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}><option value="all">All Statuses</option><option value="approved">Approved</option><option value="unapproved">Unapproved</option></Form.Select></div>
           </Card.Header>
           <div className="addfarmer-table-scroll"><Table className="addfarmer-table mb-0" responsive={false}>
             <thead><tr><th>S.No.</th><th>Farmer Name</th><th>Reg. No.</th><th>Mobile</th><th>Aadhaar</th><th>District</th><th>Block</th><th>Status</th><th>Action</th></tr></thead>
             <tbody>{loading?<tr><td colSpan={9} className="addfarmer-state"><Spinner size="sm" animation="border"/> Loading farmers...</td></tr>:visible.length===0?<tr><td colSpan={9} className="addfarmer-state">No farmer records found.</td></tr>:visible.map((f,i)=>{
               const status=String(f.status||"unknown").toLowerCase();
               return <tr key={f.id}><td>{i+1}</td><td className="addfarmer-name-cell">{f.farmer_name||"—"}</td><td>{f.reg_no||"—"}</td><td>{f.mobile_num||"—"}</td><td>{f.adhar_num||"—"}</td><td>{f.district||"—"}</td><td>{f.block||"—"}</td><td><Badge className={`addfarmer-status addfarmer-status-${status}`}>{status[0]?.toUpperCase()+status.slice(1)}</Badge></td><td><div className="addfarmer-row-actions"><Button size="sm" variant="outline-primary" onClick={()=>edit(f)} title="Edit"><FaEdit/></Button><Button size="sm" variant="outline-danger" onClick={()=>setDeleteTarget(f)} title="Delete"><FaTrashAlt/></Button></div></td></tr>;
             })}</tbody>
          </Table></div>
          <Card.Footer className="addfarmer-list-footer"><span>Total: {stats.total}</span><span>Approved: {stats.approved}</span><span>Unapproved: {stats.unapproved}</span></Card.Footer>
        </Card>
      </Container>
    </div>
    <Modal show={!!deleteTarget} onHide={()=>setDeleteTarget(null)} centered size="sm"><Modal.Header closeButton><Modal.Title>Delete Farmer</Modal.Title></Modal.Header><Modal.Body>Are you sure you want to delete <strong>{deleteTarget?.farmer_name}</strong>?</Modal.Body><Modal.Footer><Button size="sm" variant="outline-secondary" onClick={()=>setDeleteTarget(null)} disabled={saving}>Cancel</Button><Button size="sm" variant="danger" onClick={remove} disabled={saving}>{saving?<Spinner size="sm" animation="border"/>:"Delete"}</Button></Modal.Footer></Modal>
  </div>;
}
