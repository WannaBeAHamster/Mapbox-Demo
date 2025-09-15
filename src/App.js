import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navigation from './components/Navigation';
import Home from './pages/Home';
import About from './pages/About';
import Camera from './pages/Camera';
import VectorTileDemo from './pages/VectorTileDemo';
import DrawModesDemo from './pages/DrawModesDemo';
import TurfDemo from './pages/TurfDemo';
import ClusteringDemo from './pages/ClusteringDemo';

function App() {
  return (
    <Router>
      <div style={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
        <Navigation />
        <main style={{ flex: 1 }}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/camera" element={<Camera />} />
            <Route path="/vector-tile-demo" element={<VectorTileDemo />} />
            <Route path="/draw-modes-demo" element={<DrawModesDemo />} />
            <Route path="/turf-demo" element={<TurfDemo />} />
            <Route path="/clustering-demo" element={<ClusteringDemo />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
