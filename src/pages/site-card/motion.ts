import { glide, driftOf, homeOf, layoutRoll, letGo, openWidth, photoAt, rollRest, rollSizes } from "@/lib/photoRoll";
import { openAt } from "@/lib/photoFade";
import { startPointers } from "@/lib/pointers";
import { retypeSteps } from "@/lib/retype";

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const curve = (a, b, c) => (x) => {
    let t = x;
    for (let i = 0; i < 6; i++) {
      const u = 1 - t,
        f = 3 * u * u * t * a + 3 * u * t * t * c + t ** 3 - x,
        d = 3 * u * u * a + 6 * u * t * (c - a) + 3 * t * t * (1 - c);
      t -= f / (d || 1);
    }
    const u = 1 - t;
    return 3 * u * u * t * b + 3 * u * t * t + t ** 3;
  },
  bez = curve(0.45, 0.05, 0.2),
  turnPage = curve(0.3, 0.35, 0.3);

/** Draws and moves everything on the cards. Each one starts as it comes near the window and rests while it is out of sight.
 * `still` is for people who turn motion off: every card goes straight to how it ends. Returns what stops it all. */
export function startSiteCard(root: HTMLElement, still: boolean) {
  const stops: (() => void)[] = [],
    stop = new AbortController();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const $ = (s: string, e: ParentNode = root): any => e.querySelector(s);
  const watch = <T extends { disconnect(): void }>(observer: T) => {
    stops.push(() => observer.disconnect());
    return observer;
  };
  const nextFrame = (draw: FrameRequestCallback) =>
    requestAnimationFrame((t) => {
      if (!stop.signal.aborted) draw(t);
    });
  const later = (act: () => void, ms: number) =>
    window.setTimeout(() => {
      if (!stop.signal.aborted) act();
    }, ms);
  const wait = (ms: number) => new Promise<void>((r) => later(r, ms));
  const near = (s: string, start: () => void) => {
    const o = watch(
      new IntersectionObserver(
        (e) => {
          if (e[0].isIntersecting) {
            o.disconnect();
            start();
          }
        },
        { rootMargin: "500px 0px" },
      ),
    );
    o.observe($(s));
  };
  const once = (el, fn) => {
    const o = watch(
      new IntersectionObserver(
        (e) => {
          if (e[0].isIntersecting) {
            o.disconnect();
            fn();
          }
        },
        { threshold: 0.6 },
      ),
    );
    o.observe(el);
  };
  const run = (ms, step) =>
    new Promise<void>((done) => {
      let s;
      const f = (t) => {
        s ??= t;
        const p = clamp((t - s) / ms);
        step(p);
        if (p < 1) nextFrame(f);
        else done();
      };
      nextFrame(f);
    });
  const picture = (n) => {
    const i = new Image();
    i.src = `/site-card/${n}${innerWidth < 768 ? "-s" : ""}.webp`;
    return i;
  };
  // a canvas that redraws itself when its size or the theme changes
  const canvas = (fig, draw) => {
    const c = $("canvas", fig),
      g = c.getContext("2d");
    const size = () => {
      const d = Math.min(devicePixelRatio || 1, 2),
        W = c.clientWidth,
        H = c.clientHeight;
      c.width = W * d;
      c.height = H * d;
      g.setTransform(d, 0, 0, d, 0, 0);
      draw(g, W, H, getComputedStyle(fig).color, d);
    };
    watch(new ResizeObserver(size)).observe(c);
    watch(new MutationObserver(size)).observe(document.documentElement, { attributes: true });
  };

  near("#card-move", () => {
    // the model: 675 squares, one per megabyte. Row by row, each falls in one unbroken curve, and the cloud floats up as it empties.
    const fig = $("#card-move"),
      N = 675,
      PUFFS = [
        [-0.3, 0.1, 0.17],
        [-0.13, -0.01, 0.19],
        [0.1, -0.05, 0.25],
        [0.31, 0.09, 0.18],
      ],
      LANES = [
        [-9, -1, 0],
        [-3, 1, 0.17],
        [3, -1, 0.21],
        [9, 1, 0.05],
      ];
    let g,
      W,
      H,
      ink,
      A = [],
      B = [],
      D = [],
      u,
      st,
      S,
      x,
      cy,
      top,
      foot,
      p = 0,
      to = 0,
      frame = 0,
      last = 0,
      clock = 0,
      flow = 0,
      seen = false,
      used = false;
    const sq = (X, Y, s = S) => {
      g.beginPath();
      g.roundRect(X - s / 2, Y - s / 2, s, s, s * 0.22);
      g.fill();
    };
    // how far inside the cloud a point is
    const inside = (X, Y) => {
      let d = -1;
      for (const [m, n, r] of PUFFS) d = Math.max(d, r - Math.hypot(X - m, Y - n));
      if (X > -0.3 && X < 0.31 && Y > 0.05) d = Math.max(d, Math.min(0.27 - Y, 0.2));
      return Math.min(d, 0.27 - Y);
    };
    const ease = (t) => t * t * t * (t * (t * 6 - 15) + 10);
    const draw = () => {
      if (!g) return;
      const lift = ease(p) * st * 1.6,
        end = foot - lift,
        gap = top - end;
      g.clearRect(0, 0, W, H);
      g.fillStyle = ink;
      g.globalAlpha = 0.13;
      for (const [X, Y] of A) sq(X, Y - lift);
      for (const [X, Y] of B) sq(X, Y);
      g.globalAlpha = 0.92;
      for (let i = 0; i < N; i++) {
        const k = ease(clamp((p - D[i] * 0.5) / 0.5)),
          [x0, y0] = A[i],
          [x1, y1] = B[i];
        sq(x0 + (x1 - x0) * k, y0 - lift + (y1 - y0 + lift) * k);
      }
      // Questions go up and answers come down, one square at a time, each in its own lane.
      if (flow > 0.01)
        for (const [n, side, shift] of LANES)
          for (let j = 0; j < 3; j++) {
            const k = (clock * 0.3 + shift + j / 3) % 1,
              d = gap * k;
            g.globalAlpha = 0.92 * flow * ease(clamp(Math.min(k, 1 - k) * 6));
            sq(x + n * st, side < 0 ? top - d : end + d);
          }
      g.globalAlpha = 1;
    };
    const step = (t) => {
      const s = Math.min(0.034, (t - last) / 1000);
      last = t;
      clock += s;
      const d = Math.sign(to - p);
      if (d) p = clamp(p + (d * s) / 1.9, Math.min(p, to), Math.max(p, to));
      flow += ((p === 0 && to === 0 ? 1 : 0) - flow) * Math.min(1, s * 6);
      draw();
      frame = seen && !document.hidden ? nextFrame(step) : 0;
    };
    const wake = () => {
      if (still) {
        p = to;
        flow = 1 - to;
        draw();
        return;
      }
      if (!frame && seen) {
        last = performance.now();
        frame = nextFrame(step);
      }
    };
    canvas(fig, (c, w, h, d) => {
      g = c;
      W = w;
      H = h;
      ink = d;
      u = Math.min(W * 0.96, H / 1.56);
      x = W / 2;
      // the largest grid that still fits 675 squares in the cloud, keeping the ones furthest from its edge
      let lo = 0.012,
        hi = 0.04,
        best;
      for (let k = 0; k < 22; k++) {
        const s = (lo + hi) / 2,
          q = [];
        for (let Y = 0.27 - s * 0.5; Y > -0.4; Y -= s)
          for (let X = -24.5 * s; X < 0.55; X += s) {
            const e = inside(X, Y);
            if (e >= s * 0.38) q.push([X, Y, e]);
          }
        if (q.length >= N) {
          best = [s, q];
          lo = s;
        } else hi = s;
      }
      st = best[0] * u;
      S = st * 0.8;
      cy = 0.3 * u + st * 3.4;
      foot = cy + 0.27 * u + st * 0.9;
      top = H - 26.2 * st;
      const cloud = best[1]
          .sort((a, b) => b[2] - a[2])
          .slice(0, N)
          .map(([X, Y]) => [x + X * u, cy + Y * u]),
        laptop = Array.from({ length: N }, (_, i) =>
          i < 609 ? [x + ((i % 29) - 14) * st, top + (Math.floor(i / 29) + 1.2) * st] : [x + (((i - 609) % 33) - 16) * st, top + (Math.floor((i - 609) / 33) + 23.85) * st],
        );
      // both are read from the bottom row up, so the lowest row of the cloud becomes the lowest row of the laptop
      const mix = (i) => (i * 0.618034) % 1,
        rows = (pts) => {
          const m = new Map();
          for (const q of pts) {
            const k = Math.round((q[1] / st) * 2);
            if (m.has(k)) m.get(k).push(q);
            else m.set(k, [q]);
          }
          return [...m].sort((a, b) => b[0] - a[0]).map((r) => r[1].sort((a, b) => a[0] - b[0]));
        };
      const from = rows(cloud).flatMap((r) =>
          r
            .map((q, i) => [mix(i), q])
            .sort((a, b) => a[0] - b[0])
            .map((q) => q[1]),
        ),
        into = rows(laptop);
      A = [];
      B = [];
      D = [];
      into.forEach((r, n) => {
        A.push(...from.splice(0, r.length).sort((a, b) => a[0] - b[0]));
        B.push(...r);
        r.forEach((_, i) => D.push((n / (into.length - 1)) * 0.8 + mix(i * 7 + n * 3) * 0.2));
      });
      draw();
    });
    const send = (n) => {
        to = n;
        wake();
      },
      press = () => {
        used = true;
        send(to ? 0 : 1);
      };
    fig.onclick = press;
    fig.onkeydown = (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        press();
      }
    };
    watch(
      new IntersectionObserver((e) => {
        seen = e[0].isIntersecting;
        if (seen) wake();
      }),
    ).observe(fig);
    document.addEventListener(
      "visibilitychange",
      () => {
        if (!document.hidden) wake();
      },
      { signal: stop.signal },
    );
    // It goes back and forth by itself until someone takes over.
    once(fig, async () => {
      if (still) return;
      wake();
      while (!used) {
        await wait(8000);
        if (!used && seen && !document.hidden) send(to ? 0 : 1);
      }
    });
  });
  once($("#card-kept"), () => $("#card-kept").classList.add("in"));
  near("#card-motion", () => {
    // motion: the row on the site's own spring, and the site's own page change
    const fig = $("#card-motion"),
      box = $("#card-roll"),
      track = $(".track", box),
      ids = "22 26 15 31 13 11 43 33 32 28 42 01 41 12 07 38".split(" "),
      n = ids.length,
      start = 3;
    const pics = ids.map((id) => {
      const i = picture(id);
      i.alt = "";
      i.draggable = false;
      track.append(i);
      return i;
    });
    let size = rollSizes(1, n),
      m = { at: start, speed: 0, open: openAt(start, n) },
      to = start,
      frame = 0,
      last = 0,
      drag = null,
      used = false,
      swiped = false;
    const draw = () => {
      const full = openWidth(size);
      track.style.transform = `translateX(${-driftOf(m.open, size)}px)`;
      layoutRoll(m.open, size).forEach((s, i) => {
        const l = s.x - homeOf(i, size);
        pics[i].style.clipPath = `inset(0 ${full - l - s.width}px 0 ${l}px)`;
      });
    };
    const step = (t) => {
      const s = Math.min(0.034, (t - last) / 1000);
      last = t;
      m = glide(m, to, s);
      if (Math.abs(m.speed) < 0.004 && m.open[to] > 0.9996) {
        m = { at: to, speed: 0, open: openAt(to, n) };
        frame = 0;
        draw();
        return;
      }
      draw();
      frame = nextFrame(step);
    };
    const go = (i) => {
      to = clamp(i, 0, n - 1);
      if (still) {
        m = { at: to, speed: 0, open: openAt(to, n) };
        draw();
        return;
      }
      if (!frame) {
        last = performance.now();
        frame = nextFrame(step);
      }
    };
    watch(
      new ResizeObserver(() => {
        size = rollSizes(fig.clientWidth, n);
        const full = openWidth(size);
        pics.forEach((p, i) => {
          p.style.width = full + "px";
          p.style.left = homeOf(i, size) + "px";
        });
        draw();
      }),
    ).observe(fig);
    const point = (e) => {
      const i = photoAt(e.clientX - box.getBoundingClientRect().left, to, size);
      if (i !== to) go(i);
    };
    box.onpointermove = (e) => {
      if (e.pointerType === "mouse") {
        used = true;
        point(e);
        return;
      }
      if (!drag) return;
      const d = e.clientX - drag.x;
      if (!drag.on && Math.abs(d) < 7) return;
      used = true;
      if (!drag.on) {
        drag.on = true;
        drag.at = m.at;
        drag.x = e.clientX;
        cancelAnimationFrame(frame);
        frame = 0;
        box.setPointerCapture(e.pointerId);
        return;
      }
      const reach = openWidth(size) - size.slim + (homeOf(1, size) * (n - size.shown)) / (n - 1),
        at = clamp(drag.at - d / reach, 0, n - 1),
        v = (((drag.last - e.clientX) / reach) * 1000) / Math.max(4, e.timeStamp - drag.t);
      drag.v = drag.v * 0.4 + v * 0.6;
      drag.last = e.clientX;
      drag.t = e.timeStamp;
      m = { at, speed: 0, open: openAt(at, n) };
      draw();
    };
    box.onpointerdown = (e) => {
      swiped = false;
      if (e.pointerType !== "mouse") drag = { x: e.clientX, last: e.clientX, t: e.timeStamp, from: to, at: m.at, v: 0, on: false };
    };
    box.onpointerup = box.onpointercancel = (e) => {
      const d = drag;
      drag = null;
      if (!d || !d.on) return;
      swiped = true;
      const v = e.timeStamp - d.t < 90 ? d.v : 0,
        end = rollRest(m.at, v, d.from, n);
      m = letGo(m.at, v, end, n);
      go(end);
    };
    // Turning the page: always down, a third of a second. The row takes turns with two whole photos.
    const win = $(".win", fig),
      band = $(".band", fig),
      under = $("#card-under"),
      over = $("#card-over"),
      whole = ["23", "11"].map((id) => {
        const i = picture(id);
        i.alt = "";
        i.className = "fill";
        i.draggable = false;
        return i;
      }),
      order = [box, whole[0], box, whole[1]];
    let at = 0,
      busy = false,
      again = false;
    const set = (q) => {
      win.style.transform = band.style.transform = `translateY(${(q - 1) * 100}%)`;
      over.style.transform = `translateY(${(1 - q) * 300}%)`;
    };
    const turn = async () => {
      if (busy) {
        again = true;
        return;
      }
      busy = true;
      at = (at + 1) % 4;
      over.replaceChildren(order[at]);
      await run(still ? 1 : 320, (k) => set(turnPage(k)));
      under.replaceChildren(order[at]);
      set(0);
      busy = false;
      if (again) {
        again = false;
        turn();
      }
    };
    const press = () => {
      used = true;
      turn();
    };
    fig.onclick = () => {
      if (!swiped) press();
      swiped = false;
    };
    fig.onkeydown = (e) => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (d) {
        used = true;
        e.preventDefault();
        go(to + d);
      } else if (e.key === "Enter") {
        e.preventDefault();
        press();
      }
    };
    // By itself the row goes from one photo to the next, slowly, to one end and back. It waits while someone is using it, and carries on once they stop.
    let seen = false,
      held = false,
      way = 1;
    watch(new IntersectionObserver((e) => (seen = e[0].isIntersecting), { threshold: 0.3 })).observe(fig);
    box.addEventListener("pointerenter", (e) => (held = e.pointerType === "mouse"));
    box.addEventListener("pointerleave", () => {
      held = false;
      used = true;
    });
    once(fig, async () => {
      if (still) return;
      await Promise.all(pics.map((p) => p.decode().catch(() => {})));
      while (!stop.signal.aborted) {
        await wait(1500);
        if (used) {
          used = false;
          await wait(2500);
        }
        if (used || held || drag || frame || busy || !seen || document.hidden || order[at] !== box) continue;
        if (!pics[to + way]) way = -way;
        const from = to;
        to += way;
        const aim = to;
        await run(2200, (k) => {
          if (used || held || drag || frame || to !== aim) return;
          const p = from + (aim - from) * k * k * k * (k * (k * 6 - 15) + 10);
          m = { at: p, speed: 0, open: openAt(p, n) };
          draw();
        });
        // Someone took over and left it between two photos.
        if (!frame && !drag && !Number.isInteger(m.at)) go(to);
      }
    });
  });
  near("#card-ink", () => {
    // Inkling: 24 stored layers. The middle twelve are used three times, so 48 run.
    const fig = $("#card-ink"),
      [store, runs] = fig.querySelectorAll(".bars"),
      label = fig.querySelectorAll("p")[1],
      mid = (i) => i > 5 && i < 18,
      bar = (box, i) => {
        const b = document.createElement("i");
        if (mid(i)) b.className = "mid";
        box.append(b);
        return b;
      };
    const from = [
        ...Array(6).keys(),
        ...Array(36)
          .fill(0)
          .map((_, i) => 6 + (i % 12)),
        ...Array(6)
          .fill(0)
          .map((_, i) => 18 + i),
      ],
      top = Array.from({ length: 24 }, (_, i) => bar(store, i)),
      low = from.map((n, i) => {
        const b = bar(runs, n);
        if (i === 18 || i === 30) b.classList.add("gap");
        return b;
      });
    let acts = [];
    // The 24 come down as one piece. Then the middle twelve slide out from under themselves, like a drawer, once and once more.
    const curve = "cubic-bezier(.65,0,.2,1)",
      pass = low.map((_, i) => (i < 18 ? 0 : i < 30 ? 1 : 2));
    low.forEach((b, i) => (b.style.zIndex = String(i < 18 ? 4 : i < 30 ? 3 : i < 42 ? 2 : 1)));
    let turn = 0;
    const play = async () => {
      if (still) return;
      const my = ++turn;
      if (acts.length) {
        label.style.opacity = 0;
        await Promise.all(low.map((b) => b.animate({ opacity: 0 }, { duration: 360, easing: "ease-in-out", fill: "forwards" }).finished));
        if (my !== turn) return;
      }
      low.forEach((b) => b.getAnimations().forEach((a) => a.cancel()));
      label.style.opacity = 0;
      const a = top.map((b) => b.getBoundingClientRect()),
        c = low.map((b) => b.getBoundingClientRect()),
        pitch = c[1].left - c[0].left;
      const at = (i) => c[i].left - c[0].left;
      fig.style.setProperty("--gap", pitch - c[0].width + "px");
      acts = low.map((b, i) => {
        const n = from[i],
          far = pass[i],
          home = n * pitch,
          mine = at(i),
          half = far === 2 ? (i < 42 ? at(i - 12) : at(30) + (i - 42) * pitch) : mine,
          t = { delay: 300, fill: "backwards" as const },
          to = (x, y = 0) => `translate(${x - mine}px,${y}px)`;
        b.animate({ opacity: [0, 1] }, { ...t, duration: 380, easing: "ease-in-out" });
        return b.animate(
          [
            { transform: to(home + a[0].left - c[0].left, a[n].top - c[i].top), easing: curve },
            { transform: to(home), offset: 0.34, easing: curve },
            { transform: to(half), offset: 0.67, easing: curve },
            { transform: "none" },
          ],
          { ...t, duration: 3600 },
        );
      });
      await wait(1450);
      if (my === turn) label.style.opacity = "";
    };
    fig.onclick = play;
    fig.onkeydown = (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        play();
      }
    };
    once(fig, play);
  });
  near("#card-chat", () => {
    // the chat: one question at a time glides to the stop that answers it, and its path lights up behind it
    const fig = $("#card-chat"),
      list = $("ul", fig),
      stops = [...list.children],
      plan = [0, 2, 1, 0, 1, 2],
      TIME = [1.5, 1.9, 3.6],
      TAIL = 0.45;
    let g,
      W,
      H,
      ink,
      size,
      paths = [],
      runs = [],
      last = 0,
      frame = 0,
      seen = false,
      n = 0;
    const at = (q, k) => {
      const v = clamp(k) * 200,
        i = Math.min(199, Math.floor(v)),
        f = v - i;
      return [q[i][0] + (q[i + 1][0] - q[i][0]) * f, q[i][1] + (q[i + 1][1] - q[i][1]) * f];
    };
    const draw = () => {
      if (!g) return;
      g.clearRect(0, 0, W, H);
      g.strokeStyle = g.fillStyle = ink;
      g.lineWidth = 2;
      g.lineJoin = "round";
      g.lineCap = "butt";
      g.globalAlpha = 0.16;
      paths.forEach((q) => {
        g.beginPath();
        q.forEach((v, i) => (i ? g.lineTo(...v) : g.moveTo(...v)));
        g.stroke();
      });
      // Each answer has a square waiting. One arrives, it lights up, then settles back.
      const soft = (v) => v * v * (3 - 2 * v),
        lit = [0, 0, 0];
      for (const { r, t } of runs) {
        const q = paths[r],
          k = bez(clamp(t)),
          after = (t - 1) * TIME[r],
          from = k - TAIL * (1 - soft(clamp(after / 0.6)));
        if (after < 0.6)
          for (let i = 0; i < 48; i++) {
            const a = from + ((k - from) * i) / 48,
              b = from + ((k - from) * (i + 1)) / 48;
            if (b <= 0) continue;
            g.globalAlpha = (i / 48) ** 1.6;
            g.beginPath();
            g.moveTo(...at(q, a));
            g.lineTo(...at(q, b));
            g.stroke();
          }
        if (after < 0) {
          const [x, y] = at(q, k);
          g.globalAlpha = soft(clamp(t * 6));
          g.beginPath();
          g.roundRect(x - size / 2, y - size / 2, size, size, size * 0.22);
          g.fill();
        } else lit[r] = Math.max(lit[r], 1 - soft(clamp((after - 0.5) / 0.9)));
      }
      paths.forEach((q, i) => {
        const [x, y] = q[200];
        g.globalAlpha = 0.3 + 0.7 * lit[i];
        if (!runs.some((o) => o.r === i && o.t < 1 && o.t > 0.7)) g.clearRect(x - size / 2, y - size / 2, size + 1, size);
        g.beginPath();
        g.roundRect(x - size / 2, y - size / 2, size, size, size * 0.22);
        g.fill();
      });
      g.globalAlpha = 1;
      stops.forEach((e, j) => (e.style.opacity = 0.7 + 0.3 * Math.max(lit[j], ...runs.filter((o) => o.r === j && o.t < 1).map((o) => soft(clamp(1 - ((1 - o.t) * TIME[j]) / 0.3))))));
    };
    const add = () => {
      runs.push({ r: plan[n], t: 0 });
      n = (n + 1) % plan.length;
    };
    const step = (t) => {
      const s = Math.min(0.034, (t - last) / 1000);
      last = t;
      for (const o of runs) o.t += s / TIME[o.r];
      runs = runs.filter((o) => (o.t - 1) * TIME[o.r] < 1.5);
      const o = runs.at(-1);
      if (!o || (o.t - 1) * TIME[o.r] > 0.45) add();
      draw();
      frame = seen && !document.hidden ? nextFrame(step) : 0;
    };
    const wake = () => {
      if (still) {
        runs = [{ r: 0, t: 1 }];
        draw();
        return;
      }
      if (!frame && seen) {
        last = performance.now();
        frame = nextFrame(step);
      }
    };
    canvas(fig, (a, b, c, d) => {
      g = a;
      W = b;
      H = c;
      ink = d;
      size = W < 560 ? 10 : 14;
      const x0 = size / 2,
        x1 = list.offsetLeft - (W < 560 ? 14 : 28),
        mid = stops[1].offsetTop + stops[1].offsetHeight / 2;
      paths = stops.map((e) => {
        const y1 = e.offsetTop + e.offsetHeight / 2,
          raw = [],
          far = [0];
        for (let i = 0; i <= 600; i++) {
          const t = i / 600,
            v = t < 0.2 ? 0 : (t - 0.2) / 0.8;
          raw.push([x0 + (x1 - x0) * t, mid + (y1 - mid) * v * v * v * (v * (v * 6 - 15) + 10)]);
          if (i) far.push(far[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
        }
        let j = 0;
        return Array.from({ length: 201 }, (_, i) => {
          const w = (far[600] * i) / 200;
          while (j < 600 && far[j] < w - 1e-6) j++;
          return raw[j];
        });
      });
      draw();
    });
    watch(
      new IntersectionObserver((e) => {
        seen = e[0].isIntersecting;
        if (seen) wake();
      }),
    ).observe(fig);
    document.addEventListener(
      "visibilitychange",
      () => {
        if (!document.hidden) wake();
      },
      { signal: stop.signal },
    );
  });
  near("#card-num", () => {
    // the local model's check: each number and name it wrote is looked up in the notes
    const fig = $("#card-num"),
      svg = $("svg", fig),
      [notes, says, see] = fig.querySelectorAll("div"),
      [n0, n1] = notes.querySelectorAll("b"),
      [m0, m1] = says.querySelectorAll("b"),
      out = $("p", see),
      NS = "http://www.w3.org/2000/svg";
    let turn = 0,
      right = false,
      timer;
    const link = (a, b) => {
      const r = fig.getBoundingClientRect(),
        p = a.getBoundingClientRect(),
        q = b.getBoundingClientRect(),
        x = p.left + p.width / 2 - r.left,
        e = document.createElementNS(NS, "path");
      e.setAttribute("d", `M${x} ${p.top - r.top - 6}V${q.bottom - r.top + 6}`);
      e.setAttribute("pathLength", "1");
      e.style.strokeDasharray = "1";
      e.style.strokeDashoffset = "1";
      svg.append(e);
      return e;
    };
    const play = async () => {
      const mine = ++turn,
        w = async (ms) => {
          await wait(still ? 0 : ms);
          return mine !== turn;
        };
      clearTimeout(timer);
      says.style.opacity = see.style.opacity = svg.style.opacity = 0;
      [n0, n1].forEach((b) => (b.className = ""));
      if (await w(650)) return;
      svg.replaceChildren();
      svg.style.opacity = 1;
      m0.className = m1.className = "";
      m0.textContent = right ? "20" : "25";
      says.style.opacity = 1;
      if (await w(900)) return;
      const grow = async (a, b, ok) => {
        const e = link(a, b);
        await run(still ? 1 : 900, (k) => (e.style.strokeDashoffset = String(1 - bez(k))));
        if (mine !== turn) return;
        a.className = ok ? "ok" : "no";
        if (ok) b.className = "ok";
        else {
          b.className = "ok";
          e.setAttribute("class", "no");
        }
      };
      const one = grow(m0, n0, right);
      if (await w(350)) return;
      await Promise.all([one, grow(m1, n1, true)]);
      if (await w(700)) return;
      out.textContent = right ? "Isaac taught 20 educators in Taiwan" : "I’m not sure about that part.";
      see.style.opacity = 1;
      if (!still)
        timer = later(() => {
          if (mine === turn && seen) {
            right = !right;
            play();
          }
        }, 3800);
    };
    let seen = false,
      begun = false;
    watch(
      new IntersectionObserver(
        (e) => {
          seen = e[0].isIntersecting;
          if (seen && begun) {
            right = false;
            play();
          }
        },
        { threshold: 0.5 },
      ),
    ).observe(fig);
    watch(new ResizeObserver(() => svg.replaceChildren())).observe(fig);
    fig.onclick = () => {
      right = !right;
      play();
    };
    once(fig, () => {
      begun = true;
      play();
    });
  });
  near("#card-term", () => {
    // terminal: the real line for each app, then a photo from the site, printed in characters
    const fig = $("#card-term"),
      card = fig.closest(".card"),
      app = $(".shell-bar span", card),
      caret = $(".caret", card),
      next = $(".next", card),
      line = $("pre b", card),
      [says, photo] = card.querySelectorAll("pre span"),
      [mark, , mark2] = card.querySelectorAll("pre .a, pre .say"),
      reply = $("pre .say", card),
      tabs = $(".who", card),
      asks = "Who is Isaac Seiler?",
      answer = "Isaac Seiler is a generalist who works in operations at Summation, an AI company.",
      shot = "Show me a photo",
      ids = ["11", "39", "41"];
    const apps = ["claude", "codex", "zsh"];
    const lines = ["claude mcp add -s user -t http isaac https://seiler.page/mcp", "codex mcp add isaac --url https://seiler.page/mcp", "npx skills add https://seiler.page"];
    // Letters as big as the ones above, so only bold shapes read: peaks against the sky, a low sun. Which part of each: [across, down, how close].
    const focus = [
      [0.45, 0.47, 1.3],
      [0.5, 0.62, 1.5],
      [0.4, 0.3, 1.7],
    ];
    let lo = 0,
      hi = 1,
      g,
      W,
      H,
      turn = 0,
      which = -1,
      rows = 0,
      cells = [],
      pic,
      cw,
      ch;
    const ramp = " .:-=+*coeaXO#%@";
    const read = () => {
      cells = [];
      if (!g || !pic?.naturalWidth) return;
      const light = !document.documentElement.classList.contains("dark"),
        size = W < 560 ? 13 : 16;
      g.font = `500 ${size}px ui-monospace,SFMono-Regular,Menlo,monospace`;
      const cols = Math.floor(W / g.measureText("M").width);
      cw = W / cols;
      const n = Math.max(1, Math.floor(H / (size * 1.02)));
      ch = H / n;
      const c = document.createElement("canvas");
      c.width = cols;
      c.height = n;
      const x = c.getContext("2d", { willReadFrequently: true }),
        [fx, fy, zoom] = focus[which % ids.length],
        k = Math.max(W / pic.naturalWidth, H / pic.naturalHeight) * zoom,
        w = W / k,
        h = H / k;
      x.drawImage(pic, (pic.naturalWidth - w) * fx, (pic.naturalHeight - h) * fy, w, h, 0, 0, cols, n);
      const d = x.getImageData(0, 0, cols, n).data;
      for (let r = 0; r < n; r++) {
        const row = [];
        if (!r) {
          const all = [];
          for (let o = 0; o < d.length; o += 4) all.push((d[o] * 0.3 + d[o + 1] * 0.59 + d[o + 2] * 0.11) / 255);
          all.sort((a, b) => a - b);
          lo = all[(all.length * 0.03) | 0];
          hi = all[(all.length * 0.97) | 0];
        }
        for (let q = 0; q < cols; q++) {
          const o = (r * cols + q) * 4,
            [R, G, B] = d.subarray(o, o + 3),
            l = clamp(((R * 0.3 + G * 0.59 + B * 0.11) / 255 - lo) / (hi - lo)),
            t = light ? 1 - l : l,
            m = Math.max(R, G, B, 1),
            up = light ? Math.min(1, 150 / m) : (255 / m) * (0.5 + 0.5 * l);
          row.push([ramp[Math.round(Math.min(1, 0.06 + t * 0.94) * 15)], `rgb(${(R * up) | 0} ${(G * up) | 0} ${(B * up) | 0})`]);
        }
        cells.push(row);
      }
    };
    const draw = () => {
      if (!g) return;
      g.clearRect(0, 0, W, H);
      g.textBaseline = "top";
      const size = W < 560 ? 13 : 16;
      g.font = `500 ${size}px ui-monospace,SFMono-Regular,Menlo,monospace`;
      const upto = rows * cells.length;
      for (let r = 0; r < cells.length && r < upto; r++)
        for (let q = 0, end = r + 1 > upto ? (upto - r) * cells[r].length : cells[r].length; q < end; q++) {
          const [t, c] = cells[r][q];
          g.fillStyle = c;
          g.fillText(t, q * cw, r * ch);
        }
    };
    canvas(fig, (c, w, h) => {
      g = c;
      W = w;
      H = h;
      read();
      draw();
    });
    const print = async (mine) => {
      const i = new Image();
      i.src = `/site-card/${ids[which % ids.length]}-s.webp`;
      await i.decode().catch(() => {});
      if (mine !== turn) return;
      pic = i;
      rows = 0;
      read();
      await run(still ? 1 : 1500, (k) => {
        if (mine === turn) {
          rows = k;
          draw();
        }
      });
      if (mine !== turn) return;
      next.style.opacity = 1;
      $("b", next).after(caret);
    };
    const type = async (el, text, mine) => {
      if (mine !== turn) return;
      el.after(caret);
      const { total, at } = retypeSteps(el.textContent, text);
      await run(still || !total ? 1 : Math.min(700, total * 16), (k) => {
        if (mine === turn) el.textContent = at(Math.round(total * k));
      });
    };
    // Connect, ask, read the answer, then print a photo.
    const show = async (i) => {
      const mine = ++turn,
        hold = async (ms) => {
          await wait(still ? 0 : ms);
          return mine !== turn;
        };
      which++;
      [...tabs.children].forEach((b, j) => b.setAttribute("aria-pressed", i === j));
      app.textContent = apps[i];
      next.style.opacity = 0;
      says.textContent = reply.textContent = photo.textContent = "";
      mark.style.opacity = mark2.style.opacity = 0;
      rows = 0;
      draw();
      await type(line, lines[i], mine);
      if (await hold(350)) return;
      mark.style.opacity = 1;
      await type(says, asks, mine);
      if (await hold(450)) return;
      await type(reply, answer, mine);
      if (await hold(800)) return;
      mark2.style.opacity = 1;
      await type(photo, shot, mine);
      if (await hold(300)) return;
      print(mine);
    };
    const more = () => {
      which++;
      mark.style.opacity = mark2.style.opacity = 1;
      line.textContent ||= lines[0];
      says.textContent = asks;
      reply.textContent = answer;
      photo.textContent = shot;
      print(++turn);
    };
    [...tabs.children].forEach((b, i) => (b.onclick = () => show(i)));
    fig.onclick = more;
    fig.onkeydown = (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        more();
      }
    };
    once(fig, () => show(0));
  });
  near("#card-twin", () => {
    // The page turns into the text AI reads, and back, behind one soft edge. Only transforms move, so the browser can run it by itself:
    // the page's window slides away while the page inside it slides the other way and so stays put, and the haze rides on the window's edge.
    const fig = $("#card-twin"),
      easing = "cubic-bezier(.45,.05,.25,1)";
    const slide = (el, far) =>
      el.animate(
        [
          { transform: "none", easing: "linear" },
          { transform: "none", offset: 0.24, easing },
          { transform: `translateX(${far})`, offset: 0.76, easing: "linear" },
          { transform: `translateX(${far})` },
        ],
        { duration: 7000, iterations: Infinity, direction: "alternate" },
      );
    // Without motion it stays halfway (.is-still in the styles).
    if (still) return;
    const acts = [slide($(".sweep", fig), "-100%"), slide($(".seen", fig), "var(--reach)"), slide($(".haze", fig), "-100%")];
    acts.forEach((a) => a.pause());
    watch(new IntersectionObserver((e) => acts.forEach((a) => (e[0].isIntersecting ? a.play() : a.pause())), { threshold: 0.2 })).observe(fig);
  });
  once($("#card-lost"), () => {
    stops.push(startPointers($("#card-lost canvas"), still));
  });
  near(".built", () => {
    // the tools take turns: one lights up and its name fades in. Point at any of them to see that one.
    const foot = $(".built"),
      name = $("b", foot),
      all = [...foot.querySelectorAll("li")];
    let at = 0,
      held = false,
      seen = false,
      timer;
    const say = (i) => {
      at = i;
      all.forEach((e, j) => e.classList.toggle("on", j === i));
      const t = all[i].getAttribute("aria-label");
      if (name.lastElementChild.textContent === t) return;
      const e = document.createElement("span");
      e.textContent = t;
      e.className = "away";
      name.append(e);
      void e.offsetWidth;
      e.className = "";
      for (const o of [...name.children])
        if (o !== e) {
          o.className = "away";
          later(() => o.remove(), 520);
        }
    };
    const next = () => {
      clearTimeout(timer);
      if (!still && seen && !held)
        timer = later(() => {
          if (!document.hidden) say((at + 1) % all.length);
          next();
        }, 2200);
    };
    all.forEach((li, i) => {
      li.onpointerenter = () => {
        held = true;
        clearTimeout(timer);
        say(i);
      };
      li.onpointerleave = () => {
        held = false;
        next();
      };
    });
    say(0);
    watch(
      new IntersectionObserver((e) => {
        seen = e[0].isIntersecting;
        next();
      }),
    ).observe(foot);
  });

  return () => {
    stop.abort();
    stops.forEach((end) => end());
  };
}
