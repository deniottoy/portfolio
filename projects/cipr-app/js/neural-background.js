(() => {
  const root = document.documentElement;
  if (!root.hasAttribute('data-portfolio-embedded')) return;

  const stage = document.querySelector('.device-stage');
  if (!stage) return;

  // Trace the existing branches in neural-background.png (1536 × 1024).
  const branches = [
    [[33, 20], [54, 43], [71, 79], [94, 112], [108, 157], [112, 210]],
    [[112, 210], [138, 181], [165, 162], [224, 146], [262, 121], [292, 89], [321, 46], [374, 19]],
    [[106, 55], [94, 77], [90, 101], [105, 138], [109, 167], [112, 210], [98, 256], [67, 296], [50, 327]],
    [[112, 210], [159, 210], [199, 222], [245, 240], [272, 245], [303, 236], [374, 199]],
    [[112, 210], [99, 254], [103, 277], [126, 305], [175, 327], [101, 368], [57, 392]],
    [[0, 600], [27, 619], [81, 644], [106, 619], [106, 592]],
    [[54, 675], [74, 713], [82, 747], [76, 772], [56, 810], [91, 787], [123, 758], [162, 715], [209, 694], [242, 682], [272, 667]],
    [[56, 810], [105, 799], [136, 806], [167, 814], [228, 845], [255, 817], [284, 803]],
    [[56, 810], [86, 839], [125, 860], [174, 879], [214, 898], [248, 941], [296, 971], [331, 975], [379, 958], [430, 924]],
    [[56, 810], [44, 846], [43, 865], [53, 890], [71, 916], [91, 944], [80, 974], [70, 985]],
    [[1262, 34], [1285, 57], [1326, 70], [1360, 79], [1403, 113], [1441, 131], [1462, 162]],
    [[1462, 162], [1472, 136], [1475, 113], [1467, 87], [1460, 66], [1460, 46], [1482, 23]],
    [[1095, 197], [1124, 195], [1169, 212], [1218, 224], [1263, 216], [1304, 207], [1357, 183], [1399, 166], [1462, 162]],
    [[1462, 162], [1473, 199], [1479, 238], [1466, 273], [1434, 304], [1400, 322], [1433, 370], [1482, 434]],
    [[1482, 434], [1464, 476], [1457, 509], [1488, 560], [1473, 609], [1450, 669]],
    [[1169, 762], [1219, 733], [1269, 735], [1324, 749], [1362, 763], [1392, 771], [1444, 811], [1483, 838]],
    [[1366, 665], [1450, 669], [1470, 693], [1475, 715], [1478, 745], [1489, 793], [1483, 838]],
    [[1483, 838], [1445, 851], [1405, 880], [1357, 880], [1299, 923], [1246, 943], [1210, 950], [1186, 967], [1153, 999]],
    [[1405, 880], [1355, 905], [1299, 923], [1257, 921], [1224, 895]],
    [[1483, 838], [1482, 876], [1472, 909], [1457, 943], [1464, 976], [1501, 1003]]
  ];

  const particles = branches.map((points, index) => {
    const distances = [0];
    for (let i = 1; i < points.length; i++) {
      distances.push(distances[i - 1] + Math.hypot(
        points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]
      ));
    }
    return {
      points, distances,
      length: distances[distances.length - 1],
      speed: 40 + (index % 5) * 5,
      phase: (index * 0.381966) % 1,
      emphasis: 0
    };
  });
  const anchors = [...new Map(branches.flatMap(points => [
    points[0], points[points.length - 1]
  ]).map(point => [point.join(','), { point, emphasis: 0 }])).values()];

  const canvas = document.createElement('canvas');
  canvas.className = 'neural-background';
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  stage.prepend(canvas);

  const compact = matchMedia('(max-width: 440px)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let width = 0, height = 0, scale = 1, offsetX = 0, offsetY = 0;
  let pointer = null, previousTime = 0, frame = 0;
  let accent = '';

  function updateColor() {
    accent = getComputedStyle(root).getPropertyValue('--accent').trim();
  }

  function pointAlong(particle, progress) {
    const distance = progress * particle.length;
    const { points, distances } = particle;
    let i = 1;
    while (i < distances.length - 1 && distances[i] < distance) i++;
    const fraction = (distance - distances[i - 1]) / (distances[i] - distances[i - 1]);
    return [
      points[i - 1][0] + (points[i][0] - points[i - 1][0]) * fraction,
      points[i - 1][1] + (points[i][1] - points[i - 1][1]) * fraction
    ];
  }

  function drawTrail(particle, progress, opacity) {
    const tailLength = Math.min(progress, 16 / (particle.length * scale));
    const tailStart = progress - tailLength;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    const segments = 5;
    let previous = pointAlong(particle, tailStart);
    for (let i = 1; i <= segments; i++) {
      const current = pointAlong(particle, tailStart + tailLength * i / segments);
      ctx.globalAlpha = opacity * 0.56 * i / segments;
      ctx.beginPath();
      ctx.moveTo(offsetX + previous[0] * scale, offsetY + previous[1] * scale);
      ctx.lineTo(offsetX + current[0] * scale, offsetY + current[1] * scale);
      ctx.stroke();
      previous = current;
    }
  }

  function drawNode(node, point, opacity, stationary, easing) {
    const x = offsetX + point[0] * scale;
    const y = offsetY + point[1] * scale;
    const distance = pointer ? Math.hypot(x - pointer.x, y - pointer.y) : Infinity;
    const target = Math.max(0, 1 - distance / 85);
    node.emphasis += (target - node.emphasis) * easing;
    if (Math.abs(target - node.emphasis) < 0.005) node.emphasis = target;

    const emphasis = node.emphasis;
    const alpha = stationary ? emphasis * 0.82 : opacity * (0.94 + emphasis * 0.06);
    if (alpha < 0.005) return;
    const radius = (stationary ? 2 : 3.3) + emphasis * 4.5;

    ctx.fillStyle = accent;
    ctx.globalAlpha = alpha * 0.18;
    ctx.beginPath();
    ctx.arc(x, y, radius * 2.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#495463';
    ctx.lineWidth = 0.8;
    ctx.globalAlpha = alpha * 0.65;
    ctx.stroke();
  }

  function render(time) {
    frame = 0;
    if (!width || !height || compact.matches || document.hidden) {
      previousTime = 0;
      return;
    }
    const dt = previousTime ? Math.min(time - previousTime, 50) : 0;
    previousTime = time;
    const moving = !pointer && !reducedMotion.matches;
    const easing = reducedMotion.matches ? 1 : 1 - Math.exp(-dt / 110);

    ctx.clearRect(0, 0, width, height);
    for (const particle of particles) {
      if (moving) {
        particle.phase = (particle.phase + dt / 1000 * particle.speed / (particle.length * scale)) % 1;
      }
      const progress = particle.phase;
      const opacity = Math.min(1, progress * 9, (1 - progress) * 9);
      if (!reducedMotion.matches) drawTrail(particle, progress, opacity);
      drawNode(particle, pointAlong(particle, progress), opacity, false, easing);
    }
    for (const anchor of anchors) {
      drawNode(anchor, anchor.point, 1, true, easing);
    }
    ctx.globalAlpha = 1;
    frame = requestAnimationFrame(render);
  }

  function resize() {
    const bounds = stage.getBoundingClientRect();
    width = bounds.width;
    height = bounds.height;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    scale = Math.min(width / 1536, height / 1024);
    offsetX = (width - 1536 * scale) / 2;
    offsetY = (height - 1024 * scale) / 2;
    pointer = null;
    if (!frame) frame = requestAnimationFrame(render);
  }

  function trackPointer(event) {
    if (event.pointerType !== 'mouse' || event.target !== stage) {
      pointer = null;
      return;
    }
    const bounds = stage.getBoundingClientRect();
    pointer = { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
  }

  stage.addEventListener('pointerover', trackPointer);
  stage.addEventListener('pointermove', trackPointer);
  stage.addEventListener('pointerleave', () => { pointer = null; });
  stage.addEventListener('pointercancel', () => { pointer = null; });
  document.addEventListener('visibilitychange', () => {
    pointer = null;
    previousTime = 0;
    if (!document.hidden && !frame) frame = requestAnimationFrame(render);
  });
  compact.addEventListener('change', resize);
  new ResizeObserver(resize).observe(stage);
  new MutationObserver(updateColor).observe(root, {
    attributes: true,
    attributeFilter: ['data-accent', 'data-theme']
  });
  updateColor();
  resize();
})();
