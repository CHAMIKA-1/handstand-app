import { Routes, Route, Navigate } from 'react-router-dom';
import { AppShell } from './features/navigation/AppShell';
import { WorkoutScreen } from './features/workout/WorkoutScreen';
import { RoadmapScreen } from './features/roadmap/RoadmapScreen';
import { HealthScreen } from './features/health/HealthScreen';
import { ProfileScreen } from './features/profile/ProfileScreen';
import { LoginScreen } from './features/auth/LoginScreen';

export function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/" element={<WorkoutScreen />} />
        <Route path="/roadmap" element={<RoadmapScreen />} />
        <Route path="/health" element={<HealthScreen />} />
        <Route path="/profile" element={<ProfileScreen />} />
        <Route path="/login" element={<LoginScreen />} />
        {/* Redirect unknown routes back to Workout tab */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export default App;
