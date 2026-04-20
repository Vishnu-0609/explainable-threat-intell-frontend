import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Overview from './pages/Overview';
import IOCAnalysis from './pages/IOCAnalysis';
import Alerts from './pages/Alerts';
import MITREAttack from './pages/MITREAttack';
import DataSources from './pages/DataSources';
import InfraPivot from './pages/InfraPivot';
import GeoMap from './pages/GeoMap';

function App() {
  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<Overview />} />
          <Route path="/analyze" element={<IOCAnalysis />} />
          <Route path="/alerts" element={<Alerts />} />
          <Route path="/mitre" element={<MITREAttack />} />
          <Route path="/sources" element={<DataSources />} />
          <Route path="/pivot" element={<InfraPivot />} />
          <Route path="/geomap" element={<GeoMap />} />
        </Routes>
      </Layout>
    </Router>
  );
}

export default App;
