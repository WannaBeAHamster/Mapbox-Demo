import React, { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import MapboxDraw from '@mapbox/mapbox-gl-draw';
import 'mapbox-gl/dist/mapbox-gl.css';
import '@mapbox/mapbox-gl-draw/dist/mapbox-gl-draw.css';

// 设置 Mapbox 访问令牌
mapboxgl.accessToken = 'pk.eyJ1IjoiY2hjbmF2LXJkIiwiYSI6ImNtOHpkOWlhNzAzYWgya3FtZzUyOW50MXUifQ.xU6Axbt4nW6VwwbGG2W63A';

const VectorTileDemo = () => {
  const mapContainer = useRef(null);
  const map = useRef(null);
  const draw = useRef(null);
  const [queryResults, setQueryResults] = useState(null);
  const [drawResults, setDrawResults] = useState(null);
  const [info, setInfo] = useState('');

  useEffect(() => {
    if (map.current) return; // 初始化地图

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/streets-v12',
      center: [116.4074, 39.9042], // 北京
      zoom: 4
    });

    // 添加绘制工具
    draw.current = new MapboxDraw({
      displayControlsDefault: false,
      controls: {
        polygon: true,
        trash: true
      },
      defaultMode: 'simple_select'
    });

    map.current.addControl(draw.current);

    // 添加导航控件
    map.current.addControl(new mapboxgl.NavigationControl());

    // 添加比例尺
    map.current.addControl(new mapboxgl.ScaleControl({
      maxWidth: 80,
      unit: 'metric'
    }));

    // 监听绘制完成事件
    map.current.on('draw.create', (e) => {
      console.log('绘制完成:', e);
      analyzeFeatures();
    });

    // 监听绘制更新事件
    map.current.on('draw.update', (e) => {
      console.log('绘制更新:', e);
      analyzeFeatures();
    });

    // 监听绘制删除事件
    map.current.on('draw.delete', (e) => {
      console.log('绘制删除:', e);
      setQueryResults(null);
      setDrawResults(null);
      setInfo('');
    });

    // 监听地图移动事件，用于演示瓦片边界效果
    map.current.on('moveend', () => {
      if (draw.current.getAll().features.length > 0) {
        analyzeFeatures();
      }
    });

    // 添加一些示例数据来演示瓦片边界效果
    addSampleData();

  }, []);

  const addSampleData = () => {
    // 添加一个跨越多个瓦片的大多边形（模拟横跨全国的多边形）
    const largePolygon = {
      type: 'Feature',
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [60.0, 10.0], // 西南角 - 更西更南
          [150.0, 10.0], // 东南角 - 更东更南
          [150.0, 60.0], // 东北角 - 更东更北
          [60.0, 60.0],  // 西北角 - 更西更北
          [60.0, 10.0]   // 闭合
        ]]
      },
      properties: {
        name: '横跨全国的大多边形',
        description: '这个多边形跨越多个瓦片，用于演示 queryRenderedFeatures 的瓦片边界效果'
      }
    };

    // 将示例数据添加到绘制工具中
    draw.current.add(largePolygon);
  };

  const analyzeFeatures = () => {
    if (!map.current || !draw.current) return;

    const drawnFeatures = draw.current.getAll();
    setDrawResults(drawnFeatures);

    // 使用 queryRenderedFeatures 获取当前视口内渲染的特征
    const queryFeatures = map.current.queryRenderedFeatures({
        layers: map.current.getStyle().layers
          .map(l => l.id)
          .filter(id => id.startsWith('gl-draw-'))
      });

    setQueryResults(queryFeatures);

    // 分析差异
    const analysis = analyzeDifferences(drawnFeatures, queryFeatures);
    setInfo(analysis);
  };

  const analyzeDifferences = (drawnFeatures, queryFeatures) => {
    let analysis = '';

    analysis += `📊 分析结果:\n\n`;
    analysis += `🎯 draw.getAll() 结果:\n`;
    analysis += `- 特征数量: ${drawnFeatures.features.length}\n`;
    analysis += `- 包含完整的原始几何数据\n`;
    analysis += `- 不受瓦片边界影响\n\n`;

    analysis += `🔍 queryRenderedFeatures() 结果:\n`;
    analysis += `- 特征数量: ${queryFeatures.length}\n`;
    analysis += `- 只包含当前视口内渲染的部分\n`;
    analysis += `- 可能被瓦片边界分割\n\n`;

    if (drawnFeatures.features.length !== queryFeatures.length) {
      analysis += `⚠️ 数量不匹配！这证明了 Mapbox 基于矢量瓦片渲染的特性。\n`;
      analysis += `- 大多边形可能被瓦片边界分割成多个部分\n`;
      analysis += `- queryRenderedFeatures 只返回当前瓦片内的部分\n`;
    } else {
      analysis += `✅ 数量匹配，所有特征都在当前瓦片内。\n`;
    }

    // 检查是否有被分割的特征
    const drawnIds = new Set(drawnFeatures.features.map(f => f.id));
    const queryIds = new Set(queryFeatures.map(f => f.id));
    
    if (drawnIds.size !== queryIds.size) {
      analysis += `\n🔍 特征ID分析:\n`;
      analysis += `- draw.getAll 中的ID: ${Array.from(drawnIds).join(', ')}\n`;
      analysis += `- queryRenderedFeatures 中的ID: ${Array.from(queryIds).join(', ')}\n`;
    }

    return analysis;
  };

  const clearAll = () => {
    if (draw.current) {
      draw.current.deleteAll();
    }
    setQueryResults(null);
    setDrawResults(null);
    setInfo('');
  };

  const addLargePolygon = () => {
    if (draw.current) {
      const largePolygon = {
        type: 'Feature',
        geometry: {
          type: 'Polygon',
          coordinates: [[
            [73.0, 18.0],
            [135.0, 18.0],
            [135.0, 54.0],
            [73.0, 54.0],
            [73.0, 18.0]
          ]]
        },
        properties: {
          name: '横跨全国的大多边形',
          description: '这个多边形跨越多个瓦片'
        }
      };
      draw.current.add(largePolygon);
    }
  };

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      <div style={{ 
        padding: '10px', 
        backgroundColor: '#f0f0f0', 
        borderBottom: '1px solid #ccc',
        display: 'flex',
        gap: '10px',
        flexWrap: 'wrap'
      }}>
        <button onClick={analyzeFeatures} style={buttonStyle}>
          🔍 分析特征
        </button>
        <button onClick={clearAll} style={buttonStyle}>
          🗑️ 清除所有
        </button>
        <button onClick={addLargePolygon} style={buttonStyle}>
          ➕ 添加大多边形
        </button>
      </div>

      <div style={{ flex: 1, display: 'flex' }}>
        <div ref={mapContainer} style={{ flex: 2, height: '100%' }} />
        
        <div style={{ 
          flex: 1, 
          padding: '15px', 
          backgroundColor: '#fafafa',
          overflowY: 'auto',
          borderLeft: '1px solid #ccc'
        }}>
          <h3>🎯 演示说明</h3>
          <div style={{ marginBottom: '20px', fontSize: '14px', lineHeight: '1.5' }}>
            <p><strong>目标：</strong>验证 Mapbox 基于矢量瓦片渲染的特性</p>
            <p><strong>原理：</strong></p>
            <ul>
              <li><code>draw.getAll()</code> 返回完整的原始数据</li>
              <li><code>queryRenderedFeatures()</code> 只返回当前瓦片内渲染的部分</li>
              <li>大图形跨越多个瓦片时会被分割</li>
            </ul>
          </div>

          <h3>📊 分析结果</h3>
          <div style={{ 
            backgroundColor: 'white', 
            padding: '10px', 
            borderRadius: '5px',
            border: '1px solid #ddd',
            whiteSpace: 'pre-line',
            fontFamily: 'monospace',
            fontSize: '12px'
          }}>
            {info || '点击"分析特征"按钮开始分析...'}
          </div>

          {queryResults && (
            <div style={{ marginTop: '20px' }}>
              <h4>🔍 queryRenderedFeatures 结果</h4>
              <div style={{ 
                backgroundColor: 'white', 
                padding: '10px', 
                borderRadius: '5px',
                border: '1px solid #ddd',
                maxHeight: '200px',
                overflowY: 'auto',
                fontSize: '12px'
              }}>
                <pre>{JSON.stringify(queryResults, null, 2)}</pre>
              </div>
            </div>
          )}

          {drawResults && (
            <div style={{ marginTop: '20px' }}>
              <h4>🎯 draw.getAll 结果</h4>
              <div style={{ 
                backgroundColor: 'white', 
                padding: '10px', 
                borderRadius: '5px',
                border: '1px solid #ddd',
                maxHeight: '200px',
                overflowY: 'auto',
                fontSize: '12px'
              }}>
                <pre>{JSON.stringify(drawResults, null, 2)}</pre>
              </div>
            </div>
          )}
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
  fontSize: '14px'
};

export default VectorTileDemo; 