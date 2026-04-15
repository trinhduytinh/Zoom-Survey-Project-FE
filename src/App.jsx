import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import MeetingPage from './pages/MeetingPage';
import AdminPage from './pages/AdminPage';
import RecordingsHistory from './pages/Recordings/RecordingsHistory';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/meeting" element={<MeetingPage />} />
        <Route path="/recordings" element={<RecordingsHistory />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;

