import API from "../api/axios";
// recruiter:get applicants for a project
export const getApplicants = async (projectId) => {
  const response = await API.get(
    `/applications/project/${projectId}`
  );

  return response.data;
};
//recruiter: accept/reject application
export const updateApplicationStatus = async (
  applicationId,
  status
) => {
  const response = await API.patch(
    `/applications/${applicationId}/status`,
    { status }
  );

  return response.data;
};
//student
export const applyToProject = async (projectId) => {
  const response = await API.post(
    `/applications/${projectId}`
  );

  return response.data;
};
// Student: get own applications
export const getMyApplications = async ({ decisions = false } = {}) => {
  const response = await API.get("/applications/my", { params: { decisions } });

  return response.data;
};
export const getApplicationById = async (
  applicationId
) => {
  const response = await API.get(
    `/applications/${applicationId}`
  );

  return response.data;
};
export const recalculateProjectScores = async (projectId) => {
  const response = await API.post(
    `/applications/project/${projectId}/recalculate`
  );

  return response.data;
};
