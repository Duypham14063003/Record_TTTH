import { HashRouter as Router, Routes, Route } from 'react-router-dom';
import { LoginScreen } from './screens/LoginScreen';
import { RecorderHomeScreen } from './screens/RecorderHomeScreen';
import { MiniToolbar } from './screens/MiniToolbar';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<LoginScreen />} />
        <Route path="/home" element={<RecorderHomeScreen />} />
        <Route path="/mini-toolbar" element={<MiniToolbar />} />
      </Routes>
    </Router>
  );
}

export default App;
