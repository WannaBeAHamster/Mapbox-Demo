import React, { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import MapboxDraw from '@mapbox/mapbox-gl-draw';
import 'mapbox-gl/dist/mapbox-gl.css';
import '@mapbox/mapbox-gl-draw/dist/mapbox-gl-draw.css';
import StaticMode from '@mapbox/mapbox-gl-draw-static-mode';

// 设置 Mapbox 访问令牌
mapboxgl.accessToken = 'pk.eyJ1IjoiY2hjbmF2LXJkIiwiYSI6ImNtOHpkOWlhNzAzYWgya3FtZzUyOW50MXUifQ.xU6Axbt4nW6VwwbGG2W63A';

const DrawModesDemo = () => {
  const mapContainer = useRef(null);
  const map = useRef(null);
  const draw = useRef(null);
  const [currentMode, setCurrentMode] = useState('simple_select');
  const [modeInfo, setModeInfo] = useState('');

  // 定义所有可用的绘制模式
  const drawModes = [
    {
      id: 'simple_select',
      name: '简单选择模式',
      description: '选择、移动、删除已绘制的图形',
      icon: '👆'
    },
    {
      id: 'direct_select',
      name: '直接选择模式',
      description: '选择、编辑图形的顶点和边',
      icon: '✏️'
    },
    {
      id: 'draw_point',
      name: '绘制点',
      description: '点击地图添加点',
      icon: '📍'
    },
    {
      id: 'draw_line_string',
      name: '绘制线',
      description: '点击地图绘制线段',
      icon: '📏'
    },
    {
      id: 'draw_polygon',
      name: '绘制多边形',
      description: '点击地图绘制多边形',
      icon: '🔷'
    },
    {
        id: 'static',
        name: '静态模式',
        description: '静态模式',
        icon: '✊'
      },
  ];

  useEffect(() => {
    if (map.current) return; // 初始化地图

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/streets-v12',
      center: [116.4074, 39.9042], // 北京
      zoom: 14
    });

    // 添加绘制工具
    draw.current = new MapboxDraw({
      displayControlsDefault: false, // 隐藏默认控件
      controls: {
        point: true,
        line_string: true,
        polygon: true,
        trash: true
      },
      modes: {
        ...MapboxDraw.modes,   // 保留原有模式
        static: StaticMode     // 注册自定义 static 模式
      }
    });

    map.current.addControl(draw.current);

    // 添加导航控件
    map.current.addControl(new mapboxgl.NavigationControl());

    // 添加比例尺
    map.current.addControl(new mapboxgl.ScaleControl({
      maxWidth: 80,
      unit: 'metric'
    }));

    // 监听绘制事件
    map.current.on('draw.create', (e) => {
      console.log('绘制完成:', e);
      updateModeInfo();
    });

    map.current.on('draw.update', (e) => {
      console.log('绘制更新:', e);
      updateModeInfo();
    });

    map.current.on('draw.delete', (e) => {
      console.log('绘制删除:', e);
      updateModeInfo();
    });

    map.current.on('draw.selectionchange', (e) => {
      console.log('选择变化:', e);
      updateModeInfo();
    });

    map.current.on('draw.modechange', (e) => {
      console.log('模式变化:', e);
      setCurrentMode(e.mode);
      updateModeInfo();
    });

    // 初始化模式信息
    updateModeInfo();

  }, []);

  const updateModeInfo = () => {
    if (!draw.current) return;

    const currentModeObj = drawModes.find(mode => mode.id === currentMode);
    const allFeatures = draw.current.getAll();
    const selectedFeatures = draw.current.getSelected();

    let info = `🎯 当前模式: ${currentModeObj?.name || currentMode}\n\n`;
    info += `📝 模式说明: ${currentModeObj?.description || '未知模式'}\n\n`;
    info += `📊 统计信息:\n`;
    info += `- 总特征数: ${allFeatures.features.length}\n`;
    info += `- 选中特征数: ${selectedFeatures.features.length}\n`;
    info += `- 点特征: ${allFeatures.features.filter(f => f.geometry.type === 'Point').length}\n`;
    info += `- 线特征: ${allFeatures.features.filter(f => f.geometry.type === 'LineString').length}\n`;
    info += `- 多边形特征: ${allFeatures.features.filter(f => f.geometry.type === 'Polygon').length}\n\n`;

    if (selectedFeatures.features.length > 0) {
      info += `🎯 选中的特征:\n`;
      selectedFeatures.features.forEach((feature, index) => {
        info += `${index + 1}. ID: ${feature.id}, 类型: ${feature.geometry.type}\n`;
      });
    }

    setModeInfo(info);
  };

  const changeMode = (modeId) => {
    if (!draw.current) return;

    try {
      // 对于 direct_select 模式，需要先检查是否有选中的特征
      if (modeId === 'direct_select') {
        const selectedFeatures = draw.current.getSelected();
        console.log('selectedFeatures', selectedFeatures.features[0].id);
        if (selectedFeatures.features.length === 0) {
          alert('请先选择一个图形，然后再进入直接选择模式');
          return;
        }
        draw.current.changeMode('direct_select', {
          featureId: selectedFeatures.features[0].id
        });
      }else{
        draw.current.changeMode(modeId);
      }

      setCurrentMode(modeId);
    } catch (error) {
      console.error('切换模式失败:', error);
      alert(`切换模式失败: ${error.message}`);
    }
  };

  const clearAll = () => {
    if (draw.current) {
      draw.current.deleteAll();
    }
    updateModeInfo();
  };

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      <div style={{ 
        padding: '10px', 
        backgroundColor: '#f0f0f0', 
        borderBottom: '1px solid #ccc',
        display: 'flex',
        gap: '10px',
        flexWrap: 'wrap',
        alignItems: 'center'
      }}>
        <span style={{ fontWeight: 'bold', marginRight: '10px' }}>绘制模式:</span>
        {drawModes.map(mode => (
          <button
            key={mode.id}
            onClick={() => changeMode(mode.id)}
            style={{
              ...buttonStyle,
              backgroundColor: currentMode === mode.id ? '#28a745' : '#007bff',
              display: 'flex',
              alignItems: 'center',
              gap: '5px'
            }}
          >
            {mode.icon} {mode.name}
          </button>
        ))}
      </div>

      <div style={{ 
        padding: '10px', 
        backgroundColor: '#e9ecef', 
        borderBottom: '1px solid #ccc',
        display: 'flex',
        gap: '10px',
        flexWrap: 'wrap'
      }}>
        <button onClick={clearAll} style={buttonStyle}>
          🗑️ 清除所有
        </button>
        <button onClick={updateModeInfo} style={buttonStyle}>
          🔄 刷新信息
        </button>
      </div>

      <div style={{ flex: 1, display: 'flex' }}>
        <div ref={mapContainer} style={{ flex: 2, height: '100%' }} />
      </div>
    </div>
  );
};

const buttonStyle = {
  padding: '8px 12px',
  backgroundColor: '#007bff',
  color: 'white',
  border: 'none',
  borderRadius: '4px',
  cursor: 'pointer',
  fontSize: '14px',
  transition: 'background-color 0.3s'
};

export default DrawModesDemo; 