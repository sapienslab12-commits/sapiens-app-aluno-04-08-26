import "./App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "sonner";
import { AuthProvider } from "./lib/auth";
import Landing from "./pages/Landing";
import Dashboard from "./pages/Dashboard";
import ExamSelect from "./pages/ExamSelect";
import AnswerInput from "./pages/AnswerInput";
import Diagnostic from "./pages/Diagnostic";
import StudyPlan from "./pages/StudyPlan";
import LearningMap from "./pages/LearningMap";
import History from "./pages/History";
import Trash from "./pages/Trash";
import Admin from "./pages/Admin";
import AdminDashboard from "./pages/AdminDashboard";
import AdminUsers from "./pages/AdminUsers";
import AdminFeed from "./pages/AdminFeed";
import AdminAnnotations from "./pages/AdminAnnotations";
import StudentHistory from "./pages/StudentHistory";
import CognitiveProfile from "./pages/CognitiveProfile";
import Feed from "./pages/Feed";
import Practice from "./pages/Practice";
import AdminBehavior from "./pages/AdminBehavior";

function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/exams" element={<ExamSelect />} />
      <Route path="/exam/:examId" element={<AnswerInput />} />
      <Route path="/analysis/:analysisId" element={<Diagnostic />} />
      <Route path="/plan/:analysisId" element={<StudyPlan />} />
      <Route path="/map/:analysisId" element={<LearningMap />} />
      <Route path="/history" element={<History />} />
      <Route path="/trash" element={<Trash />} />
      <Route path="/admin" element={<AdminDashboard />} />
      <Route path="/admin/answer-keys" element={<Admin />} />
      <Route path="/admin/feed" element={<AdminFeed />} />
      <Route path="/admin/annotations" element={<AdminAnnotations />} />
      <Route path="/admin/users" element={<AdminUsers />} />
      <Route path="/admin/history" element={<StudentHistory />} />
      <Route path="/cognitive-profile" element={<CognitiveProfile />} />
      <Route path="/feed" element={<Feed />} />
      <Route path="/questoes" element={<Practice />} />
      <Route path="/admin/behavior" element={<AdminBehavior />} />
      <Route path="*" element={<Landing />} />
    </Routes>
  );
}

export default function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <AuthProvider>
          <AppRouter />
          <Toaster position="top-center" richColors closeButton />
        </AuthProvider>
      </BrowserRouter>
    </div>
  );
}
