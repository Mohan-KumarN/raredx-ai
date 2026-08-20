import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import NewCase from "./pages/NewCase";
import Analysis from "./pages/Analysis";
import Review from "./pages/Review";
import CaseHistory from "./pages/CaseHistory";
import Analytics from "./pages/Analytics";
import KnowledgeBase from "./pages/KnowledgeBase";
import AgentsPage from "./pages/AgentsPage";
import Support from "./pages/Support";
import Settings from "./pages/Settings";

function Protected({ children }) {
  const token = localStorage.getItem("token");
  if (!token) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <Toaster position="top-right" toastOptions={{ style: { background: "white", color: "#0f172a", border: "1px solid #e2e8f0", fontFamily: "Inter, sans-serif", fontSize: "13px", boxShadow: "0 4px 6px rgba(0,0,0,0.07)" } }} />
      <Routes>
        <Route path="/login"    element={<Login />} />
        <Route path="/dashboard" element={<Protected><Dashboard /></Protected>} />
        <Route path="/new-case" element={<Protected><NewCase /></Protected>} />
        <Route path="/analysis" element={<Protected><Analysis /></Protected>} />
        <Route path="/review" element={<Protected><Review /></Protected>} />
        <Route path="/history" element={<Protected><CaseHistory /></Protected>} />
        <Route path="/analytics" element={<Protected><Analytics /></Protected>} />
        <Route path="/kb" element={<Protected><KnowledgeBase /></Protected>} />
        <Route path="/agents" element={<Protected><AgentsPage /></Protected>} />
        <Route path="/support" element={<Protected><Support /></Protected>} />
        <Route path="/settings" element={<Protected><Settings /></Protected>} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

