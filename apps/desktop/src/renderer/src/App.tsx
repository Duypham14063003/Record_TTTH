import { useEffect } from 'react';
import { HashRouter as Router, Routes, Route } from 'react-router-dom';
import { LoginScreen } from './screens/LoginScreen';
import { RecorderHomeScreen } from './screens/RecorderHomeScreen';
import { MiniToolbar } from './screens/MiniToolbar';
import { RecordingsScreen } from './screens/RecordingsScreen';

function App() {
  useEffect(() => {
    if (!window.electronAPI?.debug?.onProtocolLog) {
      return;
    }

    return window.electronAPI.debug.onProtocolLog((payload) => {
      const prefix = `[protocol][${payload.timestamp}]`;
      if (payload.level === 'error') {
        console.error(prefix, payload.message);
      } else if (payload.level === 'warn') {
        console.warn(prefix, payload.message);
      } else {
        console.log(prefix, payload.message);
      }
    });
  }, []);

  return (
    <Router>
      <Routes>
        <Route path="/" element={<LoginScreen />} />
        <Route path="/home" element={<RecorderHomeScreen />} />
        <Route path="/recordings" element={<RecordingsScreen />} />
        <Route path="/mini-toolbar" element={<MiniToolbar />} />
      </Routes>
    </Router>
  );
}

export default App;
