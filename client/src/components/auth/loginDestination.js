export function loginDestination(role, requested) {
  const routes = {
    student:
      /^\/student\/(dashboard|messages|applications|profile|projects(\/[a-f0-9]{24})?)$/,
    recruiter:
      /^\/recruiter\/(dashboard|messages|search|create-project|profile|projects(\/[a-f0-9]{24}(\/edit)?)?|applicants(\/[a-f0-9]{24})?|developers\/[a-f0-9]{24})$/,
  };
  return routes[role]?.test(requested) ? requested : "/" + role + "/dashboard";
}
