import { useEffect, type ReactNode } from "react";
import { Navigate, Outlet, Route, Routes, useLocation, useNavigate } from "react-router-dom";

import AccountLayout, { AccountHome } from "@/components/layout/AccountLayout";
import PublicLayout from "@/components/layout/PublicLayout";
import SessionWatcher from "@/components/SessionWatcher";
import { EmptyState, Spinner } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";

import { ForgotPassword, ResetPassword } from "@/pages/auth/ForgotPassword";
import Login from "@/pages/auth/Login";
import Register from "@/pages/auth/Register";

import CertificateVerify from "@/pages/public/CertificateVerify";
import { CompetitionDetail, Competitions } from "@/pages/public/Competitions";
import EventDetail from "@/pages/public/EventDetail";
import Events from "@/pages/public/Events";
import Faq from "@/pages/public/Faq";
import Home from "@/pages/public/Home";
import Lookup from "@/pages/public/Lookup";
import { MembershipPage, MembershipPlans } from "@/pages/public/Membership";
import OrderPage from "@/pages/public/OrderPage";
import RegistrationPage from "@/pages/public/RegistrationPage";

import { MyCompetitions, MyMemberships, MyOrders, MyTickets, Profile, Sessions } from "@/pages/account/Account";
import { CourseDetail, Courses } from "@/pages/education/Courses";
import { CourseRoom, EnrollmentPage, MyCourses, MySchedule, SavedCourses } from "@/pages/education/Learning";
import { MyAttendance, MyQuizzes } from "@/pages/education/Progress";
import StudentHome from "@/pages/education/StudentHome";
import { AttemptResult, QuizHistory, QuizRunner, QuizStudy } from "@/pages/education/Quiz";
import ChooseBusiness from "@/pages/business/ChooseBusiness";
import RegisterBusiness from "@/pages/business/RegisterBusiness";

/** Login / register: already-signed-in users go straight to their account. */
function GuestOnly({ children }: { children: ReactNode }) {
  const { status, user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (status !== "authenticated" || !user) return;
    const redirect = new URLSearchParams(location.search).get("redirect");
    navigate(redirect && redirect.startsWith("/") && !redirect.startsWith("//") ? redirect : "/account", { replace: true });
  }, [status, user, location.search, navigate]);

  if (status === "loading") return <Spinner label="Memeriksa sesi…" />;
  return <>{children}</>;
}

/**
 * Account area, learning room and quizzes need a signed-in user. One account
 * serves everyone: a business owner can also be a participant elsewhere.
 */
function RequireCustomer() {
  const { status, user } = useAuth();
  const location = useLocation();

  if (status === "loading") return <Spinner label="Memeriksa sesi…" />;
  if (status !== "authenticated" || !user) {
    return <Navigate to={`/login?redirect=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  }
  return <Outlet />;
}
function NotFound() {
  return <EmptyState title="Halaman tidak ditemukan" description="Periksa kembali alamat yang Anda buka." />;
}

export default function App() {
  return (
    <>
      <SessionWatcher />
      <Routes>
        <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
        <Route path="/register" element={<GuestOnly><Register /></GuestOnly>} />
        <Route path="/daftar-bisnis" element={<RegisterBusiness />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        <Route element={<PublicLayout />}>
          <Route index element={<Home />} />
          {/* Event */}
          <Route path="events" element={<Events />} />
          <Route path="events/:slug" element={<EventDetail />} />
          <Route path="orders/:code" element={<OrderPage />} />
          {/* Kompetisi */}
          <Route path="competitions" element={<Competitions />} />
          <Route path="competitions/:slug" element={<CompetitionDetail />} />
          <Route path="registrations/:code" element={<RegistrationPage />} />
          {/* Edukasi */}
          <Route path="courses" element={<Courses />} />
          <Route path="courses/:slug" element={<CourseDetail />} />

          <Route path="membership" element={<MembershipPlans />} />
          <Route path="memberships/:number" element={<MembershipPage />} />
          <Route path="faq" element={<Faq />} />
          <Route path="lookup" element={<Lookup />} />
          <Route path="certificates" element={<CertificateVerify />} />
          <Route path="certificates/:number" element={<CertificateVerify />} />

          <Route element={<RequireCustomer />}>
            <Route path="pilih-penyelenggara" element={<ChooseBusiness />} />
            <Route path="learning/:number" element={<EnrollmentPage />} />
            <Route path="learn/:courseId" element={<CourseRoom />} />
            <Route path="quiz/attempts/:attemptId" element={<AttemptResult />} />
            <Route path="quiz/:quizId" element={<QuizRunner />} />
            <Route path="quiz/:quizId/study" element={<QuizStudy />} />
            <Route path="quiz/:quizId/history" element={<QuizHistory />} />
            <Route path="account" element={<AccountLayout />}>
              <Route index element={<AccountHome />} />
              <Route path="tickets" element={<MyTickets />} />
              <Route path="orders" element={<MyOrders />} />
              <Route path="competitions" element={<MyCompetitions />} />
              <Route path="belajar" element={<StudentHome />} />
              <Route path="courses" element={<MyCourses />} />
              <Route path="schedule" element={<MySchedule />} />
              <Route path="quizzes" element={<MyQuizzes />} />
              <Route path="attendance" element={<MyAttendance />} />
              <Route path="saved" element={<SavedCourses />} />
              <Route path="memberships" element={<MyMemberships />} />
              <Route path="profile" element={<Profile />} />
              <Route path="sessions" element={<Sessions />} />
            </Route>
          </Route>
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </>
  );
}
