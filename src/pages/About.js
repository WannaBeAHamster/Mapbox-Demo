import React, { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';

// 设置 Mapbox access token
mapboxgl.accessToken = 'pk.eyJ1IjoiY2hjbmF2LXJkIiwiYSI6ImNtOHpkOWlhNzAzYWgya3FtZzUyOW50MXUifQ.xU6Axbt4nW6VwwbGG2W63A';

function About() {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const [activeLayer, setActiveLayer] = useState('poi'); // 当前激活的图层

  // 定义不同的图层配置
  const layerConfigs = {
    poi: {
      name: '兴趣点',
      sourceLayer: 'poi_label',
      type: 'circle',
      paint: {
        'circle-radius': [
          'interpolate', ['linear'], ['zoom'],
          10, 2,
          15, 8
        ],
        'circle-color': [
          'match', ['get', 'maki'],
          'restaurant', '#ff6b6b',
          'cafe', '#4ecdc4',
          'shop', '#45b7d1',
          'school', '#96ceb4',
          'hospital', '#feca57',
          'parking', '#ff9ff3',
          '#6c5ce7'
        ],
        'circle-opacity': 0.8,
        'circle-stroke-width': 1,
        'circle-stroke-color': '#ffffff'
      },
      layout: {
        'circle-sort-key': ['get', 'rank'],
        'visibility': 'visible'
      }
    },
    buildings: {
      name: '建筑物',
      sourceLayer: 'building',
      type: 'fill',
      paint: {
        'fill-color': [
          'match', ['get', 'type'],
          'residential', '#ff9ff3',
          'commercial', '#feca57',
          'industrial', '#ff6b6b',
          'school', '#96ceb4',
          'hospital', '#ff7675',
          '#ddd'  // 默认颜色
        ],
        'fill-opacity': 0.7,
        'fill-outline-color': '#333'
      },
      layout: {
        'visibility': 'visible'
      },
      filter: ['has', 'type']  // 只显示有类型信息的建筑物
    },
    roads: {
      name: '道路',
      sourceLayer: 'transportation',
      type: 'line',
      paint: {
        'line-color': [
          'match', ['get', 'class'],
          'primary', '#ff6b6b',
          'secondary', '#feca57',
          'tertiary', '#ff9ff3',
          'residential', '#96ceb4',
          '#ccc'  // 默认颜色
        ],
        'line-width': [
          'interpolate', ['linear'], ['zoom'],
          10, 1,
          15, 4
        ],
        'line-opacity': 0.8
      },
      layout: {
        'line-join': 'round',
        'line-cap': 'round',
        'visibility': 'visible'
      },
      filter: ['has', 'class']  // 只显示有等级信息的道路
    },
    water: {
      name: '水体',
      sourceLayer: 'water',
      type: 'fill',
      paint: {
        'fill-color': [
          'match', ['get', 'class'],
          'ocean', '#74b9ff',
          'lake', '#0984e3',
          'river', '#00b894',
          'stream', '#00cec9',
          '#74b9ff'  // 默认颜色
        ],
        'fill-opacity': 0.8  // 增加透明度，让水体更明显
      },
      layout: {
        'visibility': 'visible'
      }
      // 移除过滤器，让所有水体都显示
    },
    landuse: {
      name: '土地利用',
      sourceLayer: 'landuse',
      type: 'fill',
      paint: {
        'fill-color': [
          'match', ['get', 'class'],
          'park', '#00b894',
          'forest', '#00cec9',
          'residential', '#ff9ff3',
          'commercial', '#feca57',
          'industrial', '#ff7675',
          'agricultural', '#55a3ff',
          '#f1f2f6'  // 默认颜色
        ],
        'fill-opacity': 0.5
      },
      layout: {
        'visibility': 'visible'
      },
      filter: ['has', 'class']  // 只显示有类型信息的土地利用
    }
  };

  useEffect(() => {
    if (!mapContainerRef.current) return;

    // 创建地图实例
    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: 'mapbox://styles/mapbox/streets-v12',
      center: [121.4737, 31.2304], // 上海坐标
      zoom: 12,
      projection: 'mercator'
    });

    mapRef.current = map;

    // 地图加载完成后添加图层
    map.on('load', () => {
      // 添加数据源
      map.addSource('mapbox-streets', {
        type: 'vector',
        url: 'mapbox://mapbox.mapbox-streets-v8'
      });

      // 初始显示兴趣点图层
      addLayer('poi');
    });

    // 清理函数
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
      }
    };
  }, []);

  // 添加图层的函数
  const addLayer = (layerKey) => {
    if (!mapRef.current) return;

    const config = layerConfigs[layerKey];
    if (!config) return;

    // 移除当前图层（如果存在）
    if (mapRef.current.getLayer('dynamic-layer')) {
      mapRef.current.removeLayer('dynamic-layer');
    }

    // 添加新图层
    mapRef.current.addLayer({
      id: 'dynamic-layer',
      source: 'mapbox-streets',
      'source-layer': config.sourceLayer,
      type: config.type,
      paint: config.paint,
      layout: config.layout,
      ...(config.filter && { filter: config.filter }) // 只有当过滤器存在时才添加
    });

    // 添加点击事件
    addClickEvent(layerKey);
    
    // 添加鼠标悬停效果
    addHoverEffect(layerKey);

    // 调试信息
    console.log(`Added layer: ${layerKey}`, {
      sourceLayer: config.sourceLayer,
      type: config.type,
      hasFilter: !!config.filter
    });
  };

  // 添加点击事件
  const addClickEvent = (layerKey) => {
    if (!mapRef.current) return;

    // 移除之前的点击事件
    mapRef.current.off('click', 'dynamic-layer');

    mapRef.current.on('click', 'dynamic-layer', (e) => {
      const feature = e.features[0];
      
      // 调试信息
      console.log('Clicked feature:', {
        layerKey,
        sourceLayer: feature?.sourceLayer,
        feature,
        geometry: feature?.geometry,
        properties: feature?.properties,
        clickPosition: e.lngLat
      });
      
      if (!feature || !feature.geometry || !feature.geometry.coordinates) {
        console.warn('Feature missing geometry or coordinates');
        return;
      }

      let coordinates;
      try {
        // 处理不同类型的几何体
        if (feature.geometry.type === 'Point') {
          coordinates = feature.geometry.coordinates.slice();
        } else if (feature.geometry.type === 'LineString') {
          // 对于线条，取中间点
          const coords = feature.geometry.coordinates;
          const midIndex = Math.floor(coords.length / 2);
          coordinates = coords[midIndex].slice();
        } else if (feature.geometry.type === 'Polygon') {
          // 对于多边形，取第一个环的中心点
          const coords = feature.geometry.coordinates[0];
          if (coords && coords.length > 0) {
            // 计算多边形的中心点
            let lng = 0, lat = 0;
            for (let i = 0; i < coords.length; i++) {
              lng += coords[i][0];
              lat += coords[i][1];
            }
            coordinates = [lng / coords.length, lat / coords.length];
          } else {
            console.warn('Invalid polygon coordinates');
            return;
          }
        } else {
          console.warn('Unsupported geometry type:', feature.geometry.type);
          return;
        }

        // 验证坐标是否有效
        if (!coordinates || coordinates.length < 2 || 
            typeof coordinates[0] !== 'number' || 
            typeof coordinates[1] !== 'number' ||
            isNaN(coordinates[0]) || isNaN(coordinates[1])) {
          console.warn('Invalid coordinates:', coordinates);
          return;
        }

        const properties = feature.properties || {};

        let popupContent = '';
        switch (layerKey) {
          case 'poi':
            popupContent = `
              <div style="padding: 10px;">
                <h3 style="margin: 0 0 8px 0; color: #333;">${properties.name || '兴趣点'}</h3>
                <p style="margin: 0; color: #666;">
                  <strong>类型:</strong> ${properties.maki || '未知'}<br>
                  <strong>分类:</strong> ${properties.class || '未知'}<br>
                  <strong>等级:</strong> ${properties.rank || '未知'}
                </p>
              </div>
            `;
            break;
          case 'buildings':
            popupContent = `
              <div style="padding: 10px;">
                <h3 style="margin: 0 0 8px 0; color: #333;">建筑物</h3>
                <p style="margin: 0; color: #666;">
                  <strong>类型:</strong> ${properties.type || '未知'}<br>
                  <strong>高度:</strong> ${properties.height || '未知'}<br>
                  <strong>楼层:</strong> ${properties.levels || '未知'}
                </p>
              </div>
            `;
            break;
          case 'roads':
            popupContent = `
              <div style="padding: 10px;">
                <h3 style="margin: 0 0 8px 0; color: #333;">道路</h3>
                <p style="margin: 0; color: #666;">
                  <strong>等级:</strong> ${properties.class || '未知'}<br>
                  <strong>名称:</strong> ${properties.name || '未知'}<br>
                  <strong>类型:</strong> ${properties.type || '未知'}
                </p>
              </div>
            `;
            break;
          case 'water':
            popupContent = `
              <div style="padding: 10px;">
                <h3 style="margin: 0 0 8px 0; color: #333;">水体</h3>
                <p style="margin: 0; color: #666;">
                  <strong>类型:</strong> ${properties.class || '未知'}<br>
                  <strong>名称:</strong> ${properties.name || '未知'}<br>
                  <strong>source-layer:</strong> ${feature.sourceLayer || '未知'}
                </p>
              </div>
            `;
            break;
          case 'landuse':
            popupContent = `
              <div style="padding: 10px;">
                <h3 style="margin: 0 0 8px 0; color: #333;">土地利用</h3>
                <p style="margin: 0; color: #666;">
                  <strong>类型:</strong> ${properties.class || '未知'}<br>
                  <strong>名称:</strong> ${properties.name || '未知'}<br>
                  <strong>source-layer:</strong> ${feature.sourceLayer || '未知'}
                </p>
              </div>
            `;
            break;
        }

        // 创建弹出信息
        new mapboxgl.Popup()
          .setLngLat(coordinates)
          .setHTML(popupContent)
          .addTo(mapRef.current);

      } catch (error) {
        console.error('Error creating popup:', error);
        // 如果出错，尝试使用点击位置作为坐标
        try {
          const clickLngLat = e.lngLat;
          if (clickLngLat && typeof clickLngLat.lng === 'number' && typeof clickLngLat.lat === 'number') {
            new mapboxgl.Popup()
              .setLngLat([clickLngLat.lng, clickLngLat.lat])
              .setHTML(`
                <div style="padding: 10px;">
                  <h3 style="margin: 0 0 8px 0; color: #333;">${layerConfigs[layerKey]?.name || '图层元素'}</h3>
                  <p style="margin: 0; color: #666;">
                    点击位置: ${clickLngLat.lng.toFixed(6)}, ${clickLngLat.lat.toFixed(6)}<br>
                    当前图层: ${layerKey}<br>
                    数据源: ${feature?.sourceLayer || '未知'}
                  </p>
                </div>
              `)
              .addTo(mapRef.current);
          }
        } catch (fallbackError) {
          console.error('Fallback popup also failed:', fallbackError);
        }
      }
    });
  };

  // 添加鼠标悬停效果
  const addHoverEffect = (layerKey) => {
    if (!mapRef.current) return;

    // 移除之前的悬停事件
    mapRef.current.off('mouseenter', 'dynamic-layer');
    mapRef.current.off('mouseleave', 'dynamic-layer');

    mapRef.current.on('mouseenter', 'dynamic-layer', () => {
      mapRef.current.getCanvas().style.cursor = 'pointer';
    });

    mapRef.current.on('mouseleave', 'dynamic-layer', () => {
      mapRef.current.getCanvas().style.cursor = '';
    });
  };

  // 切换图层
  const switchLayer = (layerKey) => {
    setActiveLayer(layerKey);
    addLayer(layerKey);
  };

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* 页面标题和说明 */}
      <div style={{ 
        padding: '20px', 
        background: 'white', 
        borderBottom: '1px solid #eee',
        zIndex: 1000
      }}>
        <h1 style={{ margin: '0 0 10px 0', color: '#333' }}>Mapbox 图层切换示例</h1>
        <p style={{ margin: '0', color: '#666' }}>
          点击下方按钮切换不同的地图图层，体验不同类型的地理数据可视化。
        </p>
      </div>

      {/* 图层切换按钮组 */}
      <div style={{
        padding: '15px 20px',
        background: '#f8f9fa',
        borderBottom: '1px solid #eee',
        zIndex: 1000
      }}>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          {Object.entries(layerConfigs).map(([key, config]) => (
            <button
              key={key}
              onClick={() => switchLayer(key)}
              style={{
                padding: '8px 16px',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: '500',
                transition: 'all 0.2s',
                backgroundColor: activeLayer === key ? '#007cba' : '#e9ecef',
                color: activeLayer === key ? 'white' : '#495057',
                border: `2px solid ${activeLayer === key ? '#007cba' : 'transparent'}`
              }}
            >
              {config.name}
            </button>
          ))}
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

      {/* 当前图层信息 */}
      <div style={{
        position: 'absolute',
        bottom: '20px',
        left: '20px',
        background: 'white',
        padding: '15px',
        borderRadius: '8px',
        boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
        zIndex: 1000,
        maxWidth: '300px'
      }}>
        <h4 style={{ margin: '0 0 10px 0', color: '#333' }}>
          当前图层: {layerConfigs[activeLayer]?.name}
        </h4>
        <p style={{ margin: '0', fontSize: '12px', color: '#666' }}>
          点击地图上的元素查看详细信息
        </p>
        <div style={{ marginTop: '10px', fontSize: '11px', color: '#999' }}>
          <strong>数据源:</strong> mapbox://mapbox.mapbox-streets-v8<br/>
          <strong>图层:</strong> {layerConfigs[activeLayer]?.sourceLayer}<br/>
          <strong>类型:</strong> {layerConfigs[activeLayer]?.type}<br/>
          <strong>过滤器:</strong> {layerConfigs[activeLayer]?.filter ? '是' : '否'}
        </div>
        <div style={{ marginTop: '10px', fontSize: '10px', color: '#ccc' }}>
          <strong>调试:</strong> 查看控制台获取详细信息
        </div>
      </div>
    </div>
  );
}

export default About; 