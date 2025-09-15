import React, { useEffect, useMemo, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import * as turf from '@turf/turf';
import 'mapbox-gl/dist/mapbox-gl.css';

// 设置 Mapbox 访问令牌
mapboxgl.accessToken = 'pk.eyJ1IjoiY2hjbmF2LXJkIiwiYSI6ImNtOHpkOWlhNzAzYWgya3FtZzUyOW50MXUifQ.xU6Axbt4nW6VwwbGG2W63A';

const ClusteringDemo = () => {
  const mapContainer = useRef(null);
  const map = useRef(null);
  const [currentMethod, setCurrentMethod] = useState('dbscan');
  const [methodInfo, setMethodInfo] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [clusterParams, setClusterParams] = useState({
    dbscan: { maxDistance: 0.1, minPoints: 3 },
    kmeans: { numberOfClusters: 5 }
  });

  // 定义所有可用的聚类方法
  const clusteringMethods = [
    {
      id: 'dbscan',
      name: 'DBSCAN 聚类',
      description: '基于密度的聚类算法',
      icon: '🔍'
    },
    {
      id: 'kmeans',
      name: 'K-Means 聚类',
      description: '基于距离的聚类算法',
      icon: '🎯'
    }
  ];

  // 生成示例数据点
  const generateSamplePoints = () => {
    const points = [];
    const center = [116.4074, 39.9042]; // 北京中心
    
    // 生成3个不同的聚类区域，更紧密的分布
    const clusters = [
      { center: [116.35, 39.85], radius: 0.02, count: 20, name: '聚类1' },
      { center: [116.45, 39.95], radius: 0.025, count: 18, name: '聚类2' },
      { center: [116.4, 40.05], radius: 0.03, count: 22, name: '聚类3' }
    ];

    clusters.forEach((cluster, clusterIndex) => {
      for (let i = 0; i < cluster.count; i++) {
        const angle = Math.random() * 2 * Math.PI;
        const distance = Math.random() * cluster.radius;
        const x = cluster.center[0] + distance * Math.cos(angle);
        const y = cluster.center[1] + distance * Math.sin(angle);
        
        points.push(turf.point([x, y], { 
          id: `cluster${clusterIndex}_point${i}`,
          originalCluster: cluster.name,
          value: Math.random() * 100
        }));
      }
    });

    // 添加一些噪声点，分布更分散
    const noisePoints = [
      [116.25, 39.75], [116.55, 39.75], [116.25, 40.15], [116.55, 40.15],
      [116.2, 39.9], [116.6, 39.9], [116.2, 40.0], [116.6, 40.0],
      [116.3, 39.7], [116.5, 39.7], [116.3, 40.2], [116.5, 40.2]
    ];
    
    noisePoints.forEach((coord, i) => {
      // 添加一些随机偏移
      const x = coord[0] + (Math.random() - 0.5) * 0.02;
      const y = coord[1] + (Math.random() - 0.5) * 0.02;
      points.push(turf.point([x, y], { 
        id: `noise_${i}`,
        originalCluster: '噪声',
        value: Math.random() * 100
      }));
    });

    return turf.featureCollection(points);
  };

  const samplePoints = useMemo(() => generateSamplePoints(), []);

  useEffect(() => {
    if (map.current) return; // 初始化地图

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/streets-v12',
      center: [116.4074, 39.9042], // 北京
      zoom: 11
    });

    // 添加导航控件
    map.current.addControl(new mapboxgl.NavigationControl());

    // 添加比例尺
    map.current.addControl(new mapboxgl.ScaleControl({
      maxWidth: 80,
      unit: 'metric'
    }));

    // 初始化
    updateMethodInfo('dbscan');

  }, []);

  // 更新方法信息
  const updateMethodInfo = (methodId = currentMethod) => {
    const currentMethodObj = clusteringMethods.find(method => method.id === methodId);
    let info = `🎯 当前方法: ${currentMethodObj?.name || methodId}\n\n`;
    info += `📝 方法说明: ${currentMethodObj?.description || '未知方法'}\n\n`;
    info += `🔧 参数设置:\n`;
    
    if (methodId === 'dbscan') {
      info += `- 最大距离: ${clusterParams.dbscan.maxDistance} 公里\n`;
      info += `- 最小点数: ${clusterParams.dbscan.minPoints}\n`;
      info += `- 算法特点: 能识别任意形状的聚类，自动发现噪声点\n`;
    } else if (methodId === 'kmeans') {
      info += `- 聚类数量: ${clusterParams.kmeans.numberOfClusters}\n`;
      info += `- 算法特点: 需要预先指定聚类数量，适合球形聚类\n`;
    }

    setMethodInfo(info);
  };

  const runClustering = async () => {
    if (!map.current) return;

    setIsLoading(true);
    
    try {
      // 清除之前的图层
      clearLayers();

      // 生成示例数据
      
      // 添加原始数据点
      addSourceAndLayer('original-points', samplePoints, 'circle', {
        'circle-radius': 6,
        'circle-color': '#666666',
        'circle-stroke-width': 2,
        'circle-stroke-color': '#ffffff'
      });

      // 根据当前方法执行聚类
      switch (currentMethod) {
        case 'dbscan':
          await runDbscan(samplePoints);
          break;
        case 'kmeans':
          await runKmeans(samplePoints);
          break;
      }

    } catch (error) {
      console.error('聚类失败:', error);
      alert(`聚类失败: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const runDbscan = async (points) => {
    // 执行 DBSCAN 聚类
    const clustered = turf.clustersDbscan(points, {
      maxDistance: clusterParams.dbscan.maxDistance,
      units: 'kilometers',
      minPoints: clusterParams.dbscan.minPoints
    });

    console.log('DBSCAN 聚类结果:', clustered);

    // 统计聚类结果
    const clusterStats = {};
    clustered.features.forEach(feature => {
      let clusterId = feature.properties.id.split('_')[0].split('cluster')[1];
      clusterId = clusterId ? clusterId : '-1'
      if (!clusterStats[clusterId]) {
        clusterStats[clusterId] = 0;
      }
      clusterStats[clusterId]++;
      feature.properties.cluster = clusterId;
    });
    Object.keys(clusterStats).forEach(clusterId => {
      if (clusterId !== '-1') {
        console.log(`  聚类 ${clusterId}: ${clusterStats[clusterId]} 个点`);
      }
    });

    // 为不同聚类设置不同颜色
    const colors = [
      '#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff', 
      '#00ffff', '#ff8000', '#8000ff', '#0080ff', '#ff0080'
    ];

    console.log({clustered});

    console.log(clustered.features.map(f => f.properties.cluster));

    // 添加聚类结果
    addSourceAndLayer('clustered-points', clustered, 'circle', {
      'circle-radius': 8,
      'circle-color': [
        'case',
        ['==', ['get', 'cluster'], '-1'], '#cccccc', // 噪声点用灰色
        ['==', ['get', 'cluster'],  '0'], colors[0],
        ['==', ['get', 'cluster'], '1'], colors[1],
        ['==', ['get', 'cluster'], '2'], colors[2],
        ['==', ['get', 'cluster'], '3'], colors[3],
        ['==', ['get', 'cluster'], '4'], colors[4],
        ['==', ['get', 'cluster'], '5'], colors[5],
        ['==', ['get', 'cluster'], '6'], colors[6],
        ['==', ['get', 'cluster'], '7'], colors[7],
        ['==', ['get', 'cluster'], '8'], colors[8],
        ['==', ['get', 'cluster'], '9'], colors[9],
        '#ff0000' // 默认颜色
      ],
      'circle-stroke-width': 2,
      'circle-stroke-color': '#ffffff'
    });

    // 添加聚类中心
    const clusterCenters = [];
    Object.keys(clusterStats).forEach(clusterId => {
      if (clusterId != '-1') { // 排除噪声点
        const clusterPoints = clustered.features.filter(f => f.properties.cluster == parseInt(clusterId));
        if (clusterPoints.length > 0) {
          const center = turf.centroid(turf.featureCollection(clusterPoints));
          center.properties = {
            clusterId: clusterId,
            pointCount: clusterStats[clusterId],
            type: 'center'
          };
          clusterCenters.push(center);
        }
      }
    });

    if (clusterCenters.length > 0) {
      addSourceAndLayer('cluster-centers', turf.featureCollection(clusterCenters), 'circle', {
        'circle-radius': 12,
        'circle-color': '#000000',
        'circle-stroke-width': 3,
        'circle-stroke-color': '#ffffff'
      });
    }
  };

  const runKmeans = async (points) => {
    console.log('开始 K-Means 聚类...');
    console.log('参数:', clusterParams.kmeans);
    
    // 执行 K-Means 聚类
    const clustered = turf.clustersKmeans(points, {
      numberOfClusters: clusterParams.kmeans.numberOfClusters
    });

    console.log('K-Means 聚类结果:', clustered);

    // 统计聚类结果
    const clusterStats = {};
    clustered.features.forEach(feature => {
      const clusterId = feature.properties.cluster;
      if (!clusterStats[clusterId]) {
        clusterStats[clusterId] = 0;
      }
      clusterStats[clusterId]++;
    });

    console.log('聚类统计:', clusterStats);
    console.log('发现的聚类数量:', Object.keys(clusterStats).filter(k => k !== '-1').length);
    console.log('噪声点数量:', clusterStats['-1'] || 0);
    console.log('聚类效果评估:');
    Object.keys(clusterStats).forEach(clusterId => {
      if (clusterId !== '-1') {
        console.log(`  聚类 ${clusterId}: ${clusterStats[clusterId]} 个点`);
      }
    });

    // 为不同聚类设置不同颜色
    const colors = [
      '#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff', 
      '#00ffff', '#ff8000', '#8000ff', '#0080ff', '#ff0080'
    ];

    // 添加聚类结果
    addSourceAndLayer('clustered-points', clustered, 'circle', {
      'circle-radius': 8,
      'circle-color': [
        'case',
        ['==', ['get', 'cluster'], 0], colors[0],
        ['==', ['get', 'cluster'], 1], colors[1],
        ['==', ['get', 'cluster'], 2], colors[2],
        ['==', ['get', 'cluster'], 3], colors[3],
        ['==', ['get', 'cluster'], 4], colors[4],
        ['==', ['get', 'cluster'], 5], colors[5],
        ['==', ['get', 'cluster'], 6], colors[6],
        ['==', ['get', 'cluster'], 7], colors[7],
        ['==', ['get', 'cluster'], 8], colors[8],
        ['==', ['get', 'cluster'], 9], colors[9],
        '#ff0000' // 默认颜色
      ],
      'circle-stroke-width': 2,
      'circle-stroke-color': '#ffffff'
    });

    // 添加聚类中心
    const clusterCenters = [];
    Object.keys(clusterStats).forEach(clusterId => {
      const clusterPoints = clustered.features.filter(f => f.properties.cluster === parseInt(clusterId));
      if (clusterPoints.length > 0) {
        const center = turf.centroid(turf.featureCollection(clusterPoints));
        center.properties = {
          clusterId: clusterId,
          pointCount: clusterStats[clusterId],
          type: 'center'
        };
        clusterCenters.push(center);
      }
    });

    if (clusterCenters.length > 0) {
      addSourceAndLayer('cluster-centers', turf.featureCollection(clusterCenters), 'circle', {
        'circle-radius': 12,
        'circle-color': '#000000',
        'circle-stroke-width': 3,
        'circle-stroke-color': '#ffffff'
      });
    }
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
    const layers = ['original-points', 'clustered-points', 'cluster-centers'];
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
    updateMethodInfo(methodId);
  };

  const updateParams = (method, param, value) => {
    setClusterParams(prev => ({
      ...prev,
      [method]: {
        ...prev[method],
        [param]: parseFloat(value)
      }
    }));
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
        <span style={{ fontWeight: 'bold', marginRight: '10px' }}>聚类方法:</span>
        {clusteringMethods.map(method => (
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
        flexWrap: 'wrap',
        alignItems: 'center'
      }}>
        <button 
          onClick={runClustering} 
          style={{
            ...buttonStyle,
            backgroundColor: isLoading ? '#6c757d' : '#007bff',
            cursor: isLoading ? 'not-allowed' : 'pointer'
          }}
          disabled={isLoading}
        >
          {isLoading ? '⏳ 聚类中...' : '🚀 运行聚类'}
        </button>
        <button onClick={clearAll} style={buttonStyle}>
          🗑️ 清除结果
        </button>
        
        {/* 参数控制 */}
        {currentMethod === 'dbscan' && (
          <>
            <label style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              最大距离:
              <input
                type="number"
                value={clusterParams.dbscan.maxDistance}
                onChange={(e) => updateParams('dbscan', 'maxDistance', e.target.value)}
                min="0.01"
                max="0.2"
                step="0.005"
                style={{ width: '80px', padding: '4px' }}
              />
              公里
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              最小点数:
              <input
                type="number"
                value={clusterParams.dbscan.minPoints}
                onChange={(e) => updateParams('dbscan', 'minPoints', e.target.value)}
                min="1"
                max="20"
                step="1"
                style={{ width: '60px', padding: '4px' }}
              />
            </label>
          </>
        )}
        
        {currentMethod === 'kmeans' && (
          <label style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            聚类数量:
            <input
              type="number"
              value={clusterParams.kmeans.numberOfClusters}
              onChange={(e) => updateParams('kmeans', 'numberOfClusters', e.target.value)}
              min="2"
              max="10"
              step="1"
              style={{ width: '60px', padding: '4px' }}
            />
          </label>
        )}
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
          <h3>🎯 聚类方法说明</h3>
          <div style={{ marginBottom: '20px', fontSize: '14px', lineHeight: '1.5' }}>
            <p><strong>聚类分析算法：</strong></p>
            <ul>
              <li><strong>DBSCAN：</strong>基于密度的聚类，能识别任意形状</li>
              <li><strong>K-Means：</strong>基于距离的聚类，适合球形聚类</li>
            </ul>
          </div>

          <h3>📊 当前方法</h3>
          <div style={{ 
            backgroundColor: 'white', 
            padding: '10px', 
            borderRadius: '5px',
            border: '1px solid #ddd',
            whiteSpace: 'pre-line',
            fontFamily: 'monospace',
            fontSize: '12px',
            marginBottom: '20px'
          }}>
            {methodInfo || '加载中...'}
          </div>

          <h3>🎨 颜色说明</h3>
          <div style={{ fontSize: '14px', lineHeight: '1.5' }}>
            <div style={{ marginBottom: '10px' }}>
              <span style={{ 
                display: 'inline-block', 
                width: '20px', 
                height: '20px', 
                backgroundColor: '#666666',
                marginRight: '10px',
                verticalAlign: 'middle'
              }}></span>
              原始数据点
            </div>
            <div style={{ marginBottom: '10px' }}>
              <span style={{ 
                display: 'inline-block', 
                width: '20px', 
                height: '20px', 
                backgroundColor: '#cccccc',
                marginRight: '10px',
                verticalAlign: 'middle'
              }}></span>
              噪声点 (仅 DBSCAN)
            </div>
            <div style={{ marginBottom: '10px' }}>
              <span style={{ 
                display: 'inline-block', 
                width: '20px', 
                height: '20px', 
                backgroundColor: '#000000',
                marginRight: '10px',
                verticalAlign: 'middle'
              }}></span>
              聚类中心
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
              聚类1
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
              聚类2
            </div>
            <div style={{ marginBottom: '10px' }}>
              <span style={{ 
                display: 'inline-block', 
                width: '20px', 
                height: '20px', 
                backgroundColor: '#0000ff',
                marginRight: '10px',
                verticalAlign: 'middle'
              }}></span>
              聚类3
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

export default ClusteringDemo;
