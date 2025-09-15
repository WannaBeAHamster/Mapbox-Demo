import React from 'react';
import { Link, useLocation } from 'react-router-dom';

function Navigation() {
  const location = useLocation();
  
  const isActive = (path) => {
    return location.pathname === path;
  };
  
  const navStyle = {
    background: '#333',
    padding: '15px 20px',
    color: 'white',
  };
  
  const linkStyle = {
    color: 'white',
    textDecoration: 'none',
    marginRight: '20px',
    padding: '8px 16px',
    borderRadius: '4px',
    transition: 'background-color 0.3s',
  };
  
  const activeLinkStyle = {
    ...linkStyle,
    backgroundColor: '#007cba',
  };
  
  return (
    <nav style={navStyle}>
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <h2 style={{ margin: '0', marginRight: '30px' }}>Mapbox Demo</h2>
        
        <Link 
          to="/" 
          style={isActive('/') ? activeLinkStyle : linkStyle}
        >
          地图绘制
        </Link>
        
        <Link 
          to="/about" 
          style={isActive('/about') ? activeLinkStyle : linkStyle}
        >
          图层切换示例
        </Link>
        
        <Link 
          to="/camera" 
          style={isActive('/camera') ? activeLinkStyle : linkStyle}
        >
          Camera 控制
        </Link>
        
        <Link 
          to="/vector-tile-demo" 
          style={isActive('/vector-tile-demo') ? activeLinkStyle : linkStyle}
        >
          矢量瓦片演示
        </Link>

        <Link 
          to="/draw-modes-demo" 
          style={isActive('/draw-modes-demo') ? activeLinkStyle : linkStyle}
        >
          绘制模式演示
        </Link>
        
        <Link 
          to="/turf-demo" 
          style={isActive('/turf-demo') ? activeLinkStyle : linkStyle}
        >
          插值演示
        </Link>
        
        <Link 
          to="/clustering-demo" 
          style={isActive('/clustering-demo') ? activeLinkStyle : linkStyle}
        >
          聚类分析
        </Link>
      </div>
    </nav>
  );
}

export default Navigation;
