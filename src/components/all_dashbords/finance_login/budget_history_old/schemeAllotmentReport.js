import { apiUrl } from "../../../../api";

const REPORT_API = apiUrl("scheme-allotment-report/");

export const fetchSchemeAllotmentReport = async (authenticatedFetch) => {
  const response = await authenticatedFetch(REPORT_API, {
    method: "GET",
    headers: { Accept: "application/json" },
  });

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error("The scheme allotment report returned an invalid response.");
  }

  if (!response.ok || payload?.status === false) {
    const message =
      payload?.message ||
      payload?.detail ||
      payload?.error ||
      `Request failed (${response.status}).`;
    throw new Error(
      typeof message === "string" ? message : JSON.stringify(message)
    );
  }

  if (!Array.isArray(payload?.data)) {
    throw new Error("The scheme allotment report has an unexpected data format.");
  }

  return payload.data;
};
