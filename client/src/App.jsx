import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";

const Landing = lazy(() => import("./pages/LandingPage"));
const Login = lazy(() => import("./pages/Login"));
const Signup = lazy(() => import("./pages/Signup"));
const PasswordRecovery = lazy(() => import("./pages/PasswordRecovery"));
const RecruiterDashboard = lazy(() => import("./pages/RecruiterDashboard"));
const StudentDashboard = lazy(() => import("./pages/StudentDashboard"));
import ProtectedRoute from "./components/auth/ProtectedRoute";
const DashboardLayout = lazy(() => import("./components/dashboard/DashboardLayout"));
const StudentDashboardLayout = lazy(() => import("./components/dashboard/StudentDashboardLayout"));
const CreateProject = lazy(() => import("./pages/CreateProject"));
const MyProjects = lazy(() => import("./pages/MyProjects"));
const ProjectDetails = lazy(() => import("./pages/ProjectDetails"));
const EditProject = lazy(() => import("./pages/EditProject"));
const Profile = lazy(() => import("./pages/Profile"));
const Applicants = lazy(() => import("./pages/Applicants"));
const StudentProjects = lazy(() => import("./pages/StudentProjects"));
const StudentProjectDetails = lazy(
  () => import("./pages/StudentProjectDetails"),
);
const StudentApplications = lazy(() => import("./pages/StudentApplications"));
const StudentProfile = lazy(() => import("./pages/StudentProfile"));
const SearchDevelopers = lazy(() => import("./pages/SearchDevelopers"));
const DeveloperDetails = lazy(() => import("./pages/DeveloperDetails"));
const ApplicantReview = lazy(() => import("./pages/ApplicantReview"));
const ApplicationMessages = lazy(() => import("./pages/ApplicationMessages"));
const Info = lazy(() => import("./pages/Info"));
function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<main aria-live="polite" className="min-h-screen bg-zinc-950 p-8 text-white">Loading...</main>}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/forgot-password" element={<PasswordRecovery key="forgot" />} />
          <Route path="/reset-password" element={<PasswordRecovery key="reset" reset />} />

          <Route element={<ProtectedRoute allowedRole="student"><StudentDashboardLayout /></ProtectedRoute>}>
            <Route path="/student/dashboard" element={<StudentDashboard />} />
            <Route path="/student/projects" element={<StudentProjects />} />
            <Route path="/student/projects/:id" element={<StudentProjectDetails />} />
            <Route path="/student/applications" element={<StudentApplications />} />
            <Route path="/student/profile" element={<StudentProfile />} />
            <Route path="/student/messages" element={<ApplicationMessages role="student" />} />
          </Route>

          <Route element={<ProtectedRoute allowedRole="recruiter"><DashboardLayout /></ProtectedRoute>}>
            <Route path="/recruiter/dashboard" element={<RecruiterDashboard />} />
            <Route path="/recruiter/search" element={<SearchDevelopers />} />
            <Route path="/recruiter/create-project" element={<CreateProject />} />
            <Route path="/recruiter/projects" element={<MyProjects />} />
            <Route path="/recruiter/profile" element={<Profile />} />
            <Route path="/recruiter/applicants" element={<Applicants />} />
            <Route path="/recruiter/developers/:id" element={<DeveloperDetails />} />
            <Route path="/recruiter/applicants/:applicationId" element={<ApplicantReview />} />
            <Route path="/recruiter/messages" element={<ApplicationMessages role="recruiter" />} />
          </Route>

          <Route path="/recruiter/projects/:id" element={<ProtectedRoute allowedRole="recruiter"><ProjectDetails /></ProtectedRoute>} />
          <Route path="/recruiter/projects/:id/edit" element={<ProtectedRoute allowedRole="recruiter"><EditProject /></ProtectedRoute>} />
          <Route path="/privacy" element={<Info />} />
          <Route path="*" element={
            <main className="min-h-screen bg-zinc-950 p-10 text-white">
              <h1>Page not found</h1>
              <a className="text-indigo-300 underline" href="/">Return to DevMatch</a>
            </main>
          } />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;
