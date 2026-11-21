import SignUp from "./pages/SignUp";
import { Navigate, Outlet, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import Layout from "./components/Layout";
import { Empty, Loading } from "./components/UI";
import AuthPage from "./pages/AuthPage";
import Plantations, { PlantationDetail } from "./pages/Plantations";
import Records from "./pages/Records";
import Classifications from "./pages/Classifications";
import Advisor from "./pages/Advisor";
import Guidance from "./pages/Guidance";
import Accounts from "./pages/Accounts";
import OwnerDashboard from "./pages/OwnerDashboard";
import CaretakersPlantations from "./pages/CaretakersPlantations";
import PlantationRecords from "./pages/PlantationRecords";
import Profile from "./pages/Profile";
import PlantationBatches from "./pages/PlantationBatches";
import PlantationBatchDetail from "./pages/PlantationBatchDetail";
import PlantationBatchDashboard from "./pages/PlantationBatchDashboard";


function ProtectedRoute() {
  const { loading, user, owner } = useAuth();
  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" replace />;
  if (!owner) return <div className="auth-layout"><section className="auth-form-area"><h1>Owner web portal</h1><p>Your caretaker account is for the GourDian Android app. Ask the owner for mobile access instructions.</p><ExitSession /></section></div>;
  return <Outlet />;
}
function ExitSession() {
  const auth = useAuth();
  return <button className="button" onClick={() => auth.logout().catch(() => {})}>Log out</button>;
}
function OwnerRoute() {
  const { owner } = useAuth();
  return owner ? <Outlet /> : <Navigate to="/" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<AuthPage />} />
      <Route path="/register" element={<SignUp />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route index element={<OwnerDashboard />} />
          <Route path="profile" element={<Profile />} />
          <Route element={<OwnerRoute />}>
            <Route
              path="caretakers-plantations"
              element={<CaretakersPlantations />}
            />
            <Route path="records" element={<PlantationRecords />} />
          </Route>
          <Route path="plantations" element={<Plantations />} />
          <Route path="plantations/:id" element={<PlantationDetail />} />
          <Route path="planting-batches/dashboard" element={<PlantationBatchDashboard />} />
          <Route path="planting-batches" element={<PlantationBatches />} />
          <Route path="planting-batches/:batchId" element={<PlantationBatchDetail />}/>
          <Route path="classifications" element={<Classifications />} />
          <Route
            path="observations"
            element={<Records key="observations" kind="observations" />}
          />
          <Route
            path="activities"
            element={<Records key="activities" kind="activities" />}
          />
          <Route
            path="harvests"
            element={<Records key="harvests" kind="harvests" />}
          />
          <Route path="advisor" element={<Advisor />} />
          <Route path="guidance" element={<Guidance />} />
          <Route path="accounts" element={<Accounts />} />
          <Route
            path="*"
            element={
              <Empty title="This page isn’t in your workspace">
                Use the navigation to return to a farm module.
              </Empty>
            }
          />
        </Route>
      </Route>
    </Routes>
  );
}
