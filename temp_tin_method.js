  const runTin = async (points) => {
    // 添加示例三角形
    const triangle = turf.polygon([[
      [116.4, 39.9, 10],   // 顶点 a - 北京附近
      [116.5, 39.9, 20],   // 顶点 b
      [116.4, 40.0, 30],   // 顶点 c
      [116.4, 39.9, 10]    // 闭合
    ]], {
      name: '示例三角形',
      description: '这是一个示例三角形'
    });
    
    // 将三角形添加到地图
    addSourceAndLayer('example-triangle', turf.featureCollection([triangle]), 'fill', {
      'fill-color': '#ff0000',
      'fill-opacity': 0.6,
      'fill-outline-color': '#ffffff'
    });
    
    // 添加三角形顶点
    const trianglePoints = turf.featureCollection([
      turf.point([116.4, 39.9], { value: 10, name: '顶点A' }),
      turf.point([116.5, 39.9], { value: 20, name: '顶点B' }),
      turf.point([116.4, 40.0], { value: 30, name: '顶点C' })
    ]);
    
    addSourceAndLayer('triangle-vertices', trianglePoints, 'circle', {
      'circle-radius': 8,
      'circle-color': '#00ff00',
      'circle-stroke-width': 2,
      'circle-stroke-color': '#ffffff'
    });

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
