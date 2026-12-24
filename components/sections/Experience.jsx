"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";

function ScrambleText({ text, trigger }) {
  const [displayed, setDisplayed] = useState(text);
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!@#$%";

  useEffect(() => {
    if (!trigger) return;
    let frame = 0;
    let interval;
    const totalFrames = 20;
    const delay = setTimeout(() => {
      interval = setInterval(() => {
        frame++;
        if (frame >= totalFrames) { setDisplayed(text); clearInterval(interval); return; }
        const progress = frame / totalFrames;
        setDisplayed(text.split("").map((char, i) => {
          if (char === " ") return " ";
          if (i / text.length < progress) return char;
          return chars[Math.floor(Math.random() * chars.length)];
        }).join(""));
      }, 40);
    }, 200);
    return () => { clearTimeout(delay); clearInterval(interval); setDisplayed(text); };
  }, [trigger, text]);

  return <span>{displayed}</span>;
}

// `short` is the part of the title shown while a panel is closed; the full
// title is spelled out across the panel when it opens. **…** marks bold text.
const experiences = [
  {
    number: "01",
    title: "NIC",
    short: "NIC",
    org: "National Informatics Centre (NIC), MeitY",
    orgShort: "NIC, MeitY",
    role: "Software Development Intern",
    period: "May 2026 – July 2026",
    stack: ["Flutter", "Node.js", "PostgreSQL", "JWT"],
    summary: "A government scholarship app for 100,000+ students, built from scratch.",
    points: [
      "Shipped **Taruner Swapno**, a highly scalable Flutter and Node.js/PostgreSQL government scholarship app built from scratch to serve **100,000+** Class 11 students across the state with zero downtime.",
      "Secured Aadhaar identity verification via West Bengal’s UDIN API, protecting **100%** of user records with JWT authentication, **SHA‑256** hashing, and client-side Verhoeff checksums to prevent fraudulent data entries.",
      "Architected a robust, constraint-enforced PostgreSQL approval workflow supporting **2 independent submission flows** with full chronological audit tracking, cutting manual verification time by **40%** prior to the final official NIC handoff.",
    ],
    colors: { panel: "#e8e0d5", ink: "#1a1a18", box: "#1a1a18", boxInk: "#e8e0d5" },
  },
  {
    number: "02",
    title: "BITS SARTHI",
    short: "BITS",
    org: "BITS Sarthi",
    orgShort: "BITS Sarthi",
    role: "Software Development Intern",
    period: "Apr 2025 – Aug 2025",
    stack: ["React", "Razorpay", "DigitalOcean"],
    summary: "Mock tests, payments and analytics for BITSAT/JEE aspirants.",
    points: [
      "Built and maintained the **React** frontend of **bitssarthi.in**, an ed-tech platform for BITSAT/JEE aspirants, integrating with a backend hosted on **DigitalOcean** droplets to implement mock test delivery UI, authentication flows, and payment/checkout screens for tiered pricing plans (**₹49/test** to **₹5K packages**) via the **Razorpay** gateway.",
      "Developed React components for the **Delta‑20** cohort’s analytics dashboard, consuming backend data to render per-question timing, chapter-wise accuracy, and weak-area visualizations with dynamic score weightage analysis, on a platform that reached **>90%** client satisfaction and **₹10L+** in revenue.",
    ],
    colors: { panel: "#d4a0a8", ink: "#1a1a18", box: "#1a1a18", boxInk: "#f3dfe1" },
  },
];

const FONT = "'Anton', sans-serif";
const EASE = "cubic-bezier(0.7, 0, 0.2, 1)";
const DURATION = 0.7;

const clamp = (min, v, max) => Math.max(min, Math.min(v, max));

// Letter widths and cap height of the display font, per 1px of font size.
function measureFont() {
  const ctx = document.createElement("canvas").getContext("2d");
  ctx.font = `100px ${FONT}`;
  const letters = {};
  const bearings = {}; // blank space built into the glyph, before and after the ink
  experiences.forEach((e) => {
    [...e.title, ...e.number].forEach((c) => {
      const m = ctx.measureText(c);
      letters[c] = m.width / 100;
      bearings[c] = { before: -m.actualBoundingBoxLeft / 100, after: (m.width - m.actualBoundingBoxRight) / 100 };
    });
  });
  return { letters, bearings, cap: ctx.measureText("H").actualBoundingBoxAscent / 100 };
}

const widthOf = (text, font) => [...text].reduce((sum, c) => sum + font.letters[c], 0);

// x offset of every letter, with `gap` px of extra space between letters.
function letterOffsets(text, font, size, gap = 0) {
  return [...text].map((_, i) => widthOf(text.slice(0, i), font) * size + i * gap);
}

/**
 * Works out where everything in a panel sits, in px, for one of three modes:
 *   rest   – no panel is open, both share the space equally
 *   open   – this panel is open
 *   strip  – the other panel is open and this one is a thin strip
 */
function layoutPanel(exp, mode, { W, H }, font) {
  const stacked = W < 700;
  const pad = stacked ? 14 : clamp(14, W * 0.015, 24);
  const strip = stacked ? 60 : clamp(64, W * 0.07, 110);

  const length = stacked ? H : W;
  const main = mode === "rest" ? length / 2 : mode === "open" ? length - strip : strip;
  const w = stacked ? W : main;
  const h = stacked ? main : H;

  // Final size of the open panel: text is laid out once at this size so that it
  // never re-wraps while the panel is moving.
  const openW = stacked ? W : W - strip;
  const openH = stacked ? H - strip : H;
  const longest = Math.max(...experiences.map((e) => widthOf(e.title, font)));
  const openSize = Math.min((openW - pad * 2) / longest, (openH * 0.4) / font.cap);
  const openCap = openSize * font.cap;

  const numberBig = stacked ? 52 / font.cap : clamp(48, openH * 0.15, 110) / font.cap;
  const column = stacked ? 0 : clamp(190, openW * 0.24, 320);
  const metaTop = numberBig * font.cap + pad * (stacked ? 1 : 1.9);
  const boxTop = stacked ? pad * 2 + 62 : pad;
  const openBox = {
    left: pad + column,
    top: boxTop,
    width: openW - pad * 2 - column,
    height: openH - openCap - pad * 2 - boxTop,
  };

  // Biggest comfortable type that still fits all the bullets in the box.
  const boxPad = stacked ? 16 : clamp(18, openBox.width * 0.035, 34);
  const chars = Math.max(...experiences.map((e) => e.points.join("").length));
  const area = (openBox.width - boxPad * 2) * (openBox.height - boxPad * 2);
  const textSize = clamp(12.5, Math.sqrt(area / (chars * 1.08)), 21);

  const base = { stacked, pad, w, h, openBox, boxPad, textSize, column, numberBig, metaTop };
  const before = (text) => font.bearings[text[0]].before;
  const after = (text) => font.bearings[text.at(-1)].after;

  if (mode === "open") {
    const start = pad - before(exp.title) * openSize;
    const natural = (widthOf(exp.title, font) - before(exp.title) - after(exp.title)) * openSize;
    const gap = (openW - pad * 2 - natural) / (exp.title.length - 1);
    return {
      ...base,
      box: openBox,
      title: { size: openSize, x: letterOffsets(exp.title, font, openSize, gap).map((x) => x + start), y: h - pad },
      number: { size: numberBig, x: pad - before(exp.number) * numberBig, y: pad + numberBig * font.cap },
    };
  }

  if (mode === "strip") {
    const size = stacked ? (strip * 0.42) / font.cap : (strip - pad * 1.6) / widthOf("BITS", font);
    const numberSize = stacked ? size : 20;
    const left = stacked ? pad : (strip - widthOf(exp.short, font) * size) / 2;
    const y = stacked ? (strip + size * font.cap) / 2 : h - pad;
    return {
      ...base,
      box: stacked
        ? { left: w * 0.45, top: pad, width: w * 0.25, height: strip - pad * 2 }
        : { left: pad * 0.8, top: pad, width: strip - pad * 1.6, height: h * 0.4 },
      title: { size, x: letterOffsets(exp.title, font, size).map((x) => x + left), y },
      number: stacked
        ? { size: numberSize, x: w - pad - widthOf(exp.number, font) * numberSize, y }
        : { size: numberSize, x: (strip - widthOf(exp.number, font) * numberSize) / 2, y: h * 0.62 },
    };
  }

  const size = Math.min((h * (stacked ? 0.24 : 0.27)) / font.cap, (w - pad * 2 - 40) / widthOf("BITS", font));
  const left = w - pad - (widthOf(exp.short, font) - after(exp.short)) * size;
  const numberSize = stacked ? 18 : 24;
  return {
    ...base,
    box: { left: pad, top: pad, width: w - pad * 2, height: h - pad * 3 - size * font.cap - (stacked ? 40 : 56) },
    title: { size, x: letterOffsets(exp.title, font, size).map((x) => x + left), y: h - pad },
    number: { size: numberSize, x: pad, y: h - pad - size * font.cap + numberSize * font.cap },
  };
}

function RichText({ text }) {
  return text.split("**").map((part, i) => (i % 2 ? <strong key={i} style={{ fontWeight: 700 }}>{part}</strong> : part));
}

function Panel({ exp, mode, size, font, animate, onOpen, onToggle }) {
  const pointer = useRef(null);
  const l = layoutPanel(exp, mode, size, font);
  const { colors } = exp;
  const isOpen = mode === "open";
  const isRest = mode === "rest";

  const move = (...props) => (animate ? props.map((p) => `${p} ${DURATION}s ${EASE}`).join(", ") : "none");
  // Text leaves quickly and arrives once the panel has mostly settled.
  const fade = (visible) => ({
    opacity: visible ? 1 : 0,
    visibility: visible ? "visible" : "hidden",
    transition: !animate ? "none" : visible
      ? "opacity 0.35s ease 0.35s, visibility 0s linear 0.35s"
      : "opacity 0.15s ease, visibility 0s linear 0.15s",
  });

  return (
    <article
      onPointerEnter={(e) => { if (e.pointerType === "mouse") onOpen(); }}
      onPointerDown={(e) => { pointer.current = e.pointerType; }}
      onClick={() => {
        // A mouse has already opened the panel by hovering; touch and keyboard toggle it.
        if (pointer.current === "mouse") onOpen();
        else onToggle();
        pointer.current = null;
      }}
      style={{
        position: "relative", flex: "none", overflow: "hidden",
        width: l.w, height: l.h, background: colors.panel, color: colors.ink,
        fontFamily: "sans-serif", transition: move("width", "height"),
      }}
    >
      {/* solid box holding the internship text */}
      <div style={{ position: "absolute", overflow: "hidden", background: colors.box, color: colors.boxInk, ...l.box, transition: move("left", "top", "width", "height") }}>
        <p aria-hidden={!isRest} style={{
          position: "absolute", left: l.boxPad, top: l.boxPad,
          width: (l.stacked ? size.W : size.W / 2) - l.pad * 2 - l.boxPad * 2,
          fontSize: l.stacked ? "1.45rem" : clamp(22, Math.min(size.W * 0.034, size.H * 0.078), 58),
          fontWeight: 600, lineHeight: 1.12, letterSpacing: "-0.025em", ...fade(isRest),
        }}>
          {exp.summary}
        </p>
        <ul id={`experience-${exp.number}`} style={{
          position: "absolute", left: 0, top: 0, width: l.openBox.width, height: l.openBox.height, padding: l.boxPad,
          listStyle: "none", display: "flex", flexDirection: "column", gap: "0.9em",
          fontSize: l.textSize, lineHeight: 1.5, ...fade(isOpen),
        }}>
          {exp.points.map((pt) => <li key={pt}><RichText text={pt} /></li>)}
        </ul>
      </div>

      {/* closed: role and dates under the box */}
      <div style={{
        position: "absolute", left: l.pad, right: l.pad, top: isRest ? l.box.top + l.box.height + (l.stacked ? 9 : 14) : "50%",
        display: "flex", justifyContent: "space-between", gap: "1rem", whiteSpace: "nowrap",
        fontSize: l.stacked ? "0.72rem" : "clamp(0.75rem, 1vw, 0.95rem)", fontWeight: 600, ...fade(isRest),
      }}>
        {!l.stacked && <span>{exp.role}</span>}
        <span>{exp.period}</span>
      </div>

      {/* open: details beside the box (above it on narrow screens) */}
      <div style={{
        position: "absolute",
        left: l.stacked ? l.pad + 74 : l.pad,
        top: l.stacked ? l.pad : l.metaTop,
        width: l.stacked ? size.W - l.pad * 2 - 74 : l.column - l.pad,
        height: l.stacked ? "auto" : l.openBox.top + l.openBox.height - l.metaTop,
        display: "flex", flexDirection: "column", justifyContent: "space-between",
        lineHeight: 1.25, ...fade(isOpen),
      }}>
        <div>
          <p style={{ whiteSpace: l.stacked ? "nowrap" : "normal", fontSize: l.stacked ? "0.8rem" : "clamp(0.95rem, 1.35vw, 1.3rem)", fontWeight: 700, letterSpacing: "-0.01em" }}>{exp.role}</p>
          <p style={{ fontSize: l.stacked ? "0.75rem" : "clamp(0.78rem, 1vw, 0.95rem)", marginTop: "0.35em" }}>{l.stacked ? exp.orgShort : exp.org}</p>
          <p style={{ fontSize: l.stacked ? "0.75rem" : "clamp(0.78rem, 1vw, 0.95rem)", marginTop: "0.15em" }}>{exp.period}</p>
        </div>
        {!l.stacked && (
          <p style={{ fontSize: "clamp(0.75rem, 0.95vw, 0.9rem)", fontWeight: 600, lineHeight: 1.4 }}>
            {exp.stack.join(", ")}
          </p>
        )}
      </div>

      {/* number + title. Drawn as SVG so every letter can scale smoothly from its baseline. */}
      <svg aria-hidden="true" width="100%" height="100%" style={{ position: "absolute", inset: 0, pointerEvents: "none", overflow: "hidden" }}>
        <text fontFamily={FONT} fontSize="100" fill={colors.ink} style={{
          transform: `translate(${l.number.x}px, ${l.number.y}px) scale(${l.number.size / 100})`,
          transition: move("transform"),
        }}>
          {exp.number}
        </text>
        {[...exp.title].map((char, i) => (
          <text key={i} fontFamily={FONT} fontSize="100" fill={colors.ink} style={{
            transform: `translate(${l.title.x[i]}px, ${l.title.y}px) scale(${l.title.size / 100})`,
            opacity: isOpen || i < exp.short.length ? 1 : 0,
            transition: move("transform", "opacity"),
          }}>
            {char}
          </text>
        ))}
      </svg>

      <h3 style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: "30%" }}>
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={`experience-${exp.number}`}
          aria-label={`${exp.org}, ${exp.role}, ${exp.period}`}
          style={{ width: "100%", height: "100%", background: "none", border: "none", outlineOffset: "-4px" }}
        />
      </h3>
    </article>
  );
}

export default function Experience({ isActive }) {
  const [open, setOpen] = useState(null);
  const [size, setSize] = useState(null);
  const [font, setFont] = useState(null);
  const stageRef = useRef(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      setSize({ W: entry.contentRect.width, H: entry.contentRect.height });
    });
    observer.observe(stageRef.current);
    return () => observer.disconnect();
  }, []);

  // Titles are positioned letter by letter, so wait for the real font's metrics.
  useEffect(() => {
    let cancelled = false;
    const measure = () => { if (!cancelled) setFont(measureFont()); };
    document.fonts.load(`100px ${FONT}`).then(measure, measure);
    return () => { cancelled = true; };
  }, []);

  const current = isActive ? open : null;

  return (
    <div inert={!isActive} style={{ width: "100%", height: "100%", background: "#1a1a18", overflowY: "auto", display: "flex", flexDirection: "column", padding: "clamp(1.5rem, 5vh, 3rem) max(6vw, 3.4rem) clamp(1.2rem, 4vh, 2.5rem) 6vw" }}>
      <h2 style={{ flex: "none", fontFamily: FONT, fontSize: "clamp(3rem, min(10vw, 15vh), 7rem)", fontWeight: 700, color: "#e8e0d5", lineHeight: 0.9, marginBottom: "clamp(1.2rem, 3.5vh, 2.2rem)", letterSpacing: "-0.02em" }}>
        <ScrambleText text="EXPERIENCE" trigger={isActive} />
      </h2>

      <div
        ref={stageRef}
        onPointerLeave={(e) => { if (e.pointerType === "mouse") setOpen(null); }}
        style={{ flex: size?.W < 700 ? "1 0 660px" : "1 0 420px", display: "flex", flexDirection: size?.W < 700 ? "column" : "row", overflow: "hidden" }}
      >
        {size && font && experiences.map((exp, i) => (
          <Panel
            key={exp.number}
            exp={exp}
            mode={current === null ? "rest" : current === i ? "open" : "strip"}
            size={size}
            font={font}
            animate={!reducedMotion}
            onOpen={() => setOpen(i)}
            onToggle={() => setOpen((o) => (o === i ? null : i))}
          />
        ))}
      </div>
    </div>
  );
}
