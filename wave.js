(() => {
  let observedCanvas;
  let resizeObserver;

  function paint(canvas) {
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2.5);
    const width = bounds.width;
    const height = bounds.height;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.scale(ratio, ratio);
    const scale = Math.min(width / 8.25, height / 4.1);
    const cx = width / 2;
    const cy = height * 0.54;
    const project = (x, y, z = 0) => [
      cx + scale * (x + y * 0.54),
      cy + scale * (y * 0.42 - x * 0.13 - z * 1.52)
    ];
    const amplitude = (x, y) =>
      Math.exp(-0.27 * x * x - 0.53 * y * y) * Math.cos(3.05 * x - 0.36 * y);
    function segment(a, b) {
      ctx.moveTo(...a);
      ctx.lineTo(...b);
    }

    // A flat reference grid makes both positive and negative amplitudes visible.
    ctx.strokeStyle = "rgba(126,207,162,0.20)";
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    for (let x = -3; x <= 3; x += 0.5) {
      segment(project(x, -1.9, -0.78), project(x, 1.9, -0.78));
    }
    for (let y = -1.8; y <= 1.81; y += 0.4) {
      segment(project(-3, y, -0.78), project(3, y, -0.78));
    }
    ctx.stroke();

    // Paint in depth order so foreground contours occlude the back of the packet.
    const rows = 58;
    const columns = 116;
    let previous = null;
    for (let row = 0; row <= rows; row++) {
      const y = -1.88 + 3.76 * row / rows;
      const points = [];
      for (let col = 0; col <= columns; col++) {
        const x = -2.98 + 5.96 * col / columns;
        points.push(project(x, y, amplitude(x, y)));
      }
      if (previous) {
        ctx.beginPath();
        ctx.moveTo(...previous[0]);
        for (let i = 1; i <= columns; i++) ctx.lineTo(...previous[i]);
        for (let i = columns; i >= 0; i--) ctx.lineTo(...points[i]);
        ctx.closePath();
        ctx.fillStyle = "#0e2a22";
        ctx.fill();
        ctx.beginPath();
        for (let i = 0; i <= columns; i += 4) segment(previous[i], points[i]);
        ctx.strokeStyle = "rgba(136,237,159,0.44)";
        ctx.lineWidth = 0.68;
        ctx.stroke();
      }
      const stroke = ctx.createLinearGradient(cx - scale * 3.8, 0, cx + scale * 3.8, 0);
      stroke.addColorStop(0, "#517f69");
      stroke.addColorStop(0.33, "#85d99c");
      stroke.addColorStop(0.51, "#d0fba8");
      stroke.addColorStop(0.72, "#8cdca2");
      stroke.addColorStop(1, "#51836b");
      ctx.strokeStyle = stroke;
      ctx.lineWidth = row % 5 === 0 ? 1.05 : 0.75;
      ctx.beginPath();
      ctx.moveTo(...points[0]);
      for (let i = 1; i <= columns; i++) ctx.lineTo(...points[i]);
      ctx.stroke();
      previous = points;
    }
  }

  window.drawWave = () => {
    const canvas = document.getElementById("wave");
    if (canvas !== observedCanvas) {
      resizeObserver?.disconnect();
      observedCanvas = canvas;
      if (canvas && typeof ResizeObserver !== "undefined") {
        resizeObserver = new ResizeObserver(() => paint(canvas));
        resizeObserver.observe(canvas);
      }
    }
    if (canvas) paint(canvas);
  };
})();
