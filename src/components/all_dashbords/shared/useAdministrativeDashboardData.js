import { useCallback, useEffect, useState } from "react";
import { apiUrl } from "../../../api";

const COUNT_API = "administrative-dashboard-count/";
const EXPENDITURE_API = "administrative-scheme-expenditure-summary/";
const DISTRICT_API = "district-list/";

const EMPTY_SUMMARY = {
  allocated: 0,
  spent: 0,
  used_percentage: 0,
  physical_allocated: 0,
  achieved: 0,
  physical_achievement_percentage: 0,
};

const unwrapItems = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.results)) return payload.results;
  return [];
};

const normalizeDistrictName = (name) => {
  const normalized = String(name || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");

  if (normalized === "nanital" || normalized === "nainital") {
    return "nainital";
  }

  return normalized;
};

export const formatAdministrativeAmount = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;

export const formatAdministrativeNumber = (value) =>
  Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  });

const fetchAdministrativeDashboardData = async () => {
  const [countResponse, expenditureResponse, districtResponse] =
    await Promise.all([
      fetch(apiUrl(COUNT_API), {
        method: "GET",
        credentials: "include",
        cache: "no-store",
        headers: { Accept: "application/json" },
      }),
      fetch(apiUrl(EXPENDITURE_API), {
        method: "GET",
        credentials: "include",
        cache: "no-store",
        headers: { Accept: "application/json" },
      }),
      fetch(apiUrl(DISTRICT_API), {
        method: "GET",
        credentials: "include",
        cache: "no-store",
        headers: { Accept: "application/json" },
      }),
    ]);

  if (!countResponse.ok) {
    throw new Error(`Dashboard Count API Error: ${countResponse.status}`);
  }

  if (!expenditureResponse.ok) {
    throw new Error(`Expenditure API Error: ${expenditureResponse.status}`);
  }

  if (!districtResponse.ok) {
    throw new Error(`District List API Error: ${districtResponse.status}`);
  }

  const [countResult, expenditureResult, districtResult] = await Promise.all([
    countResponse.json(),
    expenditureResponse.json(),
    districtResponse.json(),
  ]);

  if (countResult?.status === false) {
    throw new Error(
      countResult.message || "Unable to fetch dashboard counts."
    );
  }

  if (expenditureResult?.status === false) {
    throw new Error(
      expenditureResult.message || "Unable to fetch expenditure summary."
    );
  }

  const expenditureMap = new Map(
    unwrapItems(expenditureResult).map((item) => [
      normalizeDistrictName(item.district),
      item,
    ])
  );

  const districtData = unwrapItems(districtResult).map((district) => {
    const existingData = expenditureMap.get(
      normalizeDistrictName(district.district)
    );

    return {
      id: district.id,
      district: district.district,
      allocated: Number(existingData?.allocated || 0),
      spent: Number(existingData?.spent || 0),
      used_percentage: Number(existingData?.used_percentage || 0),
      physical_allocated: Number(existingData?.physical_allocated || 0),
      achieved: Number(existingData?.achieved || 0),
      physical_achievement_percentage: Number(
        existingData?.physical_achievement_percentage || 0
      ),
      schemes: Array.isArray(existingData?.schemes)
        ? existingData.schemes
        : [],
    };
  });

  return {
    dashboardCounts: countResult?.data || {},
    overallSummary: expenditureResult?.overall_summary || EMPTY_SUMMARY,
    districtData,
    financialYear: expenditureResult?.financial_year || "All",
  };
};

const useAdministrativeDashboardData = () => {
  const [dashboardCounts, setDashboardCounts] = useState({
    total_active_inspectors: 0,
    total_approved_farmers: 0,
    total_functional_societies: 0,
  });
  const [overallSummary, setOverallSummary] = useState(EMPTY_SUMMARY);
  const [districtData, setDistrictData] = useState([]);
  const [financialYear, setFinancialYear] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await fetchAdministrativeDashboardData();
      setDashboardCounts(data.dashboardCounts);
      setOverallSummary(data.overallSummary);
      setDistrictData(data.districtData);
      setFinancialYear(data.financialYear);
    } catch (requestError) {
      console.error("Administrative Dashboard Error:", requestError);
      setError(
        requestError.message || "Unable to fetch dashboard information."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return {
    dashboardCounts,
    overallSummary,
    districtData,
    financialYear,
    loading,
    error,
    setError,
    refresh,
  };
};

export default useAdministrativeDashboardData;
