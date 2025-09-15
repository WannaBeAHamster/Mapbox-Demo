  const runPlanepoints = async (points) => {
    // 创建平面网格点
    const bbox = turf.bbox(points);
    const grid = turf.squareGrid(bbox, 0.005, { units: 'kilometers' });

    // 为网格点添加随机值
    const gridPoints = turf.featureCollection(
      grid.features.map(feature => 
        turf.point(turf.centroid(feature).geometry.coordinates, {
          value: Math.random() * 100,
          type: 'grid'
        })
      )
    );

    addSourceAndLayer('planepoints', gridPoints, 'circle', {
      'circle-radius': 2,
      'circle-color': [
        'interpolate',
        ['linear'],
        ['get', 'value'],
        0, '#0066cc',
        50, '#ffcc00',
        100, '#ff0000'
      ],
      'circle-opacity': 0.6
    });

    // 添加示例三角形和点
    const point = turf.point([116.4074, 39.9042]); // 北京坐标
    // "a", "b", and "c" values represent the values of the coordinates in order.
    const triangle = turf.polygon(
      [
        [
          [116.3, 39.8],   // 顶点 a
          [116.5, 39.8],   // 顶点 b  
          [116.4, 40.0],   // 顶点 c
          [116.3, 39.8],   // 闭合
        ],
      ],
      {
        a: 11,
        b: 122,
        c: 44,
      },
    );

    const zValue = turf.planepoint(point, triangle);
    point.properties.zValue = zValue;

    console.log({zValue});

    // 将三角形添加到地图
    addSourceAndLayer('example-triangle', turf.featureCollection([triangle]), 'fill', {
      'fill-color': '#ff6600',
      'fill-opacity': 0.6,
      'fill-outline-color': '#ffffff',
      'fill-outline-width': 2
    });

    // 添加三角形顶点
    const triangleVertices = turf.featureCollection([
      turf.point([116.3, 39.8], { value: 11, name: '顶点A (a=11)' }),
      turf.point([116.5, 39.8], { value: 122, name: '顶点B (b=122)' }),
      turf.point([116.4, 40.0], { value: 44, name: '顶点C (c=44)' })
    ]);

    addSourceAndLayer('triangle-vertices', triangleVertices, 'circle', {
      'circle-radius': 8,
      'circle-color': '#00cc66',
      'circle-stroke-width': 2,
      'circle-stroke-color': '#ffffff'
    });

    // 添加测试点
    addSourceAndLayer('test-point', turf.featureCollection([point]), 'circle', {
      'circle-radius': 10,
      'circle-color': '#ff0000',
      'circle-stroke-width': 3,
      'circle-stroke-color': '#ffffff'
    });
  };
