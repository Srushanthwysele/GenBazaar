import { useEffect, useRef, useState } from "react";

export default function PhotoCrop({ source, apply, cancel }) {
  const canvas = useRef(null);
  const drag = useRef(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({x:.5,y:.5});
  const side = Math.min(source.naturalWidth,source.naturalHeight) / zoom;
  const dx = source.naturalWidth - side, dy = source.naturalHeight - side;
  useEffect(() => {
    const el = canvas.current;
    el.getContext("2d").drawImage(source, dx * offset.x, dy * offset.y, side, side, 0, 0, el.width, el.height);
  }, [source, dx, dy, offset, side]);

  function move(x,y) {
    const clamp = v => Math.max(0, Math.min(1,v));
    setOffset({x:clamp(x),y:clamp(y)});
  }

  return <>
    <canvas ref={canvas} width="768" height="768" tabIndex={0}
      aria-label="Drag the photo or use the arrow keys to position it"
      onPointerDown={e => {
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = {x:e.clientX,y:e.clientY,offset};
      }}
      onLostPointerCapture={() => { drag.current = null; }}
      onPointerMove={e => {
        const start = drag.current;
        if (!start) return;
        const scale = side / e.currentTarget.clientWidth;
        move(dx ? start.offset.x + (start.x-e.clientX)*scale/dx : .5,
          dy ? start.offset.y + (start.y-e.clientY)*scale/dy : .5);
      }}
      onKeyDown={e => {
        if (!e.key.startsWith("Arrow")) return;
        e.preventDefault();
        move(offset.x + (e.key === "ArrowLeft" ? .05 : e.key === "ArrowRight" ? -.05 : 0),
          offset.y + (e.key === "ArrowUp" ? .05 : e.key === "ArrowDown" ? -.05 : 0));
      }} />
    <label>Zoom <input type="range" min="1" max="4" step=".05" value={zoom} onChange={e => setZoom(Number(e.target.value))} /></label>
    <div className="image-search-options">
      <button type="button" onClick={cancel}>Cancel</button>
      <button type="button" className="image-search-primary" onClick={() => apply(canvas.current)}>Apply crop</button>
    </div>
  </>;
}
