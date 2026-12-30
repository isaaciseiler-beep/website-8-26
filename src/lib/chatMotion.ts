/** The moments in the chat that move across more than one element. */

/** Where something was on the screen. */
export interface Spot { left: number; top: number; width: number; height: number }

const PAPER = ["#f4f4f2", "#e8b44c", "#d9664f", "#5e93c9", "#6fa978", "#b48ac4"];

/** One burst across the window, then gone. */
export function throwConfetti() {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext?.("2d");
  if (!context) return;
  const scale = Math.min(window.devicePixelRatio || 1, 2);
  const width = window.innerWidth, height = window.innerHeight;
  canvas.width = width * scale;
  canvas.height = height * scale;
  canvas.className = "ask-confetti";
  canvas.setAttribute("aria-hidden", "true");
  document.body.append(canvas);
  context.scale(scale, scale);
  const pieces = Array.from({ length: Math.min(150, Math.round(width / 8)) }, (_, index) => ({
    x: Math.random() * width, y: -20 - Math.random() * height * .55, fall: 210 + Math.random() * 190, drift: (Math.random() - .5) * 50,
    sway: 14 + Math.random() * 24, beat: 1.5 + Math.random() * 2, turn: Math.random() * 6, spin: (Math.random() - .5) * 7, tip: 3 + Math.random() * 6,
    wide: 6 + Math.random() * 4, tall: 9 + Math.random() * 6, round: index % 5 === 0, color: PAPER[index % PAPER.length],
  }));
  let start = 0;
  const draw = (now: number) => {
    start ||= now;
    const time = (now - start) / 1000;
    context.clearRect(0, 0, width, height);
    let falling = false;
    for (const piece of pieces) {
      const y = piece.y + piece.fall * time;
      if (y > height + 20) continue;
      falling = true;
      if (y < -20) continue;
      context.save();
      context.translate(piece.x + piece.drift * time + Math.sin(time * piece.beat + piece.turn) * piece.sway, y);
      context.rotate(piece.turn + piece.spin * time);
      // Paper turning over as it falls.
      context.scale(1, Math.cos(time * piece.tip + piece.turn));
      context.fillStyle = piece.color;
      if (piece.round) { context.beginPath(); context.arc(0, 0, piece.wide / 2, 0, 7); context.fill(); }
      else context.fillRect(-piece.wide / 2, -piece.tall / 2, piece.wide, piece.tall);
      context.restore();
    }
    if (falling) requestAnimationFrame(draw);
    else canvas.remove();
  };
  requestAnimationFrame(draw);
}
