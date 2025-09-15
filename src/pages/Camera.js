import React, { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';

// 设置 Mapbox access token
mapboxgl.accessToken = 'pk.eyJ1IjoiY2hjbmF2LXJkIiwiYSI6ImNtOHpkOWlhNzAzYWgya3FtZzUyOW50MXUifQ.xU6Axbt4nW6VwwbGG2W63A';

function Camera() {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  
  // Camera 控制状态
  const [bearing, setBearing] = useState(0);        // 旋转角度
  const [pitch, setPitch] = useState(0);            // 倾斜角度
  const [zoom, setZoom] = useState(12);             // 缩放级别
  const [center, setCenter] = useState([121.4737, 31.2304]); // 中心坐标

  // 预设位置
  const presetLocations = [
    { name: '上海外滩', center: [121.4904, 31.2362], zoom: 16, bearing: 0, pitch: 0 },
    { name: '东方明珠', center: [121.4954, 31.2397], zoom: 18, bearing: 45, pitch: 30 },
    { name: '陆家嘴', center: [121.5014, 31.2397], zoom: 17, bearing: 90, pitch: 45 },
    { name: '人民广场', center: [121.4758, 31.2337], zoom: 16, bearing: 180, pitch: 60 },
    { name: '豫园', center: [121.4923, 31.2271], zoom: 17, bearing: 270, pitch: 75 }
  ];

  useEffect(() => {
    if (!mapContainerRef.current) return;

    // 创建地图实例
    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: 'mapbox://styles/mapbox/streets-v12',
      center: center,
      zoom: zoom,
      bearing: bearing,
      pitch: pitch,
      projection: 'mercator'
    });

    mapRef.current = map;

    // 地图加载完成后添加一些标记点
    map.on('load', () => {
      // 为每个预设位置添加标记
      presetLocations.forEach((location, index) => {
        // 创建标记元素
        const el = document.createElement('div');
        el.className = 'marker';
        el.style.width = '20px';
        el.style.height = '20px';
        el.style.borderRadius = '50%';
        el.style.backgroundColor = `hsl(${index * 72}, 70%, 50%)`;
        el.style.border = '2px solid white';
        el.style.cursor = 'pointer';
        el.title = location.name;

        // 添加标记到地图
        new mapboxgl.Marker(el)
          .setLngLat(location.center)
          .addTo(map);

        // 点击标记时飞向该位置
        el.addEventListener('click', () => {
          flyToLocation(location);
        });
      });
    });

    // 监听地图移动事件，更新状态
    map.on('move', () => {
      if (!isUpdating) {
        setCenter(map.getCenter().toArray());
        setZoom(map.getZoom());
        setBearing(map.getBearing());
        setPitch(map.getPitch());
      }
    });

    // 清理函数
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
      }
    };
  }, []);

  // 使用 jumpTo 方法 - 瞬间跳转
  const jumpToLocation = (location) => {
    if (!mapRef.current) return;
    
    mapRef.current.jumpTo({
      center: location.center,
      zoom: location.zoom,
      bearing: location.bearing,
      pitch: location.pitch
    });
  };

  // 使用 easeTo 方法 - 平滑过渡
  const easeToLocation = (location) => {
    if (!mapRef.current) return;
    
    // 获取当前位置
    const currentCenter = mapRef.current.getCenter();
    
    // 使用 easeTo 进行直线平滑过渡
    mapRef.current.easeTo({
      center: location.center,
      zoom: location.zoom,
      bearing: location.bearing,
      pitch: location.pitch,
      duration: 2000, // 2秒过渡
      easing: (t) => {
        // 使用 easeInOutCubic 缓动函数，让动画更自然
        return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      }
    });
    
    // 显示直线路径
    addDirectPath([currentCenter.lng, currentCenter.lat], location.center);
  };

  // 添加直线路径可视化
  const addDirectPath = (start, end) => {
    if (!mapRef.current) return;
    
    // 创建直线路径的 GeoJSON
    const directPath = {
      type: 'Feature',
      geometry: {
        type: 'LineString',
        coordinates: [start, end]
      },
      properties: {
        color: '#4ecdc4',
        width: 2
      }
    };
    
    // 添加直线路径源
    if (mapRef.current.getSource('direct-path')) {
      mapRef.current.removeLayer('direct-path-layer');
      mapRef.current.removeSource('direct-path');
    }
    
    mapRef.current.addSource('direct-path', {
      type: 'geojson',
      data: {
        type: 'FeatureCollection',
        features: [directPath]
      }
    });
    
    // 添加直线路径图层
    mapRef.current.addLayer({
      id: 'direct-path-layer',
      type: 'line',
      source: 'direct-path',
      paint: {
        'line-color': '#4ecdc4',
        'line-width': 2,
        'line-opacity': 0.6
      }
    });
    
    // 2秒后移除直线路径
    setTimeout(() => {
      if (mapRef.current.getLayer('direct-path-layer')) {
        mapRef.current.removeLayer('direct-path-layer');
      }
      if (mapRef.current.getSource('direct-path')) {
        mapRef.current.removeSource('direct-path');
      }
    }, 4000);
  };

  // 使用 flyTo 方法 - 飞行动画
  const flyToLocation = (location) => {
    if (!mapRef.current) return;
    
    // 获取当前位置
    const currentCenter = mapRef.current.getCenter();
    const currentZoom = mapRef.current.getZoom();
    const currentBearing = mapRef.current.getBearing();
    const currentPitch = mapRef.current.getPitch();
    
    // 计算飞行路径的中间点（创建一个弧线路径）
    const midLng = (currentCenter.lng + location.center[0]) / 2;
    const midLat = (currentCenter.lat + location.center[1]) / 2;
    const midZoom = Math.max(currentZoom, location.zoom) + 3; // 中间点放大更多
    const midBearing = (currentBearing + location.bearing) / 2;
    const midPitch = Math.max(currentPitch, location.pitch) + 30; // 中间点倾斜更大
    
    // 添加飞行路径可视化
    addFlightPath([currentCenter.lng, currentCenter.lat], [midLng, midLat], location.center);
    
    // 先飞到中间点（高空俯瞰）
    mapRef.current.flyTo({
      center: [midLng, midLat],
      zoom: midZoom,
      bearing: midBearing,
      pitch: midPitch,
      duration: 2500,
      curve: 2.5,    // 更大的曲线
      speed: 1.8     // 更快的速度
    });
    
    // 然后飞到目标点
    setTimeout(() => {
      mapRef.current.flyTo({
        center: location.center,
        zoom: location.zoom,
        bearing: location.bearing,
        pitch: location.pitch,
        duration: 2500,
        curve: 2.0,
        speed: 1.5
      });
    }, 2500);
  };

  // 添加飞行路径可视化
  const addFlightPath = (start, mid, end) => {
    if (!mapRef.current) return;
    
    // 创建飞行路径的 GeoJSON
    const flightPath = {
      type: 'Feature',
      geometry: {
        type: 'LineString',
        coordinates: [start, mid, end]
      },
      properties: {
        color: '#ff6b6b',
        width: 3
      }
    };
    
    // 添加飞行路径源
    if (mapRef.current.getSource('flight-path')) {
      mapRef.current.removeLayer('flight-path-layer');
      mapRef.current.removeSource('flight-path');
    }
    
    mapRef.current.addSource('flight-path', {
      type: 'geojson',
      data: {
        type: 'FeatureCollection',
        features: [flightPath]
      }
    });
    
    // 添加飞行路径图层
    mapRef.current.addLayer({
      id: 'flight-path-layer',
      type: 'line',
      source: 'flight-path',
      paint: {
        'line-color': '#ff6b6b',
        'line-width': 3,
        'line-dasharray': [2, 2],
        'line-opacity': 0.8
      }
    });
    
    // 3秒后移除飞行路径
    setTimeout(() => {
      if (mapRef.current.getLayer('flight-path-layer')) {
        mapRef.current.removeLayer('flight-path-layer');
      }
      if (mapRef.current.getSource('flight-path')) {
        mapRef.current.removeSource('flight-path');
      }
    }, 8000);
  };

  // 手动控制 camera 参数
  const [isUpdating, setIsUpdating] = useState(false);
  
  const updateCamera = (type, value) => {
    if (!mapRef.current || isUpdating) return;

    setIsUpdating(true);
    
    switch (type) {
      case 'bearing':
        mapRef.current.easeTo({ bearing: value, duration: 1000 });
        break;
      case 'pitch':
        mapRef.current.easeTo({ pitch: value, duration: 1000 });
        break;
      case 'zoom':
        mapRef.current.easeTo({ zoom: value, duration: 1000 });
        break;
      default:
        break;
    }
    
    // 1秒后重置标志，允许地图事件更新状态
    setTimeout(() => setIsUpdating(false), 1000);
  };

  // 重置 camera 到默认状态
  const resetCamera = () => {
    if (!mapRef.current) return;
    
    mapRef.current.easeTo({
      center: [121.4737, 31.2304],
      zoom: 12,
      bearing: 0,
      pitch: 0,
      duration: 2000
    });
  };

  // 创建旋转动画
  const startRotation = () => {
    if (!mapRef.current) return;
    
    let currentBearing = mapRef.current.getBearing();
    const animate = () => {
      currentBearing += 1;
      mapRef.current.easeTo({ bearing: currentBearing, duration: 50 });
      if (currentBearing < 360) {
        requestAnimationFrame(animate);
      }
    };
    animate();
  };

  // 创建倾斜动画
  const startPitchAnimation = () => {
    if (!mapRef.current) return;
    
    let currentPitch = 0;
    let increasing = true;
    const animate = () => {
      if (increasing) {
        currentPitch += 2;
        if (currentPitch >= 60) increasing = false;
      } else {
        currentPitch -= 2;
        if (currentPitch <= 0) increasing = true;
      }
      
      mapRef.current.easeTo({ pitch: currentPitch, duration: 100 });
      requestAnimationFrame(animate);
    };
    animate();
  };

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* 页面标题 */}
      <div style={{ 
        padding: '20px', 
        background: 'white', 
        borderBottom: '1px solid #eee',
        zIndex: 1000
      }}>
        <h1 style={{ margin: '0 0 10px 0', color: '#333' }}>Mapbox Camera 控制演示</h1>
        <p style={{ margin: '0', color: '#666' }}>
          体验 Mapbox 的 camera 控制功能：旋转、倾斜、跳转、平滑过渡、飞行动画
        </p>
        <div style={{ 
          marginTop: '10px', 
          padding: '10px', 
          background: '#f8f9fa', 
          borderRadius: '6px',
          fontSize: '13px',
          color: '#666'
        }}>
          <strong>三种移动方法区别：</strong>
          <span style={{ marginLeft: '10px' }}>
            <span style={{ color: '#dc3545' }}>● 跳转</span> - 瞬间到达，无动画
          </span>
          <span style={{ marginLeft: '10px' }}>
            <span style={{ color: '#4ecdc4' }}>● 平滑</span> - 直线路径，自然缓动
          </span>
          <span style={{ marginLeft: '10px' }}>
            <span style={{ color: '#ff6b6b' }}>● 飞行</span> - 弧线路径，先飞高再降落
          </span>
        </div>
      </div>

      {/* 控制面板 */}
      <div style={{
        padding: '15px 20px',
        background: '#f8f9fa',
        borderBottom: '1px solid #eee',
        zIndex: 1000
      }}>
        <style>
          {`
            /* 旋转角度滑动条 - 蓝色主题 */
            .bearing-slider::-webkit-slider-thumb {
              -webkit-appearance: none;
              appearance: none;
              width: 18px;
              height: 18px;
              border-radius: 50%;
              background: #ffffff;
              border: 2px solid #007cba;
              cursor: pointer;
              box-shadow: 0 2px 6px rgba(0,0,0,0.2);
              transition: all 0.2s ease;
            }
            
            .bearing-slider::-webkit-slider-thumb:hover {
              transform: scale(1.1);
              box-shadow: 0 4px 12px rgba(0,0,0,0.3);
            }
            
            .bearing-slider::-moz-range-thumb {
              width: 18px;
              height: 18px;
              border-radius: 50%;
              background: #ffffff;
              border: 2px solid #007cba;
              cursor: pointer;
              box-shadow: 0 2px 6px rgba(0,0,0,0.2);
              transition: all 0.2s ease;
            }
            
            /* 倾斜角度滑动条 - 绿色主题 */
            .pitch-slider::-webkit-slider-thumb {
              -webkit-appearance: none;
              appearance: none;
              width: 18px;
              height: 18px;
              border-radius: 50%;
              background: #ffffff;
              border: 2px solid #28a745;
              cursor: pointer;
              box-shadow: 0 2px 6px rgba(0,0,0,0.2);
              transition: all 0.2s ease;
            }
            
            .pitch-slider::-webkit-slider-thumb:hover {
              transform: scale(1.1);
              box-shadow: 0 4px 12px rgba(0,0,0,0.3);
            }
            
            .pitch-slider::-moz-range-thumb {
              width: 18px;
              height: 18px;
              border-radius: 50%;
              background: #ffffff;
              border: 2px solid #28a745;
              cursor: pointer;
              box-shadow: 0 2px 6px rgba(0,0,0,0.2);
              transition: all 0.2s ease;
            }
            
            /* 缩放级别滑动条 - 黄色主题 */
            .zoom-slider::-webkit-slider-thumb {
              -webkit-appearance: none;
              appearance: none;
              width: 18px;
              height: 18px;
              border-radius: 50%;
              background: #ffffff;
              border: 2px solid #ffc107;
              cursor: pointer;
              box-shadow: 0 2px 6px rgba(0,0,0,0.2);
              transition: all 0.2s ease;
            }
            
            .zoom-slider::-webkit-slider-thumb:hover {
              transform: scale(1.1);
              box-shadow: 0 4px 12px rgba(0,0,0,0.3);
            }
            
            .zoom-slider::-moz-range-thumb {
              width: 18px;
              height: 18px;
              border-radius: 50%;
              background: #ffffff;
              border: 2px solid #ffc107;
              cursor: pointer;
              box-shadow: 0 2px 6px rgba(0,0,0,0.2);
              transition: all 0.2s ease;
            }
            
            /* 通用轨道样式 */
            input[type="range"]::-webkit-slider-track {
              -webkit-appearance: none;
              appearance: none;
              height: 6px;
              border-radius: 3px;
              cursor: pointer;
            }
            
            input[type="range"]::-moz-range-track {
              height: 6px;
              border-radius: 3px;
              cursor: pointer;
            }
            
            /* 滑动条悬停效果 */
            input[type="range"]:hover {
              transform: scale(1.02);
              transition: transform 0.2s ease;
            }
          `}
        </style>
        <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', alignItems: 'center' }}>
          {/* Camera 参数控制 */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <label style={{ fontSize: '14px', fontWeight: '500' }}>旋转角度:</label>
            <input
              type="range"
              min="0"
              max="360"
              value={bearing}
              onChange={(e) => {
                const value = parseInt(e.target.value);
                setBearing(value);
                updateCamera('bearing', value);
              }}
              onInput={(e) => {
                const value = parseInt(e.target.value);
                setBearing(value);
              }}
              style={{
                width: '120px',
                height: '6px',
                borderRadius: '3px',
                background: `linear-gradient(to right, #007cba 0%, #007cba ${(bearing / 360) * 100}%, #e9ecef ${(bearing / 360) * 100}%, #e9ecef 100%)`,
                outline: 'none',
                cursor: 'pointer',
                WebkitAppearance: 'none',
                MozAppearance: 'none',
                '--thumb-color': '#007cba'
              }}
              className="bearing-slider"
            />
            <span style={{ 
              minWidth: '45px', 
              fontSize: '13px', 
              fontWeight: '500',
              color: '#007cba',
              background: '#f8f9fa',
              padding: '4px 8px',
              borderRadius: '4px',
              border: '1px solid #dee2e6'
            }}>
              {bearing}°
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <label style={{ fontSize: '14px', fontWeight: '500' }}>倾斜角度:</label>
            <input
              type="range"
              min="0"
              max="85"
              value={pitch}
              onChange={(e) => {
                const value = parseInt(e.target.value);
                setPitch(value);
                updateCamera('pitch', value);
              }}
              onInput={(e) => {
                const value = parseInt(e.target.value);
                setPitch(value);
              }}
              style={{
                width: '120px',
                height: '6px',
                borderRadius: '3px',
                background: `linear-gradient(to right, #28a745 0%, #28a745 ${(pitch / 85) * 100}%, #e9ecef ${(pitch / 85) * 100}%, #e9ecef 100%)`,
                outline: 'none',
                cursor: 'pointer',
                WebkitAppearance: 'none',
                MozAppearance: 'none',
                '--thumb-color': '#28a745'
              }}
              className="pitch-slider"
            />
            <span style={{ 
              minWidth: '45px', 
              fontSize: '13px', 
              fontWeight: '500',
              color: '#28a745',
              background: '#f8f9fa',
              padding: '4px 8px',
              borderRadius: '4px',
              border: '1px solid #dee2e6'
            }}>
              {pitch}°
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <label style={{ fontSize: '14px', fontWeight: '500' }}>缩放级别:</label>
            <input
              type="range"
              min="10"
              max="20"
              step="0.1"
              value={zoom}
              onChange={(e) => {
                const value = parseFloat(e.target.value);
                setZoom(value);
                updateCamera('zoom', value);
              }}
              onInput={(e) => {
                const value = parseFloat(e.target.value);
                setZoom(value);
              }}
              style={{
                width: '120px',
                height: '6px',
                borderRadius: '3px',
                background: `linear-gradient(to right, #ffc107 0%, #ffc107 ${((zoom - 10) / 10) * 100}%, #e9ecef ${((zoom - 10) / 10) * 100}%, #e9ecef 100%)`,
                outline: 'none',
                cursor: 'pointer',
                WebkitAppearance: 'none',
                MozAppearance: 'none',
                '--thumb-color': '#ffc107'
              }}
              className="zoom-slider"
            />
            <span style={{ 
              minWidth: '45px', 
              fontSize: '13px', 
              fontWeight: '500',
              color: '#ffc107',
              background: '#f8f9fa',
              padding: '4px 8px',
              borderRadius: '4px',
              border: '1px solid #dee2e6'
            }}>
              {zoom.toFixed(1)}
            </span>
          </div>
        </div>

        {/* 动画控制按钮 */}
        <div style={{ display: 'flex', gap: '10px', marginTop: '15px', flexWrap: 'wrap' }}>
          <button
            onClick={startRotation}
            style={{
              padding: '8px 16px',
              border: 'none',
              borderRadius: '6px',
              background: '#007cba',
              color: 'white',
              cursor: 'pointer',
              fontSize: '14px'
            }}
          >
            开始旋转
          </button>
          <button
            onClick={startPitchAnimation}
            style={{
              padding: '8px 16px',
              border: 'none',
              borderRadius: '6px',
              background: '#28a745',
              color: 'white',
              cursor: 'pointer',
              fontSize: '14px'
            }}
          >
            倾斜动画
          </button>
          <button
            onClick={resetCamera}
            style={{
              padding: '8px 16px',
              border: 'none',
              borderRadius: '6px',
              background: '#6c757d',
              color: 'white',
              cursor: 'pointer',
              fontSize: '14px'
            }}
          >
            重置 Camera
          </button>
        </div>
      </div>

      {/* 地图容器 */}
      <div 
        ref={mapContainerRef} 
        style={{ 
          flex: 1, 
          width: '100%',
          position: 'relative'
        }}
      />

      {/* 预设位置面板 */}
      <div style={{
        position: 'absolute',
        top: '140px',
        right: '20px',
        background: 'white',
        padding: '15px',
        borderRadius: '8px',
        boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
        zIndex: 1000,
        maxWidth: '300px'
      }}>
        <h4 style={{ margin: '0 0 15px 0', color: '#333' }}>预设位置</h4>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {presetLocations.map((location, index) => (
            <div key={index} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                onClick={() => jumpToLocation(location)}
                style={{
                  padding: '6px 12px',
                  border: 'none',
                  borderRadius: '4px',
                  background: '#dc3545',
                  color: 'white',
                  cursor: 'pointer',
                  fontSize: '12px',
                  flex: 1
                }}
                title="瞬间跳转"
              >
                {location.name}
              </button>
                             <button
                 onClick={() => easeToLocation(location)}
                 style={{
                   padding: '6px 8px',
                   border: 'none',
                   borderRadius: '4px',
                   background: '#ffc107',
                   color: 'black',
                   cursor: 'pointer',
                   fontSize: '12px'
                 }}
                 title="直线平滑过渡，显示蓝色路径线"
               >
                 平滑
               </button>
               <button
                 onClick={() => flyToLocation(location)}
                 style={{
                   padding: '6px 8px',
                   border: 'none',
                   borderRadius: '4px',
                   background: '#17a2b8',
                   color: 'white',
                   cursor: 'pointer',
                   fontSize: '12px'
                 }}
                 title="弧线飞行路径，先飞高再降落，显示红色路径线"
               >
                 飞行
               </button>
            </div>
          ))}
        </div>
      </div>

      {/* 当前 Camera 状态 */}
      <div style={{
        position: 'absolute',
        bottom: '20px',
        right: '20px',
        background: 'white',
        padding: '15px',
        borderRadius: '8px',
        boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
        zIndex: 1000,
        maxWidth: '250px'
      }}>
        <h4 style={{ margin: '0 0 10px 0', color: '#333' }}>Camera 状态</h4>
        <div style={{ fontSize: '12px', color: '#666' }}>
          <div><strong>中心坐标:</strong> {center[0].toFixed(4)}, {center[1].toFixed(4)}</div>
          <div><strong>缩放级别:</strong> {zoom.toFixed(1)}</div>
          <div><strong>旋转角度:</strong> {bearing.toFixed(1)}°</div>
          <div><strong>倾斜角度:</strong> {pitch.toFixed(1)}°</div>
        </div>
      </div>
    </div>
  );
}

export default Camera; 