
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import AdminLogin from "./admin/AdminLogin";
import AdminDashboard from "./admin/AdminDashboard";
import AdminLayout from "./admin/AdminLayout";
import AdminVenues from "./admin/AdminVenues";
import AdminFaculty from "./admin/AdminFaculty";
import AdminSchedules from "./admin/AdminSchedules";
import AdminBookings from "./admin/AdminBookings";

import StudentDashboard from "./student/StudentDashboard";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Student portal */}
        <Route path="/" element={<StudentDashboard />} />

        {/* Admin sign-in */}
        <Route path="/admin/login" element={<AdminLogin />} />

        {/* Admin dashboard and management */}
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboard />} />

          <Route
            path="dashboard"
            element={<Navigate to="/admin" replace />}
          />

          <Route path="venues" element={<AdminVenues />} />
          <Route path="faculty" element={<AdminFaculty />} />
          <Route path="schedules" element={<AdminSchedules />} />
          <Route path="bookings" element={<AdminBookings />} />
        </Route>

        {/* Unknown routes */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
