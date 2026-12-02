import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import "./TitleRunner.css";

const jumpDuration = 1.04;
const jumpHeight = 82;
const finishTime = 13.2;
const obstacles = [
  { time: 3.0, width: 22, height: 25 },
  { time: 5.2, width: 27, height: 31 },
  { time: 7.5, width: 20, height: 34 },
  { time: 9.7, width: 29, height: 25 },
  { time: 11.8, width: 25, height: 34 },
];

function fitTitle(context, title, maxWidth) {
  if (context.measureText(title).width <= maxWidth) return title;

  let prefix = "";
  for (const character of title) {
    if (context.measureText(prefix + character + "…").width > maxWidth) break;
    prefix += character;
  }
  return prefix + "…";
}

export default function TitleRunner({ title, onFinish, onCancel }) {
  const headingId = useId();
  const dialogRef = useRef(null);
  const canvasRef = useRef(null);
  const jumpButtonRef = useRef(null);
  const jumpRef = useRef(null);
  const [result, setResult] = useState("");

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    jumpButtonRef.current?.focus({ preventScroll: true });
    return () => dialog.close();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas.getContext("2d");
    if (!context) {
      onFinish();
      return;
    }

    let width = 0;
    let height = 0;
    let playerText;
    let playerWidth;
    let font;
    let trackColor;
    let obstacleColor;
    let playerColor;
    let elapsed = 0;
    let lastFrame = null;
    let lastJump = -Infinity;
    let frame;
    let finishTimer;
    let ended = false;

    function resize() {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);

      const style = getComputedStyle(canvas);
      trackColor = style.getPropertyValue("--border").trim();
      obstacleColor = style.getPropertyValue("--muted").trim();
      playerColor = style.getPropertyValue("--accent").trim();
      font = `700 ${width < 360 ? 18 : 21}px ${style.fontFamily}`;
      context.font = font;
      playerText = fitTitle(context, title, Math.min(145, width * 0.4));
      playerWidth = context.measureText(playerText).width;
      drawCourse();
    }

    function drawCourse() {
      const ground = height - 31;
      const playerLeft = width < 360 ? 15 : 24;
      const playerRight = playerLeft + playerWidth;
      const speed = Math.max(210, width * 0.47);
      const jumpProgress = Math.min((elapsed - lastJump) / jumpDuration, 1);
      const lift = jumpHeight * 4 * jumpProgress * (1 - jumpProgress);
      let collision = false;

      context.clearRect(0, 0, width, height);
      context.fillStyle = trackColor;
      context.fillRect(0, ground, width, 1);
      context.fillRect(0, height - 3, width, 3);
      context.fillStyle = playerColor;
      context.fillRect(0, height - 3, width * Math.min(elapsed / finishTime, 1), 3);

      context.fillStyle = obstacleColor;
      for (const obstacle of obstacles) {
        const left = playerRight + (obstacle.time - elapsed) * speed;
        const right = left + obstacle.width;
        if (left >= width || right <= 0) continue;

        context.beginPath();
        context.roundRect(left, ground - obstacle.height, obstacle.width, obstacle.height, [5, 5, 0, 0]);
        context.fill();

        if (left < playerRight && right > playerLeft && lift < obstacle.height - 2) {
          collision = true;
        }
      }

      context.font = font;
      context.fillStyle = playerColor;
      context.textBaseline = "bottom";
      context.fillText(playerText, playerLeft, ground - lift);
      return collision;
    }

    function finish(message) {
      ended = true;
      setResult(message);
      finishTimer = window.setTimeout(onFinish, 650);
    }

    function tick(now) {
      if (lastFrame !== null) elapsed += Math.min((now - lastFrame) / 1000, 0.06);
      lastFrame = now;

      if (drawCourse()) {
        finish("碰到障碍了，正在打开编辑。");
      } else if (elapsed >= finishTime) {
        finish("跑完全程，正在打开编辑。");
      } else {
        frame = window.requestAnimationFrame(tick);
      }
    }

    jumpRef.current = () => {
      if (!ended && elapsed - lastJump >= jumpDuration) lastJump = elapsed;
    };

    const observer = new ResizeObserver(resize);
    resize();
    observer.observe(canvas);
    frame = window.requestAnimationFrame(tick);

    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(frame);
      window.clearTimeout(finishTimer);
      jumpRef.current = null;
    };
  }, [title, onFinish]);

  return (
    <dialog
      ref={dialogRef}
      className="title-runner"
      aria-labelledby={headingId}
      onCancel={event => {
        event.preventDefault();
        onCancel();
      }}
      onKeyDown={event => {
        const jumpKey = event.code === "Space" || event.key === "ArrowUp";
        const nativeButtonPress = event.code === "Space" && event.target.closest("button");
        if (jumpKey && !nativeButtonPress) {
          event.preventDefault();
          if (!event.repeat) jumpRef.current?.();
        }
      }}
    >
      <header className="title-runner__header">
        <h2 id={headingId}>文字跑酷</h2>
        <p>点场地，或按空格跳过障碍。</p>
      </header>
      <canvas
        ref={canvasRef}
        className="title-runner__course"
        role="img"
        aria-label={`跑酷角色：${title}`}
        onPointerDown={event => {
          if (event.isPrimary && event.button === 0) jumpRef.current?.();
        }}
      />
      <p className="title-runner__result" role="status">{result}</p>
      <div className="title-runner__actions">
        <button className="button button--quiet" type="button" onClick={onFinish}>
          直接修改
        </button>
        <button
          ref={jumpButtonRef}
          className="button button--primary"
          type="button"
          onClick={() => jumpRef.current?.()}
        >
          跳跃
        </button>
      </div>
    </dialog>
  );
}
