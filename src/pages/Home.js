import { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import mapboxGlDraw from "@mapbox/mapbox-gl-draw";

mapboxgl.accessToken = 'pk.eyJ1IjoiY2hjbmF2LXJkIiwiYSI6ImNtOHpkOWlhNzAzYWgya3FtZzUyOW50MXUifQ.xU6Axbt4nW6VwwbGG2W63A';

function Home() {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const drawRef = useRef(null);
  
  // 颜色选择器状态
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [selectedFeatureId, setSelectedFeatureId] = useState(null);
  const [selectedColor, setSelectedColor] = useState('#ff0000');
  
  // 存储所有绘制的图形数据
  const [drawnFeatures, setDrawnFeatures] = useState([]);

  useEffect(()=>{
    initMap();
    return ()=>{
      mapRef.current && mapRef.current.remove();
    }
  },[])

  const initMap = () => {
    if(!mapContainerRef.current) return;
    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: 'mapbox://styles/mapbox/streets-v12',
      center: [121.4737, 31.2304],
      zoom: 17,
      projection: 'mercator',
    });
    mapRef.current = map;

    map.on('load', () => {
      // 添加数据源
      map.addSource('drawn-features', {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: []
        }
      });

      // 添加填充层（用于多边形）
      map.addLayer({
        id: 'drawn-polygons-fill',
        type: 'fill',
        source: 'drawn-features',
        filter: ['==', '$type', 'Polygon'],
        paint: {
          'fill-color': ['get', 'color'],
          'fill-opacity': 0.5
        }
      });

      // 添加线条层（用于多边形边框和线条）
      map.addLayer({
        id: 'drawn-lines',
        type: 'line',
        source: 'drawn-features',
        filter: ['in', '$type', 'Polygon', 'LineString'],
        paint: {
          'line-color': ['get', 'color'],
          'line-width': 2
        }
      });

      // 添加点层
      map.addLayer({
        id: 'drawn-points',
        type: 'circle',
        source: 'drawn-features',
        filter: ['==', '$type', 'Point'],
        paint: {
          'circle-color': ['get', 'color'],
          'circle-radius': 6,
          'circle-stroke-width': 2,
          'circle-stroke-color': '#ffffff'
        }
      });

      // 点击图形事件
      map.on('dblclick', 'drawn-polygons-fill', handleFeatureClick);
      map.on('dblclick', 'drawn-lines', handleFeatureClick);
      map.on('dblclick', 'drawn-points', handleFeatureClick);

      // 鼠标悬停效果
      map.on('mouseenter', 'drawn-polygons-fill', () => {
        map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', 'drawn-polygons-fill', () => {
        map.getCanvas().style.cursor = '';
      });
      map.on('mouseenter', 'drawn-lines', () => {
        map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', 'drawn-lines', () => {
        map.getCanvas().style.cursor = '';
      });
      map.on('mouseenter', 'drawn-points', () => {
        map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', 'drawn-points', () => {
        map.getCanvas().style.cursor = '';
      });
    });

    // 简化的Draw配置，只用于绘制
    const draw = new mapboxGlDraw({
      displayControlsDefault: false,
      controls: {
        point: true,
        line_string: true,
        polygon: true,
        trash: true,
      },
    });

    map.addControl(draw);
    drawRef.current = draw;

    // 监听绘制完成事件
    map.on('draw.create', (e) => {
      const feature = e.features[0];
      const newFeature = {
        ...feature,
        properties: {
          ...feature.properties,
          id: feature.id,
          color: '#3bb2d0' // 默认颜色
        }
      };
      
      // 添加到我们的数据中
      setDrawnFeatures(prev => [...prev, newFeature]);
      
      // 从Draw中删除（因为我们用自己的layer显示）
      draw.delete(feature.id);
    });

    // 监听删除事件
    map.on('draw.delete', (e) => {
      const deletedIds = e.features.map(f => f.id);
      setDrawnFeatures(prev => prev.filter(f => !deletedIds.includes(f.properties.id)));
    });
  };

  // 处理图形点击
  const handleFeatureClick = (e) => {
    const feature = e.features[0];
    const featureId = feature.properties.id;
    const currentColor = feature.properties.color;
    
    setSelectedFeatureId(featureId);
    setSelectedColor(currentColor);
    setShowColorPicker(true);
    
    // 阻止事件冒泡
    e.preventDefault();
  };

  // 更新数据源
  useEffect(() => {
    if (mapRef.current && mapRef.current.getSource('drawn-features')) {
      mapRef.current.getSource('drawn-features').setData({
        type: 'FeatureCollection',
        features: drawnFeatures
      });
    }
  }, [drawnFeatures]);

  // 处理颜色改变
  const handleColorChange = (color) => {
    setSelectedColor(color);
    setDrawnFeatures(prev => 
      prev.map(feature => 
        feature.properties.id === selectedFeatureId 
          ? { ...feature, properties: { ...feature.properties, color } }
          : feature
      )
    );
  };

  // 关闭颜色选择器
  const handleCloseColorPicker = () => {
    setShowColorPicker(false);
    setSelectedFeatureId(null);
  };

  return (
    <div style={{width: "100%", height: "100vh", position: "relative"}}>
      <div ref={mapContainerRef} style={{width: "100%", height: "100%"}}>
      </div>
      
      {/* 颜色选择器弹窗 */}
      {showColorPicker && (
        <div style={{
          position: "absolute",
          top: "20px",
          left: "20px",
          background: "white",
          padding: "15px",
          borderRadius: "8px",
          boxShadow: "0 2px 10px rgba(0,0,0,0.1)",
          zIndex: 1000,
        }}>
          <div style={{ marginBottom: "10px", fontWeight: "bold" }}>
            选择图形颜色
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <input
              type="color"
              value={selectedColor}
              onChange={(e) => handleColorChange(e.target.value)}
              style={{
                width: "40px",
                height: "40px",
                border: "none",
                borderRadius: "4px",
                cursor: "pointer"
              }}
            />
            <button
              onClick={handleCloseColorPicker}
              style={{
                padding: "8px 12px",
                background: "#007cba",
                color: "white",
                border: "none",
                borderRadius: "4px",
                cursor: "pointer"
              }}
            >
              完成
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default Home; 