(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const rand = (min, max) => min + Math.random() * (max - min);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(pointer: fine)").matches;

  const fx = (() => {
    const canvas = $("#fx");
    const ctx = canvas.getContext("2d");
    const colors = ["#ff5fa2", "#ffb3d1", "#ffffff", "#ffd84d", "#8bd3ff", "#d9b3ff", "#f2545b"];
    const pink = ["#ff5fa2", "#ff8cc4", "#ffb3d1", "#ffffff", "#f5518f"];
    const blossom = ["#ff9fc3", "#ffc2d9", "#ffffff", "#ffb0c8", "#f7708f"];
    const rose = ["#e8456f", "#ff6fa6", "#c92a5c", "#ff9fbd"];
    let particles = [];
    let running = false;
    let width = 0;
    let height = 0;
    let frame = 0;
    let ambient = null;

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    };

    const heartPath = (size) => {
      ctx.beginPath();
      ctx.moveTo(0, size * 0.9);
      ctx.bezierCurveTo(-size * 1.3, -size * 0.1, -size * 0.6, -size, 0, -size * 0.35);
      ctx.bezierCurveTo(size * 0.6, -size, size * 1.3, -size * 0.1, 0, size * 0.9);
      ctx.closePath();
    };

    const starPath = (size) => {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const radius = i % 2 === 0 ? size : size * 0.28;
        const angle = (Math.PI / 4) * i - Math.PI / 2;
        ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
      }
      ctx.closePath();
    };

    const petalPath = (size) => {
      ctx.beginPath();
      ctx.moveTo(0, -size);
      ctx.bezierCurveTo(size * 0.95, -size * 0.55, size * 0.8, size * 0.6, 0, size);
      ctx.bezierCurveTo(-size * 0.8, size * 0.6, -size * 0.95, -size * 0.55, 0, -size);
      ctx.closePath();
    };

    const draw = (p) => {
      const fade = Math.min(1, (p.life - p.age) / 24, (p.age + 1) / 18);
      ctx.save();
      ctx.globalAlpha = Math.max(0, fade) * p.alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.kind === "heart") {
        heartPath(p.size);
        ctx.fill();
      } else if (p.kind === "spark") {
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 8;
        starPath(p.size);
        ctx.fill();
      } else if (p.kind === "petal") {
        ctx.scale(Math.max(0.2, Math.abs(Math.cos(p.tilt))), 1);
        petalPath(p.size);
        ctx.fill();
      } else {
        ctx.scale(1, Math.cos(p.tilt));
        ctx.fillRect(-p.size, -p.size * 0.5, p.size * 2, p.size);
      }
      ctx.restore();
    };

    const tick = () => {
      ctx.clearRect(0, 0, width, height);
      if (ambient) {
        frame += 1;
        if (frame % ambient.every === 0) ambient.make();
      }
      particles = particles.filter((p) => p.age < p.life && p.y < height + 60 && p.y > -160);
      for (const p of particles) {
        p.age += 1;
        p.vx *= p.drag;
        p.vy = p.vy * p.drag + p.gravity;
        p.x += p.vx + Math.sin(p.age * 0.06 + p.wobble) * p.sway;
        p.y += p.vy;
        p.rot += p.spin;
        p.tilt += p.flip;
        draw(p);
      }
      if (particles.length || ambient) {
        requestAnimationFrame(tick);
      } else {
        running = false;
        ctx.clearRect(0, 0, width, height);
      }
    };

    const start = () => {
      if (!running) {
        running = true;
        requestAnimationFrame(tick);
      }
    };

    const emit = (x, y, options = {}) => {
      if (reduceMotion && options.kind !== "confetti") {
        options = { ...options, count: Math.ceil((options.count || 8) / 3) };
      }
      const {
        kind = "heart",
        count = 10,
        speed = 6,
        spread = Math.PI * 2,
        angle = -Math.PI / 2,
        gravity = 0.12,
        life = 80,
        size = [6, 12],
        sway = 0,
        alpha = 1,
        palette = colors
      } = options;
      for (let i = 0; i < count; i++) {
        const direction = angle + rand(-spread / 2, spread / 2);
        const velocity = rand(speed * 0.4, speed);
        particles.push({
          kind,
          x,
          y,
          vx: Math.cos(direction) * velocity,
          vy: Math.sin(direction) * velocity,
          gravity,
          drag: 0.985,
          size: rand(size[0], size[1]),
          rot: rand(0, Math.PI * 2),
          spin: rand(-0.16, 0.16),
          tilt: rand(0, Math.PI),
          flip: rand(0.03, 0.12),
          wobble: rand(0, 6),
          sway,
          alpha,
          life: life + rand(-14, 24),
          age: 0,
          color: pick(palette)
        });
      }
      start();
    };

    const petalFall = (palette, every) => ({
      every,
      make: () => emit(rand(-30, width), -24, { kind: "petal", count: 1, speed: 1.2, spread: 1, angle: Math.PI / 2, gravity: 0.02, life: 900, size: [7, 12], sway: 0.8, palette })
    });

    const profiles = {
      petals: petalFall(blossom, 34),
      rose: petalFall(rose, 44),
      hearts: {
        every: 62,
        make: () => emit(rand(0, width), height + 24, { kind: "heart", count: 1, speed: 1.5, spread: 0.6, angle: -Math.PI / 2, gravity: -0.014, life: 800, size: [6, 14], sway: 0.5, alpha: 0.55, palette: pink })
      },
      sparkles: {
        every: 18,
        make: () => emit(rand(0, width), rand(0, height), { kind: "spark", count: 1, speed: 0.15, gravity: 0, life: 70, size: [4, 10], palette: ["#ffffff", "#ffd84d", "#ff9ccb"] })
      }
    };

    return {
      resize,
      mode: (name) => {
        ambient = reduceMotion ? null : profiles[name] || null;
        if (ambient) start();
      },
      hearts: (x, y, count = 10) => emit(x, y, { kind: "heart", count, speed: 7, gravity: 0.1, life: 70, size: [5, 11], palette: pink }),
      pop: (x, y) => emit(x, y, { kind: "heart", count: 5, speed: 4, gravity: 0.06, life: 50, size: [4, 8], palette: pink }),
      sparkle: (x, y) => emit(x, y, { kind: "spark", count: 1, speed: 1.2, gravity: 0.04, life: 38, size: [4, 8], palette: ["#ffffff", "#ffd84d", "#ff9ccb"] }),
      glitter: (x, y, palette) => emit(x, y, { kind: "spark", count: 9, speed: 4.5, gravity: 0.05, life: 46, size: [4, 9], palette }),
      burst: (x, y, palette) => emit(x, y, { kind: "confetti", count: 30, speed: 10, gravity: 0.22, life: 80, size: [3, 6], palette: [...palette, "#ffffff"] }),
      confetti: (x, y, count = 90) => emit(x, y, { kind: "confetti", count, speed: 15, spread: Math.PI * 0.9, gravity: 0.28, life: 130, size: [4, 8], sway: 0.6 }),
      rain: (count = 140) => {
        for (let i = 0; i < count; i++) {
          setTimeout(() => emit(rand(0, width), -10, { kind: "confetti", count: 1, speed: 2, spread: 1, angle: Math.PI / 2, gravity: 0.08, life: 260, size: [4, 8], sway: 1.2 }), i * 14);
        }
      },
      sweep: () => {
        if (reduceMotion) return;
        for (let i = 0; i < 46; i++) {
          setTimeout(() => emit(-24, rand(0, height), { kind: "petal", count: 1, speed: 15, spread: 0.5, angle: rand(-0.1, 0.35), gravity: 0.035, life: 100, size: [8, 15], sway: 1.6, palette: blossom }), i * 12);
        }
      }
    };
  })();

  const sound = (() => {
    const button = $("#sound");
    let context = null;
    let enabled = false;
    let busyUntil = 0;
    const melody = [
      [392, 0.75], [392, 0.25], [440, 1], [392, 1], [523.25, 1], [493.88, 2],
      [392, 0.75], [392, 0.25], [440, 1], [392, 1], [587.33, 1], [523.25, 2],
      [392, 0.75], [392, 0.25], [783.99, 1], [659.25, 1], [523.25, 1], [493.88, 1], [440, 2],
      [698.46, 0.75], [698.46, 0.25], [659.25, 1], [523.25, 1], [587.33, 1], [523.25, 2]
    ];

    const ensure = () => {
      if (!context) {
        const Ctor = window.AudioContext || window.webkitAudioContext;
        if (!Ctor) return null;
        context = new Ctor();
      }
      if (context.state === "suspended") context.resume();
      return context;
    };

    const tone = (frequency, start, length, volume = 0.15, type = "triangle") => {
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = type;
      osc.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(volume, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
      osc.connect(gain).connect(context.destination);
      osc.start(start);
      osc.stop(start + length + 0.05);
    };

    const playTune = () => {
      if (!enabled || !ensure()) return;
      const now = context.currentTime;
      if (now < busyUntil) return;
      const beat = 0.42;
      let t = now + 0.05;
      for (const [frequency, beats] of melody) {
        tone(frequency, t, beats * beat * 0.95, 0.14);
        tone(frequency / 2, t, beats * beat * 0.95, 0.05, "sine");
        t += beats * beat;
      }
      busyUntil = t;
    };

    const puff = () => {
      if (!enabled || !ensure()) return;
      const length = 0.35;
      const buffer = context.createBuffer(1, context.sampleRate * length, context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
      const source = context.createBufferSource();
      const filter = context.createBiquadFilter();
      const gain = context.createGain();
      filter.type = "bandpass";
      filter.frequency.value = 1400;
      gain.gain.value = 0.18;
      source.buffer = buffer;
      source.connect(filter).connect(gain).connect(context.destination);
      source.start();
    };

    const chime = () => {
      if (!enabled || !ensure()) return;
      const now = context.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, now + i * 0.09, 0.5, 0.12, "sine"));
    };

    button.addEventListener("click", () => {
      enabled = !enabled;
      button.setAttribute("aria-pressed", String(enabled));
      button.setAttribute("aria-label", enabled ? "Turn music off" : "Turn music on");
      if (enabled) {
        ensure();
        playTune();
      }
    });

    return { playTune, puff, chime, get enabled() { return enabled; } };
  })();

  const splitChars = (element) => {
    const text = element.textContent;
    element.textContent = "";
    const readable = document.createElement("span");
    readable.className = "sr";
    readable.textContent = text;
    element.append(readable);
    const parts = text.split(" ");
    let count = 0;
    parts.forEach((part, partIndex) => {
      const group = document.createElement("span");
      group.className = "word";
      group.setAttribute("aria-hidden", "true");
      [...part].forEach((char) => {
        const span = document.createElement("span");
        span.className = "ch";
        span.style.setProperty("--n", count++);
        span.textContent = char;
        group.append(span);
      });
      element.append(group);
      if (partIndex < parts.length - 1) {
        element.append(" ");
        count += 1;
      }
    });
  };

  const wrapWords = (element) => {
    const words = element.textContent.trim().split(/\s+/);
    element.textContent = "";
    return words.map((word, index) => {
      const span = document.createElement("span");
      span.className = "w";
      span.textContent = word;
      element.append(span);
      if (index < words.length - 1) element.append(" ");
      return span;
    });
  };

  const createReveal = (words, step, onDone) => {
    let timers = [];
    const stop = () => {
      timers.forEach(clearTimeout);
      timers = [];
    };
    const reset = () => {
      stop();
      words.forEach((word) => word.classList.remove("is-on"));
    };
    const finish = () => {
      stop();
      words.forEach((word) => word.classList.add("is-on"));
      if (onDone) onDone();
    };
    const play = (delay = 0) => {
      reset();
      words.forEach((word, index) => {
        timers.push(setTimeout(() => word.classList.add("is-on"), delay + index * step));
      });
      timers.push(setTimeout(() => onDone && onDone(), delay + words.length * step));
    };
    return { play, reset, finish, stop };
  };

  const lightbox = (() => {
    const dialog = $("#lightbox");
    const image = $("#lb-img");
    const prev = $("#lb-prev");
    const next = $("#lb-next");
    const frame = $(".lb-frame", dialog);
    let group = [];
    let index = 0;
    let trigger = null;

    const render = () => {
      const item = group[index];
      image.src = item.src;
      image.alt = item.alt || "";
      prev.hidden = next.hidden = group.length < 2;
      frame.style.animation = "none";
      void frame.offsetWidth;
      frame.style.animation = "";
    };

    const step = (direction) => {
      index = (index + direction + group.length) % group.length;
      render();
    };

    const open = (items, start, opener) => {
      group = items;
      index = start;
      trigger = opener;
      render();
      if (!dialog.open) dialog.showModal();
    };

    $("#lb-close").addEventListener("click", () => dialog.close());
    prev.addEventListener("click", () => step(-1));
    next.addEventListener("click", () => step(1));
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener("close", () => {
      if (trigger && document.contains(trigger)) trigger.focus({ preventScroll: true });
    });

    return {
      open,
      step,
      get isOpen() { return dialog.open; }
    };
  })();

  const scenes = (() => {
    const order = ["intro", "envelope-scene", "letter", "gallery", "moments", "poem", "cake"];
    const firstWithNav = 2;
    const nodes = order.map((id) => document.getElementById(id));
    const nav = $("#nav");
    const dots = $("#dots");
    const prev = $("#prev");
    const next = $("#next");
    const hooks = { enter: {}, leave: {} };
    let current = -1;

    nodes.slice(firstWithNav).forEach((node, offset) => {
      const item = document.createElement("li");
      const dot = document.createElement("button");
      dot.type = "button";
      dot.setAttribute("aria-label", node.dataset.title);
      dot.addEventListener("click", () => go(offset + firstWithNav));
      item.append(dot);
      dots.append(item);
    });

    const updateNav = () => {
      nav.hidden = current < firstWithNav;
      $$("button", dots).forEach((dot, offset) => {
        dot.setAttribute("aria-current", String(offset + firstWithNav === current));
      });
      prev.disabled = current <= firstWithNav;
      next.disabled = current >= order.length - 1;
    };

    const go = (index) => {
      if (index < 0 || index >= order.length || index === current) return;
      const leaving = nodes[current];
      const entering = nodes[index];
      if (leaving) {
        const hook = hooks.leave[order[current]];
        if (hook) hook();
        leaving.classList.remove("is-in");
        leaving.classList.add("is-out");
        leaving._timer = setTimeout(() => leaving.classList.remove("is-active", "is-out"), 700);
      }
      clearTimeout(entering._timer);
      entering.classList.remove("is-out");
      entering.classList.add("is-active");
      entering.scrollTop = 0;
      void entering.offsetWidth;
      requestAnimationFrame(() => entering.classList.add("is-in"));
      if (leaving) fx.sweep();
      fx.mode(ambience[order[index]]);
      current = index;
      updateNav();
      const hook = hooks.enter[order[index]];
      if (hook) hook();
    };

    prev.addEventListener("click", () => go(current - 1));
    next.addEventListener("click", () => go(current + 1));

    document.addEventListener("keydown", (event) => {
      if (event.target.closest && event.target.closest("input, textarea")) return;
      if (lightbox.isOpen) {
        if (event.key === "ArrowRight") lightbox.step(1);
        if (event.key === "ArrowLeft") lightbox.step(-1);
        return;
      }
      if (current < firstWithNav) return;
      if (event.key === "ArrowRight") go(current + 1);
      if (event.key === "ArrowLeft") go(current - 1);
    });

    let touchStart = null;
    document.addEventListener("touchstart", (event) => {
      const touch = event.changedTouches[0];
      touchStart = { x: touch.clientX, y: touch.clientY };
    }, { passive: true });
    document.addEventListener("touchend", (event) => {
      if (!touchStart || current < firstWithNav || lightbox.isOpen) return;
      const touch = event.changedTouches[0];
      const dx = touch.clientX - touchStart.x;
      const dy = touch.clientY - touchStart.y;
      touchStart = null;
      if (Math.abs(dx) > 70 && Math.abs(dy) < 50) go(current + (dx < 0 ? 1 : -1));
    }, { passive: true });

    const ambience = {
      intro: "sparkles",
      "envelope-scene": "petals",
      letter: "hearts",
      gallery: "hearts",
      moments: "hearts",
      poem: "rose",
      cake: "sparkles"
    };

    return {
      go,
      goTo: (id) => go(order.indexOf(id)),
      onEnter: (id, fn) => { hooks.enter[id] = fn; },
      onLeave: (id, fn) => { hooks.leave[id] = fn; }
    };
  })();

  const layout = (() => {
    const svgNS = "http://www.w3.org/2000/svg";

    const point = (index, count, width, sag) => {
      const t = (index + 0.5) / count;
      return {
        x: t * width,
        y: 2 + 4 * sag * t * (1 - t),
        angle: Math.atan((4 * sag * (1 - 2 * t)) / width)
      };
    };

    const string = (container, sag) => {
      const svg = document.createElementNS(svgNS, "svg");
      const path = document.createElementNS(svgNS, "path");
      svg.append(path);
      container.prepend(svg);
      return (width) => {
        svg.setAttribute("width", width);
        svg.setAttribute("height", sag * 2 + 4);
        path.setAttribute("d", `M0 2Q${width / 2} ${sag * 2 + 2} ${width} 2`);
      };
    };

    const watch = (container, run) => {
      if (window.ResizeObserver) {
        new ResizeObserver(run).observe(container);
      } else {
        window.addEventListener("resize", run);
      }
      run();
    };

    const bunting = (container) => {
      const text = container.dataset.text || "";
      const slots = text ? [...text] : Array.from({ length: 13 }, () => "");
      const palette = [["#f5518f", "#fff"], ["#ffffff", "#f5518f"], ["#ffb3d1", "#b2306c"], ["#f2545b", "#fff"], ["#ffd84d", "#b2306c"], ["#8bd3ff", "#fff"]];
      const sag = 34;
      const redraw = string(container, sag);
      const flags = [];
      slots.forEach((char, index) => {
        if (char === " ") return;
        const [fill, ink] = palette[index % palette.length];
        const flag = document.createElement("span");
        const inner = document.createElement("span");
        flag.className = "flag";
        if (!char) flag.classList.add("is-heart");
        flag.style.setProperty("--i", index);
        inner.className = "flag-in";
        inner.style.setProperty("--fc", fill);
        inner.style.setProperty("--fk", ink);
        inner.textContent = char;
        flag.append(inner);
        flag.addEventListener("click", () => {
          const rect = flag.getBoundingClientRect();
          fx.glitter(rect.left + rect.width / 2, rect.top + rect.height * 0.6, [fill, "#ffffff", "#ffd84d"]);
        });
        container.append(flag);
        flags.push({ flag, index });
      });
      watch(container, () => {
        const width = container.clientWidth;
        if (!width) return;
        redraw(width);
        const size = Math.max(24, Math.min(66, (width / slots.length) * 0.94));
        flags.forEach(({ flag, index }) => {
          const place = point(index, slots.length, width, sag);
          flag.style.setProperty("--fw", `${size}px`);
          flag.style.left = `${place.x}px`;
          flag.style.top = `${place.y}px`;
          flag.style.rotate = `${place.angle}rad`;
        });
      });
    };

    const lights = (container) => {
      const sag = 16;
      const colors = ["#ff5fa2", "#ffd84d", "#8bd3ff", "#ffffff", "#d9b3ff", "#7be0a6"];
      const redraw = string(container, sag);
      let bulbs = [];
      watch(container, () => {
        const width = container.clientWidth;
        if (!width) return;
        redraw(width);
        const count = Math.max(6, Math.round(width / 62));
        if (bulbs.length !== count) {
          bulbs.forEach((bulb) => bulb.remove());
          bulbs = Array.from({ length: count }, (_, index) => {
            const bulb = document.createElement("span");
            const glass = document.createElement("i");
            const color = colors[index % colors.length];
            bulb.className = "bulb";
            bulb.style.setProperty("--bc", color);
            bulb.style.setProperty("--i", index);
            bulb.append(glass);
            bulb.addEventListener("click", () => {
              const rect = bulb.getBoundingClientRect();
              fx.glitter(rect.left + rect.width / 2, rect.top + rect.height, [color, "#ffffff"]);
            });
            container.append(bulb);
            return bulb;
          });
        }
        bulbs.forEach((bulb, index) => {
          const place = point(index, count, width, sag);
          bulb.style.left = `${place.x}px`;
          bulb.style.top = `${place.y}px`;
          bulb.style.rotate = `${place.angle}rad`;
        });
      });
    };

    return { bunting, lights };
  })();

  $$(".bunting").forEach(layout.bunting);
  $$(".lights").forEach(layout.lights);

  const balloons = (() => {
    const palette = [["#ff5fa2", "#d63a7e"], ["#ffd84d", "#e0a91a"], ["#8bd3ff", "#4aa6dc"], ["#d9b3ff", "#a97be0"], ["#ff9ccb", "#e86aa5"], ["#b9f0c4", "#6fcf88"], ["#ffffff", "#f0b8cf"]];

    const pop = (balloon, colors) => {
      const rect = balloon.getBoundingClientRect();
      fx.burst(rect.left + rect.width / 2, rect.top + rect.height / 2, colors);
      sound.puff();
      balloon.remove();
    };

    const spawn = (sky, early = false) => {
      const [fill, shade] = pick(palette);
      const size = rand(54, 88);
      const duration = rand(14, 22);
      const balloon = document.createElement("button");
      balloon.type = "button";
      balloon.className = "balloon";
      balloon.setAttribute("aria-label", "Pop the balloon");
      balloon.style.setProperty("--c", fill);
      balloon.style.setProperty("--d", shade);
      balloon.style.setProperty("--size", `${size}px`);
      balloon.style.setProperty("--x", `${rand(2, 92)}%`);
      balloon.style.setProperty("--drift", `${rand(-80, 80)}px`);
      balloon.style.setProperty("--dur", `${duration}s`);
      balloon.style.setProperty("--late", early ? `-${rand(2, duration * 0.55).toFixed(1)}s` : "0s");
      balloon.addEventListener("click", (event) => {
        event.stopPropagation();
        pop(balloon, [fill, shade]);
      });
      balloon.addEventListener("animationend", (event) => {
        if (event.animationName === "rise") balloon.remove();
      });
      sky.append(balloon);
    };

    const streams = new WeakMap();

    const flow = (sky, max) => {
      stop(sky);
      for (let i = 0; i < 3; i++) spawn(sky, true);
      streams.set(sky, setInterval(() => {
        if (sky.children.length < max) spawn(sky);
      }, 2600));
    };

    const stop = (sky) => {
      clearInterval(streams.get(sky));
      streams.delete(sky);
    };

    const clear = (sky) => {
      stop(sky);
      sky.replaceChildren();
    };

    const release = (sky, count) => {
      for (let i = 0; i < count; i++) setTimeout(() => spawn(sky), i * 150);
    };

    return { flow, stop, clear, release };
  })();

  const intro = (() => {
    const openButton = $("#open");
    const ignoreButton = $("#ignore");
    const hint = $("#hint");
    const mascot = $("#mascot");
    const bubble = $("#mascot-bubble");
    const sky = $(".sky", $("#intro"));
    let idleTimer = 0;
    let bubbleTimer = 0;
    const lines = [
      "Hey, Melody saw that.",
      "Too slow!",
      "It keeps running away...",
      "Melody is getting sad.",
      "Okay, last chance."
    ];
    let dodges = 0;
    let shiftX = 0;
    let shiftY = 0;
    let surrendered = false;

    const shift = (x, y) => {
      shiftX = x;
      shiftY = y;
      ignoreButton.style.setProperty("--dx", `${x}px`);
      ignoreButton.style.setProperty("--dy", `${y}px`);
    };

    const reset = () => {
      dodges = 0;
      surrendered = false;
      shift(0, 0);
      ignoreButton.textContent = "Ignore";
      ignoreButton.classList.remove("is-dodging");
      hint.textContent = "";
    };

    const dodge = () => {
      dodges += 1;
      if (dodges > lines.length) {
        surrendered = true;
        shift(0, 0);
        ignoreButton.classList.remove("is-dodging");
        ignoreButton.textContent = "Fine, open it";
        hint.textContent = "Good choice.";
        return;
      }
      hint.textContent = lines[dodges - 1];
      ignoreButton.classList.add("is-dodging");
      const rect = ignoreButton.getBoundingClientRect();
      const margin = 18;
      let targetX = rect.left;
      let targetY = rect.top;
      for (let attempt = 0; attempt < 12; attempt++) {
        targetX = rand(margin, window.innerWidth - rect.width - margin);
        targetY = rand(margin + 50, window.innerHeight - rect.height - margin - 20);
        if (Math.hypot(targetX - rect.left, targetY - rect.top) > 180) break;
      }
      shift(shiftX + targetX - rect.left, shiftY + targetY - rect.top);
    };

    const openLetter = (event) => {
      const rect = (event && event.currentTarget ? event.currentTarget : openButton).getBoundingClientRect();
      fx.hearts(rect.left + rect.width / 2, rect.top + rect.height / 2, 16);
      scenes.goTo("envelope-scene");
    };

    openButton.addEventListener("click", openLetter);

    ignoreButton.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "mouse" && !surrendered) dodge();
    });
    ignoreButton.addEventListener("pointerdown", (event) => {
      if (event.pointerType !== "mouse" && !surrendered) {
        event.preventDefault();
        dodge();
      }
    });
    ignoreButton.addEventListener("click", (event) => {
      if (surrendered) {
        openLetter(event);
      } else if (event.detail === 0) {
        dodge();
      }
    });

    const say = (text) => {
      clearTimeout(bubbleTimer);
      bubble.textContent = text;
      bubble.classList.add("is-on");
      bubbleTimer = setTimeout(() => bubble.classList.remove("is-on"), 3200);
    };

    mascot.addEventListener("click", (event) => {
      say(pick(["Hehe!", "Happy birthday, Jammy!", "Open the letter!", "Pop the balloons!"]));
      const rect = mascot.getBoundingClientRect();
      fx.hearts(rect.left + rect.width * 0.5, rect.top + rect.height * 0.3, 14);
      mascot.classList.remove("is-squish");
      void mascot.offsetWidth;
      mascot.classList.add("is-squish");
    });

    scenes.onEnter("intro", () => {
      reset();
      balloons.flow(sky, 6);
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => say("Psst, open it!"), 7000);
    });
    scenes.onLeave("intro", () => {
      clearTimeout(idleTimer);
      clearTimeout(bubbleTimer);
      bubble.classList.remove("is-on");
      balloons.stop(sky);
      setTimeout(() => balloons.clear(sky), 750);
    });
  })();

  const envelope = (() => {
    const scene = $("#envelope-scene");
    const button = $("#envelope");
    const blooms = $$(".bloom", scene);
    let opened = false;
    let frame = 0;

    const reset = () => {
      opened = false;
      scene.classList.remove("is-open");
      button.classList.remove("is-open", "is-zoom");
      button.style.setProperty("--rx", "0deg");
      button.style.setProperty("--ry", "0deg");
    };

    const clamp = (value, limit) => Math.max(-limit, Math.min(limit, value));

    button.addEventListener("click", async () => {
      if (opened) return;
      opened = true;
      scene.classList.add("is-open");
      button.classList.add("is-open");
      const rect = button.getBoundingClientRect();
      fx.hearts(rect.left + rect.width / 2, rect.top + rect.height * 0.4, 18);
      fx.confetti(rect.left + rect.width / 2, rect.top + rect.height * 0.3, 40);
      sound.chime();
      await wait(1600);
      button.classList.add("is-zoom");
      await wait(850);
      scenes.goTo("letter");
    });

    scene.addEventListener("pointermove", (event) => {
      if (reduceMotion || !finePointer || frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const nx = event.clientX / window.innerWidth - 0.5;
        const ny = event.clientY / window.innerHeight - 0.5;
        blooms.forEach((bloom) => {
          const depth = Number(bloom.dataset.depth) || 8;
          bloom.style.setProperty("--px", `${-nx * depth * 2}px`);
          bloom.style.setProperty("--py", `${-ny * depth * 2}px`);
        });
        if (!opened) {
          const rect = button.getBoundingClientRect();
          const dx = (event.clientX - (rect.left + rect.width / 2)) / window.innerWidth;
          const dy = (event.clientY - (rect.top + rect.height / 2)) / window.innerHeight;
          button.style.setProperty("--ry", `${clamp(dx * 34, 9)}deg`);
          button.style.setProperty("--rx", `${clamp(-dy * 34, 9)}deg`);
        }
      });
    });

    scene.addEventListener("pointerleave", () => {
      button.style.setProperty("--rx", "0deg");
      button.style.setProperty("--ry", "0deg");
    });

    scenes.onEnter("envelope-scene", reset);
  })();

  const letter = (() => {
    const note = $("#note");
    const paragraph = $("p", note);
    const words = wrapWords(paragraph);
    const reveal = createReveal(words, 62);
    const hotspots = $$(".hot");
    const items = hotspots.map((spot) => ({ src: spot.dataset.photo, alt: "Photo from the film strip" }));

    hotspots.forEach((spot, index) => {
      spot.addEventListener("click", () => lightbox.open(items, index, spot));
    });

    $("#panel").addEventListener("click", (event) => fx.hearts(event.clientX, event.clientY, 12));
    note.addEventListener("click", () => reveal.finish());
    $("#replay").addEventListener("click", () => reveal.play(150));

    scenes.onEnter("letter", () => {
      reveal.reset();
      reveal.play(900);
    });
    scenes.onLeave("letter", () => reveal.stop());
  })();

  const galleries = (() => {
    const quips = [
      "Happy birthday, Jammy!",
      "Look at all of us!",
      "Tap a photo to see it bigger.",
      "Hehe, hi!",
      "Best adventures ever.",
      "Make a wish later!"
    ];

    ["gallery", "moments"].forEach((id) => {
      const scene = document.getElementById(id);
      const frames = $$(".frame", scene);
      const peek = $(".peek-btn", scene);
      const bubble = $(".bubble", scene);
      const items = frames.map((frame) => {
        const img = $("img", frame);
        return { src: frame.dataset.photo, alt: img.alt };
      });
      let quipIndex = 0;
      let timers = [];

      frames.forEach((frame, index) => {
        frame.addEventListener("click", () => lightbox.open(items, index, frame));
      });

      const say = (text) => {
        bubble.textContent = text;
        bubble.classList.add("is-on");
        peek.classList.add("is-up");
        clearTimeout(say.timer);
        say.timer = setTimeout(() => {
          bubble.classList.remove("is-on");
          peek.classList.remove("is-up");
        }, 2600);
      };

      peek.addEventListener("click", () => {
        const rect = peek.getBoundingClientRect();
        fx.hearts(rect.left + rect.width / 2, rect.top + rect.height * 0.35, 12);
        say(quips[quipIndex % quips.length]);
        quipIndex += 1;
      });

      scenes.onEnter(id, () => {
        quipIndex = 0;
        timers.push(setTimeout(() => {
          say(quips[quipIndex]);
          quipIndex += 1;
        }, 2200));
      });
      scenes.onLeave(id, () => {
        timers.forEach(clearTimeout);
        timers = [];
        clearTimeout(say.timer);
        bubble.classList.remove("is-on");
        peek.classList.remove("is-up");
      });
    });
  })();

  const poem = (() => {
    const card = $("#poem-card");
    const signature = $("#signature");
    const words = $$(".stanza", card).flatMap((stanza) => wrapWords(stanza));
    const reveal = createReveal(words, 130, () => signature.classList.add("is-on"));

    card.addEventListener("click", (event) => {
      if (event.target !== signature) reveal.finish();
    });
    signature.addEventListener("click", (event) => {
      fx.hearts(event.clientX, event.clientY, 14);
    });

    scenes.onEnter("poem", () => {
      signature.classList.remove("is-on");
      reveal.reset();
      reveal.play(900);
    });
    scenes.onLeave("poem", () => reveal.stop());
  })();

  const cake = (() => {
    const scene = $("#cake");
    const title = $("#wish-title");
    const sub = $("#wish-sub");
    const note = $("#wish-note");
    const candles = $$(".candle");
    const sky = $(".sky", scene);
    const blow = $("#blow");
    const relight = $("#relight");
    const restart = $("#restart");
    const wishText = "Make a wish, Jammy";
    const partyText = "Happy Birthday, Jammy!";
    const wishSub = "Tap a candle, or blow them all out at once.";
    const partySub = "May this year be your sweetest one yet.";
    let timers = [];

    const setTitle = (text) => {
      title.textContent = text;
      title.classList.add("split");
      splitChars(title);
    };

    const celebrate = () => {
      scene.classList.add("is-party");
      setTitle(partyText);
      sub.textContent = partySub;
      note.hidden = false;
      blow.hidden = true;
      relight.hidden = false;
      restart.hidden = false;
      const rect = $("#cake-body").getBoundingClientRect();
      fx.confetti(rect.left + rect.width / 2, rect.top + rect.height * 0.2, 120);
      fx.rain(120);
      balloons.release(sky, 12);
      sound.chime();
      timers.push(setTimeout(() => sound.playTune(), 500));
    };

    const snuff = (candle) => {
      if (candle.classList.contains("is-out")) return;
      candle.classList.add("is-out");
      sound.puff();
      if (candles.every((item) => item.classList.contains("is-out"))) {
        timers.push(setTimeout(celebrate, 500));
      }
    };

    const reset = () => {
      timers.forEach(clearTimeout);
      timers = [];
      balloons.clear(sky);
      scene.classList.remove("is-party");
      candles.forEach((candle) => candle.classList.remove("is-out"));
      setTitle(wishText);
      sub.textContent = wishSub;
      note.hidden = true;
      blow.hidden = false;
      relight.hidden = true;
      restart.hidden = true;
    };

    candles.forEach((candle) => candle.addEventListener("click", () => snuff(candle)));
    blow.addEventListener("click", () => {
      candles.forEach((candle, index) => {
        timers.push(setTimeout(() => snuff(candle), index * 170));
      });
    });
    relight.addEventListener("click", reset);
    restart.addEventListener("click", () => {
      reset();
      scenes.goTo("intro");
    });

    scenes.onEnter("cake", reset);
    scenes.onLeave("cake", () => {
      timers.forEach(clearTimeout);
      timers = [];
    });
  })();

  if (finePointer && !reduceMotion) {
    let last = { x: -100, y: -100 };
    document.addEventListener("pointermove", (event) => {
      if (event.pointerType !== "mouse") return;
      if (Math.hypot(event.clientX - last.x, event.clientY - last.y) < 34) return;
      last = { x: event.clientX, y: event.clientY };
      fx.sparkle(event.clientX, event.clientY);
    });
  }

  document.addEventListener("pointerdown", (event) => {
    if (event.target.closest("#lightbox")) return;
    fx.pop(event.clientX, event.clientY);
  });

  window.addEventListener("resize", fx.resize);
  fx.resize();

  $$(".split").forEach(splitChars);

  const begin = () => scenes.goTo("intro");
  const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  Promise.race([fontsReady, wait(1200)]).then(begin);
})();
