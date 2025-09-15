import React, { useEffect, useMemo, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import * as turf from '@turf/turf';
import 'mapbox-gl/dist/mapbox-gl.css';
import MapboxDraw from '@mapbox/mapbox-gl-draw';

// 设置 Mapbox 访问令牌
mapboxgl.accessToken = 'pk.eyJ1IjoiY2hjbmF2LXJkIiwiYSI6ImNtOHpkOWlhNzAzYWgya3FtZzUyOW50MXUifQ.xU6Axbt4nW6VwwbGG2W63A';

const TurfDemo = () => {
  const mapContainer = useRef(null);
  const map = useRef(null);
  const [currentMethod, setCurrentMethod] = useState('interpolate');
  const [methodInfo, setMethodInfo] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const drawRef = useRef(null);

  // 定义所有可用的 Turf 方法
  const turfMethods = [
    {
      id: 'interpolate',
      name: '插值分析',
      description: '使用反距离权重插值生成网格点',
      icon: '🌐'
    },
    {
      id: 'isobands',
      name: '等值面',
      description: '生成等值面（填充区域）',
      icon: '🎨'
    },
    {
      id: 'isolines',
      name: '等值线',
      description: '生成等值线（轮廓线）',
      icon: '📈'
    },
    {
      id: 'planepoints',
      name: '平面点',
      description: '在平面上生成规则网格点',
      icon: '⚡'
    },
    {
      id: 'tin',
      name: '三角网',
      description: '生成不规则三角网（TIN）',
      icon: '🔺'
    }
  ];

  // 生成示例数据点
  const generateSamplePoints = () => {
    const points = [];
    const center = [116.4074, 39.9042]; // 北京中心
    const radius = 0.1; // 半径约10公里

    // 生成随机分布的数据点
    for (let i = 0; i < 20; i++) {
      const angle = Math.random() * 2 * Math.PI;
      const distance = Math.random() * radius;
      const x = center[0] + distance * Math.cos(angle);
      const y = center[1] + distance * Math.sin(angle);
      const value = Math.random() * 100; // 随机值 0-100

      points.push(turf.point([x, y], { 
        value: value,
        id: i,
        name: `点${i + 1}`
      }));
    }

    return turf.featureCollection(points);
  };

  const samplePoints = useMemo(() => generateSamplePoints(), []);


  useEffect(() => {
    if (map.current) return; // 初始化地图

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/streets-v12',
      center: [116.4074, 39.9042], // 北京
      zoom: 12
    });

   if(!drawRef.current) {
    const draw = new MapboxDraw();
    map.current.addControl(draw);
    drawRef.current = draw;
   }

    // 添加导航控件
    map.current.addControl(new mapboxgl.NavigationControl());

    // 添加比例尺
    map.current.addControl(new mapboxgl.ScaleControl({
      maxWidth: 80,
      unit: 'metric'
    }));

    // 初始化
    updateMethodInfo('interpolate');

  }, []);

  // 修复：updateMethodInfo 现在接受 methodId 参数
  const updateMethodInfo = (methodId = currentMethod) => {
    const currentMethodObj = turfMethods.find(method => method.id === methodId);
    let info = `🎯 当前方法: ${currentMethodObj?.name || methodId}\n\n`;
    info += `📝 方法说明: ${currentMethodObj?.description || '未知方法'}\n\n`;
    info += `🔧 操作说明:\n`;
    
    switch (methodId) {
      case 'interpolate':
        info += `- 使用反距离权重插值算法\n`;
        info += `- 基于已知点生成连续表面\n`;
        info += `- 适用于温度、降雨量等连续数据\n`;
        break;
      case 'isobands':
        info += `- 生成等值面（填充区域）\n`;
        info += `- 用不同颜色表示不同数值范围\n`;
        info += `- 适用于地形、污染浓度等分析\n`;
        break;
      case 'isolines':
        info += `- 生成等值线（轮廓线）\n`;
        info += `- 连接相同数值的点\n`;
        info += `- 适用于等高线、等温线等\n`;
        break;
      case 'planepoints':
        info += `- 在平面上生成规则网格点\n`;
        info += `- 用于创建均匀分布的采样点\n`;
        info += `- 适用于插值前的网格生成\n`;
        break;
      case 'tin':
        info += `- 生成不规则三角网（TIN）\n`;
        info += `- 基于点集构建三角网格\n`;
        info += `- 适用于地形建模、3D可视化\n`;
        break;
    }

    setMethodInfo(info);
  };

  const runAnalysis = async () => {
    if (!map.current) return;

    setIsLoading(true);
    
    try {
      // 清除之前的图层
      clearLayers();
      
      // 添加原始数据点
      addSourceAndLayer('sample-points', samplePoints, 'circle', {
        'circle-radius': 6,
        'circle-color': '#ff0000',
        'circle-stroke-width': 2,
        'circle-stroke-color': '#ffffff'
      });

      console.log({currentMethod});
      

      // 根据当前方法执行分析
      switch (currentMethod) {
        case 'interpolate':
          await runInterpolate(samplePoints);
          break;
        case 'isobands':
          await runIsobands(samplePoints);
          break;
        case 'isolines':
          await runIsolines(samplePoints);
          break;
        case 'planepoints':
          await runPlanepoints(samplePoints);
          break;
        case 'tin':
          await runTin(samplePoints);
          break;
      }

    } catch (error) {
      console.error('分析失败:', error);
      alert(`分析失败: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const runInterpolate = async (points) => {
    // 执行插值 - 修复参数配置
    const interpolated = turf.interpolate(points, 1, {
      gridType: 'points',
      property: 'value',
      units: 'kilometers'
    });
    
    // 添加插值结果
    addSourceAndLayer('interpolated-points', interpolated, 'circle', {
      'circle-radius': 6,
      'circle-color': [
        'interpolate',
        ['linear'],
        ['get', 'value'],
        0, '#0000ff',
        25, '#00ff00',
        50, '#ffff00',
        75, '#ff8000',
        100, '#ff0000'
      ],
      'circle-opacity': 0.8
    });
  };

  const runIsobands = async (points) => {
    // 执行插值
    const interpolated = turf.interpolate(points, 1, {
      gridType: 'points',
      property: 'value',
      units: 'kilometers'
    });

    // 生成等值面
    const isobands = turf.isobands(interpolated, [0, 20, 40, 60, 80, 100], {
      zProperty: 'value',
      commonProperties: { 'fill-opacity': 0.6 }
    });

    // 为每个等值面设置不同颜色
    isobands.features.forEach((feature, index) => {
      const colors = ['#0000ff', '#00ff00', '#ffff00', '#ff8000', '#ff0000'];
      feature.properties.fill = colors[index] || '#cccccc';
    });

    addSourceAndLayer('isobands', isobands, 'fill', {
      'fill-color': ['get', 'fill'],
      'fill-opacity': 0.6
    });
  };

  const runIsolines = async (points) => {
    // 执行插值
    const interpolated = turf.interpolate(points, 1, {
      gridType: 'points',
      property: 'value',
      units: 'kilometers'
    });

    // 生成等值线
    const isolines = turf.isolines(interpolated, [20, 40, 60, 80], {
      zProperty: 'value'
    });

    addSourceAndLayer('isolines', isolines, 'line', {
      'line-color': [
        'case',
        ['==', ['get', 'value'], 20], '#0000ff',
        ['==', ['get', 'value'], 40], '#00ff00',
        ['==', ['get', 'value'], 60], '#ffff00',
        ['==', ['get', 'value'], 80], '#ff8000',
        '#ff0000'
      ],
      'line-width': 2,
      'line-opacity': 0.8
    });
  };

  const runPlanepoints = async () => {
   const point = turf.point([-75.3221, 39.529]);
  // "a", "b", and "c" values represent the values of the coordinates in order.
  const triangle = turf.polygon(
    [
      [
        [-75.1221, 39.57],
        [-75.58, 39.18],
        [-75.97, 39.86],
        [-75.1221, 39.57],
      ],
    ],
    {
      a: 11,
      b: 122,
      c: 44,
   },
  );

  map.current.flyTo({
    center: [ -75.3221, 39.529 ],
    zoom: 7,
  });
  map.current.addSource("triangle", {
    type: "geojson",
    data: triangle,
  });
  
  map.current.addLayer({
    id: "triangle-fill",
    type: "fill",
    source: "triangle",
    paint: {
      "fill-color": "#ff0000",
      "fill-opacity": 0.3,
    },
  });

const zValue = turf.planepoint(point, triangle);
point.properties.zValue = zValue;

console.log({zValue});

map.current.addSource("interp-point", {
  type: "geojson",
  data: point,
});

map.current.addLayer({
  id: "interp-point-layer",
  type: "circle",
  source: "interp-point",
  paint: {
    "circle-radius": 6,
    "circle-color": "#0000ff",
  },
});

  };
  

  const runTin = async (points) => {
    // 生成三角网
    const tin = turf.tin(points, 'value');

    // 为每个三角形设置颜色
    tin.features.forEach(feature => {
      const value = feature.properties.a + feature.properties.b + feature.properties.c;
      const avgValue = value / 3;
      const colors = ['#0000ff', '#00ff00', '#ffff00', '#ff8000', '#ff0000'];
      const colorIndex = Math.floor((avgValue / 100) * (colors.length - 1));
      feature.properties.fill = colors[colorIndex] || '#cccccc';
    });

    addSourceAndLayer('tin', tin, 'fill', {
      'fill-color': ['get', 'fill'],
      'fill-opacity': 0.6,
      'fill-outline-color': '#ffffff'
    });
  };

  const addSourceAndLayer = (id, data, type, paint) => {
    if (map.current.getSource(id)) {
      map.current.removeLayer(id);
      map.current.removeSource(id);
    }

    map.current.addSource(id, {
      type: 'geojson',
      data: data
    });

    map.current.addLayer({
      id: id,
      type: type,
      source: id,
      paint: paint
    });
  };

  const clearLayers = () => {
    const layers = ['sample-points', 'interpolated-points', 'isobands', 'isolines', 'planepoints', 'tin'];
    layers.forEach(layerId => {
      if (map.current.getLayer(layerId)) {
        map.current.removeLayer(layerId);
      }
      if (map.current.getSource(layerId)) {
        map.current.removeSource(layerId);
      }
    });
  };

  const changeMethod = (methodId) => {
    setCurrentMethod(methodId);
    updateMethodInfo(methodId); // 直接传递新的 methodId
  };

  const clearAll = () => {
    clearLayers();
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
        <span style={{ fontWeight: 'bold', marginRight: '10px' }}>Turf.js 方法:</span>
        {turfMethods.map(method => (
          <button
            key={method.id}
            onClick={() => changeMethod(method.id)}
            style={{
              ...buttonStyle,
              backgroundColor: currentMethod === method.id ? '#28a745' : '#007bff',
              display: 'flex',
              alignItems: 'center',
              gap: '5px'
            }}
          >
            {method.icon} {method.name}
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
        <button 
          onClick={runAnalysis} 
          style={{
            ...buttonStyle,
            backgroundColor: isLoading ? '#6c757d' : '#007bff',
            cursor: isLoading ? 'not-allowed' : 'pointer'
          }}
          disabled={isLoading}
        >
          {isLoading ? '⏳ 分析中...' : '🚀 运行分析'}
        </button>
        <button onClick={clearAll} style={buttonStyle}>
          🗑️ 清除结果
        </button>
      </div>

      <div style={{ flex: 1, display: 'flex' }}>
        <div ref={mapContainer} style={{ flex: 3, height: '100%' }} />
        
        <div style={{ 
          flex: 1, 
          padding: '15px', 
          backgroundColor: '#fafafa',
          overflowY: 'auto',
          borderLeft: '1px solid #ccc'
        }}>
          <h3>🎨 颜色说明</h3>
          <div style={{ fontSize: '14px', lineHeight: '1.5' }}>
            <div style={{ marginBottom: '10px' }}>
              <span style={{ 
                display: 'inline-block', 
                width: '20px', 
                height: '20px', 
                backgroundColor: '#0000ff',
                marginRight: '10px',
                verticalAlign: 'middle'
              }}></span>
              低值 (0-20)
            </div>
            <div style={{ marginBottom: '10px' }}>
              <span style={{ 
                display: 'inline-block', 
                width: '20px', 
                height: '20px', 
                backgroundColor: '#00ff00',
                marginRight: '10px',
                verticalAlign: 'middle'
              }}></span>
              中低值 (20-40)
            </div>
            <div style={{ marginBottom: '10px' }}>
              <span style={{ 
                display: 'inline-block', 
                width: '20px', 
                height: '20px', 
                backgroundColor: '#ffff00',
                marginRight: '10px',
                verticalAlign: 'middle'
              }}></span>
              中值 (40-60)
            </div>
            <div style={{ marginBottom: '10px' }}>
              <span style={{ 
                display: 'inline-block', 
                width: '20px', 
                height: '20px', 
                backgroundColor: '#ff8000',
                marginRight: '10px',
                verticalAlign: 'middle'
              }}></span>
              中高值 (60-80)
            </div>
            <div style={{ marginBottom: '10px' }}>
              <span style={{ 
                display: 'inline-block', 
                width: '20px', 
                height: '20px', 
                backgroundColor: '#ff0000',
                marginRight: '10px',
                verticalAlign: 'middle'
              }}></span>
              高值 (80-100)
            </div>
          </div>
        </div>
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

export default TurfDemo;
