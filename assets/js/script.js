document.addEventListener("DOMContentLoaded", async () => {
    try {
        const CALLIGRAPHY_STROKES = [
            {
                d: "M 297 308 C 284 301, 285 282, 303 261 C 325 236, 360 208, 386 184 C 416 156, 438 130, 426 122",
                widths: [
                    [0.0, 1.6],
                    [0.16, 3.2],
                    [0.42, 2.7],
                    [0.75, 2.0],
                    [1.0, 1.7]
                ],
                speedMult: 0.95,
                pauseAfter: 0
            },
            {
                d: "M 426 122 C 416 116, 402 146, 386 184 C 372 217, 362 258, 351 293 C 334 348, 304 416, 260 468 C 224 510, 184 527, 155 523",
                widths: [
                    [0.0, 1.7],
                    [0.14, 3.8],
                    [0.34, 6.2],
                    [0.54, 6.5],
                    [0.74, 4.8],
                    [0.88, 2.7],
                    [1.0, 2.0]
                ],
                speedMult: 1.05,
                pauseAfter: 0
            },
            {
                d: "M 155 523 C 134 520, 124 508, 134 484 C 156 432, 240 364, 351 293 C 406 258, 452 232, 482 224",
                widths: [
                    [0.0, 2.0],
                    [0.12, 1.9],
                    [0.5, 1.8],
                    [0.88, 1.7],
                    [1.0, 1.5]
                ],
                speedMult: 1.2,
                pauseAfter: 45
            },
            {
                d: "M 482 224 C 464 226, 442 246, 424 274 C 412 293, 416 310, 432 308 C 452 305, 476 266, 500 222",
                widths: [
                    [0.0, 1.5],
                    [0.12, 2.8],
                    [0.28, 6.2],
                    [0.42, 6.4],
                    [0.52, 3.6],
                    [0.6, 2.0],
                    [1.0, 1.8]
                ],
                speedMult: 0.82,
                pauseAfter: 45
            },
            {
                d: "M 500 222 C 492 242, 484 264, 482 278 C 480 291, 492 292, 506 276 C 522 258, 538 230, 553 209",
                widths: [
                    [0.0, 3.4],
                    [0.12, 5.8],
                    [0.28, 6.0],
                    [0.4, 3.8],
                    [0.48, 2.1],
                    [0.62, 1.8],
                    [1.0, 2.2]
                ],
                speedMult: 0.85,
                pauseAfter: 45
            },
            {
                d: "M 553 209 C 545 228, 536 250, 537 262 C 538 273, 552 275, 568 260 C 586 243, 606 208, 622 182",
                widths: [
                    [0.0, 4.2],
                    [0.14, 6.2],
                    [0.28, 5.6],
                    [0.4, 2.8],
                    [0.5, 2.1],
                    [0.75, 1.9],
                    [1.0, 2.4]
                ],
                speedMult: 0.85,
                pauseAfter: 55
            },
            {
                d: "M 622 182 C 608 202, 595 244, 586 282 C 574 332, 560 384, 526 420 C 502 445, 482 453, 466 449",
                widths: [
                    [0.0, 4.4],
                    [0.16, 6.4],
                    [0.36, 6.8],
                    [0.6, 5.8],
                    [0.8, 3.6],
                    [0.92, 2.3],
                    [1.0, 2.0]
                ],
                speedMult: 1.0,
                pauseAfter: 0
            },
            {
                d: "M 466 449 C 448 444, 441 428, 450 404 C 464 366, 524 322, 586 282 C 662 233, 764 166, 822 112 C 850 86, 853 59, 822 51 C 796 45, 766 53, 740 63",
                widths: [
                    [0.0, 2.0],
                    [0.1, 1.85],
                    [0.55, 1.75],
                    [0.78, 1.55],
                    [0.88, 1.15],
                    [0.95, 0.7],
                    [1.0, 0.35]
                ],
                speedMult: 1.25,
                pauseAfter: 0
            }
        ];

        const BASE_WRITE_SPEED = 540;
        const HOLD_AFTER_FINISH_MS = 1200;

        const SVG_NS = "http://www.w3.org/2000/svg";
        const overlay = document.getElementById("intro-overlay");
        const enterBtn = document.getElementById("enter-btn");
        const svg = document.getElementById("signature-svg");
        const glowLayer = document.getElementById("glow-layer");
        const bodyLayer = document.getElementById("body-layer");
        const canvas = document.getElementById("sparkle-canvas");
        if (!overlay || !enterBtn || !svg || !glowLayer || !bodyLayer || !canvas) {
            throw new Error("Signature intro markup is incomplete");
        }

        overlay.hidden = false;
        canvas.hidden = false;
        document.documentElement.classList.add("intro-locked");
        document.body.classList.add("intro-locked");

        if (window.getComputedStyle(overlay).position !== "fixed") {
            throw new Error("Signature intro styles are unavailable");
        }

        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Signature canvas is unavailable");

        function sampleWidth(keyframes, t) {
            if (t <= keyframes[0][0]) return keyframes[0][1];
            for (let i = 0; i < keyframes.length - 1; i++) {
                const [t0, w0] = keyframes[i];
                const [t1, w1] = keyframes[i + 1];
                if (t <= t1) {
                    const u = (t - t0) / (t1 - t0);
                    const s = (1 - Math.cos(u * Math.PI)) * 0.5;
                    return w0 + (w1 - w0) * s;
                }
            }
            return keyframes[keyframes.length - 1][1];
        }

        function prepareStrokes() {
            const prepared = [];
            let cursorTime = 0;

            CALLIGRAPHY_STROKES.forEach((def) => {
                const tempPath = document.createElementNS(SVG_NS, "path");
                tempPath.setAttribute("d", def.d);
                tempPath.setAttribute("visibility", "hidden");
                svg.appendChild(tempPath);
                const len = tempPath.getTotalLength();
                if (!Number.isFinite(len) || len <= 0)
                    throw new Error("Invalid signature path length");
                const steps = Math.max(48, Math.ceil(len / 2.2));

                const pts = [];
                for (let i = 0; i <= steps; i++) {
                    const t = i / steps;
                    const p = tempPath.getPointAtLength(t * len);
                    pts.push({ x: p.x, y: p.y, t, r: sampleWidth(def.widths, t) });
                }

                tempPath.remove();

                for (let i = 0; i <= steps; i++) {
                    const prev = pts[Math.max(0, i - 1)];
                    const next = pts[Math.min(steps, i + 1)];
                    const dx = next.x - prev.x;
                    const dy = next.y - prev.y;
                    const mag = Math.hypot(dx, dy) || 1;
                    pts[i].tx = dx / mag;
                    pts[i].ty = dy / mag;
                    pts[i].nx = -pts[i].ty;
                    pts[i].ny = pts[i].tx;
                }

                const glowEl = document.createElementNS(SVG_NS, "path");
                glowEl.setAttribute("class", "callig-glow");
                glowLayer.appendChild(glowEl);

                const bodyEl = document.createElementNS(SVG_NS, "path");
                bodyEl.setAttribute("class", "callig-body");
                bodyLayer.appendChild(bodyEl);

                const speed = BASE_WRITE_SPEED * (def.speedMult || 1);
                const duration = (len / speed) * 1000;

                const strokeObj = {
                    pts,
                    startTime: cursorTime,
                    duration,
                    endTime: cursorTime + duration,
                    glowEl,
                    bodyEl,
                    completed: false
                };

                cursorTime = strokeObj.endTime + (def.pauseAfter || 0);
                prepared.push(strokeObj);
            });

            return { prepared, totalDuration: cursorTime };
        }

        const { prepared: strokes, totalDuration } = prepareStrokes();

        function buildRibbonPath(pts, progress) {
            if (progress <= 0.001) return null;

            const exactIdx = progress * (pts.length - 1);
            const maxIdx = Math.floor(exactIdx);
            const frac = exactIdx - maxIdx;

            let tip;
            if (maxIdx >= pts.length - 1) {
                tip = pts[pts.length - 1];
            } else {
                const a = pts[maxIdx];
                const b = pts[maxIdx + 1];
                const tx = a.tx + (b.tx - a.tx) * frac;
                const ty = a.ty + (b.ty - a.ty) * frac;
                const mag = Math.hypot(tx, ty) || 1;
                tip = {
                    x: a.x + (b.x - a.x) * frac,
                    y: a.y + (b.y - a.y) * frac,
                    r: a.r + (b.r - a.r) * frac,
                    tx: tx / mag,
                    ty: ty / mag,
                    nx: -(ty / mag),
                    ny: tx / mag
                };
            }

            const leftPts = [];
            const rightPts = [];
            for (let i = 0; i <= maxIdx; i++) {
                const p = pts[i];
                leftPts.push([p.x + p.nx * p.r, p.y + p.ny * p.r]);
                rightPts.push([p.x - p.nx * p.r, p.y - p.ny * p.r]);
            }

            if (frac > 0.01 && maxIdx < pts.length - 1) {
                leftPts.push([tip.x + tip.nx * tip.r, tip.y + tip.ny * tip.r]);
                rightPts.push([tip.x - tip.nx * tip.r, tip.y - tip.ny * tip.r]);
            }

            const tipCap = [
                [
                    tip.x + (tip.nx * 0.707 + tip.tx * 0.707) * tip.r,
                    tip.y + (tip.ny * 0.707 + tip.ty * 0.707) * tip.r
                ],
                [tip.x + tip.tx * tip.r, tip.y + tip.ty * tip.r],
                [
                    tip.x + (-tip.nx * 0.707 + tip.tx * 0.707) * tip.r,
                    tip.y + (-tip.ny * 0.707 + tip.ty * 0.707) * tip.r
                ]
            ];

            const st = pts[0];
            const startCap = [
                [
                    st.x + (-st.nx * 0.707 - st.tx * 0.707) * st.r,
                    st.y + (-st.ny * 0.707 - st.ty * 0.707) * st.r
                ],
                [st.x - st.tx * st.r, st.y - st.ty * st.r],
                [
                    st.x + (st.nx * 0.707 - st.tx * 0.707) * st.r,
                    st.y + (st.ny * 0.707 - st.ty * 0.707) * st.r
                ]
            ];

            const parts = [`M ${leftPts[0][0].toFixed(1)} ${leftPts[0][1].toFixed(1)}`];
            for (let i = 1; i < leftPts.length; i++) {
                parts.push(`L ${leftPts[i][0].toFixed(1)} ${leftPts[i][1].toFixed(1)}`);
            }
            for (const p of tipCap) parts.push(`L ${p[0].toFixed(1)} ${p[1].toFixed(1)}`);
            for (let i = rightPts.length - 1; i >= 0; i--) {
                parts.push(`L ${rightPts[i][0].toFixed(1)} ${rightPts[i][1].toFixed(1)}`);
            }
            for (const p of startCap) parts.push(`L ${p[0].toFixed(1)} ${p[1].toFixed(1)}`);
            parts.push("Z");

            return { d: parts.join(" "), tip };
        }

        function svgToViewport(x, y) {
            const pt = svg.createSVGPoint();
            pt.x = x;
            pt.y = y;
            const ctm = svg.getScreenCTM();
            return ctm ? pt.matrixTransform(ctm) : { x: 0, y: 0 };
        }

        let dpr = Math.min(window.devicePixelRatio || 1, 2);
        function resizeCanvas() {
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = window.innerWidth * dpr;
            canvas.height = window.innerHeight * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        window.addEventListener("resize", resizeCanvas);
        resizeCanvas();

        const SPARK_COLORS = ["#fffdf0", "#ffe79e", "#f0b94b", "#cf8d28"];
        let particles = [];
        const inkMode = false;
        let rafId = null;
        let revealTimer = null;

        class SparkParticle {
            constructor(x, y) {
                const angle = Math.random() * Math.PI * 2;
                const spread = Math.random() * 6;
                this.x = x + Math.cos(angle) * spread;
                this.y = y + Math.sin(angle) * spread;
                this.vx = (Math.random() - 0.5) * 0.45;
                this.vy = -0.15 - Math.random() * 0.42;
                this.radius =
                    Math.random() < 0.22 ? 2.1 + Math.random() * 1.4 : 0.8 + Math.random() * 1.3;
                this.color = SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)];
                this.life = 0;
                this.maxLife = 1050 + Math.random() * 1550;
                this.twinkleSpeed = 0.008 + Math.random() * 0.012;
                this.twinklePhase = Math.random() * Math.PI * 2;
            }

            update(dt) {
                this.life += dt;
                const step = dt / 16.67;
                this.x += this.vx * step;
                this.y += this.vy * step;
                this.vx *= 0.99;
                this.vy *= 0.99;
            }

            draw(context) {
                const p = this.life / this.maxLife;
                if (p >= 1) return;
                const fade = p < 0.12 ? p / 0.12 : 1 - (p - 0.12) / 0.88;
                const twinkle =
                    0.6 + 0.4 * Math.sin(this.life * this.twinkleSpeed + this.twinklePhase);
                context.save();
                context.globalAlpha = Math.max(0, fade * twinkle);
                context.shadowBlur = this.radius * 5;
                context.shadowColor = this.color;
                context.fillStyle = this.color;
                context.beginPath();
                context.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
                context.fill();
                context.restore();
            }

            get isDead() {
                return this.life >= this.maxLife;
            }
        }

        function drawPenFlare(x, y, intensity) {
            if (inkMode || intensity <= 0.01) return;
            const grad = ctx.createRadialGradient(x, y, 0, x, y, 16);
            grad.addColorStop(0, `rgba(255, 250, 224, ${0.88 * intensity})`);
            grad.addColorStop(0.35, `rgba(244, 196, 92, ${0.44 * intensity})`);
            grad.addColorStop(1, "rgba(244, 196, 92, 0)");
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(x, y, 16, 0, Math.PI * 2);
            ctx.fill();
        }

        function strokeEase(t) {
            const sine = -(Math.cos(Math.PI * t) - 1) / 2;
            return sine * 0.35 + t * 0.65;
        }

        function resetAnimation() {
            if (rafId) cancelAnimationFrame(rafId);
            if (revealTimer) clearTimeout(revealTimer);
            particles = [];
            ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

            strokes.forEach((s) => {
                s.completed = false;
                s.glowEl.setAttribute("d", "");
                s.bodyEl.setAttribute("d", "");
            });
        }

        function playSignature() {
            enterBtn.classList.add("hidden");
            overlay.focus({ preventScroll: true });

            let startTimestamp = null;
            let lastTimestamp = null;
            let lastTipScreen = null;
            let distCarry = 0;
            let revealScheduled = false;

            function tick(now) {
                if (!startTimestamp) {
                    startTimestamp = now;
                    lastTimestamp = now;
                }

                const dt = Math.min(now - lastTimestamp, 50);
                lastTimestamp = now;
                const elapsed = now - startTimestamp;

                let activeTip = null;
                let activeProgress = 0;

                for (const s of strokes) {
                    if (elapsed < s.startTime) break;

                    if (elapsed >= s.endTime) {
                        if (!s.completed) {
                            const full = buildRibbonPath(s.pts, 1);
                            s.glowEl.setAttribute("d", full.d);
                            s.bodyEl.setAttribute("d", full.d);
                            s.completed = true;
                        }
                    } else {
                        const rawP = (elapsed - s.startTime) / s.duration;
                        const easedP = strokeEase(rawP);
                        const result = buildRibbonPath(s.pts, easedP);
                        if (result) {
                            s.glowEl.setAttribute("d", result.d);
                            s.bodyEl.setAttribute("d", result.d);
                            activeTip = result.tip;
                            activeProgress = elapsed / totalDuration;
                        }
                    }
                }

                ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

                if (activeTip && !inkMode) {
                    const screenPt = svgToViewport(activeTip.x, activeTip.y);

                    if (lastTipScreen) {
                        const moved = Math.hypot(
                            screenPt.x - lastTipScreen.x,
                            screenPt.y - lastTipScreen.y
                        );
                        if (moved < 80) {
                            distCarry += moved;
                            const SPAWN_EVERY_PX = 8;
                            while (distCarry >= SPAWN_EVERY_PX) {
                                distCarry -= SPAWN_EVERY_PX;
                                particles.push(new SparkParticle(screenPt.x, screenPt.y));
                            }
                        }
                    }
                    lastTipScreen = screenPt;

                    const flareAlpha =
                        activeProgress < 0.04
                            ? activeProgress / 0.04
                            : activeProgress > 0.94
                              ? (1 - activeProgress) / 0.06
                              : 1;
                    drawPenFlare(screenPt.x, screenPt.y, flareAlpha);
                } else {
                    lastTipScreen = null;
                }

                for (let i = particles.length - 1; i >= 0; i--) {
                    particles[i].update(dt);
                    particles[i].draw(ctx);
                    if (particles[i].isDead) particles.splice(i, 1);
                }

                const allDone = elapsed >= totalDuration;
                if (allDone && !revealScheduled) {
                    revealScheduled = true;
                    revealTimer = setTimeout(() => {
                        dismissSplashScreen();
                    }, HOLD_AFTER_FINISH_MS);
                }

                if (!allDone || particles.length > 0) {
                    rafId = requestAnimationFrame(tick);
                }
            }

            rafId = requestAnimationFrame(tick);
        }

        const splashAudioUrl = new URL(
            "assets/audio/splash.wav",
            document.baseURI || window.location.href
        ).href;
        const splashAudio = new Audio();
        splashAudio.preload = "none";
        splashAudio.volume = 1;

        splashAudio.setAttribute("playsinline", "");
        splashAudio.setAttribute("webkit-playsinline", "");
        splashAudio.playsInline = true;
        splashAudio.style.display = "none";
        document.body.appendChild(splashAudio);
        const splashReduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        function setBackgroundInert(locked) {
            document
                .querySelectorAll("header, main, footer, #readingModal, #toast, .reading-progress")
                .forEach((el) => {
                    el.inert = locked;
                });
        }

        function fadeOutAndStopSplashAudio() {
            if (splashAudio.paused) {
                splashAudio.currentTime = 0;
                return;
            }

            const startVol = splashAudio.volume;
            const fadeMs = 350;
            const startedAt = performance.now();

            function step(now) {
                const t = Math.min(1, Math.max(0, (now - startedAt) / fadeMs));
                splashAudio.volume = startVol * (1 - t);
                if (t < 1) {
                    requestAnimationFrame(step);
                } else {
                    splashAudio.pause();
                    splashAudio.currentTime = 0;
                    splashAudio.volume = startVol;
                }
            }

            requestAnimationFrame(step);
        }

        function playSplashAudioFromGesture() {
            try {
                splashAudio.currentTime = 0;
            } catch (e) {
                console.warn(e);
            }

            if (!splashAudio.src) splashAudio.src = splashAudioUrl;
            const playPromise = splashAudio.play();
            if (playPromise && typeof playPromise.catch === "function") {
                playPromise.catch((err) => {
                    console.warn("Splash audio could not play:", err);
                });
            }
        }

        let splashHasStarted = false;
        let splashDismissed = false;

        function dismissSplashScreen() {
            if (splashDismissed) return;
            splashDismissed = true;
            if (rafId !== null) cancelAnimationFrame(rafId);
            if (revealTimer !== null) clearTimeout(revealTimer);
            window.removeEventListener("resize", resizeCanvas);

            fadeOutAndStopSplashAudio();
            setBackgroundInert(false);
            document.documentElement.classList.remove("intro-locked");
            document.body.classList.remove("intro-locked");
            enterBtn.classList.add("hidden");
            overlay.classList.add("fade-out");
            canvas.classList.add("fade-out");
            overlay.inert = true;
            overlay.removeAttribute("tabindex");
            overlay.setAttribute("aria-hidden", "true");
        }

        function handleSplashActivate(event) {
            if (splashDismissed) return;
            event.preventDefault();

            if (splashReduceMotion || splashHasStarted) {
                dismissSplashScreen();
                return;
            }

            splashHasStarted = true;
            resetAnimation();

            playSplashAudioFromGesture();
            playSignature();
        }

        overlay.setAttribute("tabindex", "0");
        overlay.setAttribute("role", "dialog");
        overlay.setAttribute(
            "aria-label",
            "Welcome animation. Press Enter to begin, or again to skip."
        );
        overlay.setAttribute("aria-modal", "true");
        setBackgroundInert(true);
        enterBtn.focus({ preventScroll: true });
        overlay.addEventListener("click", handleSplashActivate);
        overlay.addEventListener("keydown", (event) => {
            if (event.target !== enterBtn && (event.key === "Enter" || event.key === " ")) {
                handleSplashActivate(event);
            }
        });
    } catch (error) {
        console.warn("Signature intro unavailable:", error);
        document.documentElement.classList.remove("intro-locked");
        document.body.classList.remove("intro-locked");
        document.getElementById("intro-overlay")?.remove();
        document.getElementById("sparkle-canvas")?.remove();
        document.getElementById("splashScreen")?.remove();
        document
            .querySelectorAll("header, main, footer, #readingModal, #toast, .reading-progress")
            .forEach((el) => {
                el.inert = false;
            });
    }

    let writings = [];
    try {
        const response = await fetch("assets/data/writings.json");
        if (!response.ok) throw new Error("Failed to load writings");
        writings = await response.json();
    } catch (error) {
        console.error("Error loading writings:", error);
        return;
    }

    const featuredContainer = document.getElementById("featuredPoem");

    function languageView(language) {
        const key = (language || "").toLowerCase();
        if (key === "hindi") return { className: "hi", htmlLang: "hi", dataLang: "devanagari" };
        if (key === "gujarati") return { className: "gu", htmlLang: "gu", dataLang: "gujarati" };
        return { className: "en", htmlLang: "en", dataLang: "english" };
    }

    const FAVORITES_KEY = "alfaaz-favorites";
    const favorites = loadFavorites();
    let filterSystem = null;
    let currentFeaturedId = null;
    let readingId = null;
    let toastTimer = 0;

    function loadFavorites() {
        try {
            const stored = JSON.parse(localStorage.getItem(FAVORITES_KEY) || "[]");
            return new Set(Array.isArray(stored) ? stored.map(Number) : []);
        } catch {
            return new Set();
        }
    }

    function persistFavorites() {
        try {
            localStorage.setItem(FAVORITES_KEY, JSON.stringify([...favorites]));
        } catch (e) {
            console.warn(e);
        }
    }

    function showToast(message) {
        const toast = document.getElementById("toast");
        if (!toast) return;
        toast.textContent = message;
        toast.classList.add("show");
        window.clearTimeout(toastTimer);
        toastTimer = window.setTimeout(() => {
            toast.classList.remove("show");
        }, 2400);
    }

    function escapeHtml(value) {
        return String(value)
            .replaceAll("&", "&amp;")
            .replaceAll("<", "&lt;")
            .replaceAll(">", "&gt;")
            .replaceAll('"', "&quot;");
    }

    function opusLabel(id) {
        return `№ ${String(id).padStart(3, "0")}`;
    }

    function verseMarkup(content) {
        return content
            .trim()
            .split(/\n{2,}/)
            .filter((stanza) => stanza.trim())
            .map(
                (stanza) =>
                    `<div class="stanza">${escapeHtml(stanza).replaceAll("\n", "<br>")}</div>`
            )
            .join("");
    }

    async function copyVerse(text) {
        try {
            await navigator.clipboard.writeText(text);
            showToast("Verse copied");
        } catch {
            showToast("Could not copy the verse");
        }
    }

    function paintFavorite(id) {
        const saved = favorites.has(id);
        document.querySelectorAll(`[data-save-id="${id}"]`).forEach((button) => {
            button.classList.toggle("is-saved", saved);
            button.setAttribute("aria-pressed", String(saved));
            const label = button.querySelector(".save-label");
            if (label) label.textContent = saved ? "Saved" : "Save to Favorites";
        });
    }

    function toggleFavorite(id) {
        if (favorites.has(id)) {
            favorites.delete(id);
            showToast("Removed from favorites");
        } else {
            favorites.add(id);
            showToast("Saved to favorites");
        }
        persistFavorites();
        paintFavorite(id);
        if (filterSystem && filterSystem.state.savedOnly) filterSystem.applyFilters();
    }

    function createPoemCard(item) {
        const lang = languageView(item.language);
        const saved = favorites.has(item.id);
        const article = document.createElement("article");
        article.className = "poem-card fade-in";
        article.dataset.id = String(item.id);
        article.dataset.lang = lang.dataLang;
        article.dataset.type = item.type.toLowerCase().split(" ")[0];
        article.tabIndex = 0;
        article.setAttribute("aria-labelledby", `title-${item.id}`);

        const tags = Array.isArray(item.tags) ? item.tags.slice(0, 4) : [];
        const tagButtons = tags
            .map(
                (tag) =>
                    `<button type="button" class="tag" data-action="tag" data-value="${escapeHtml(tag)}">${escapeHtml(tag)}</button>`
            )
            .join("");
        const devices = Array.isArray(item.literary_devices)
            ? item.literary_devices.slice(0, 5)
            : [];
        const deviceButtons = devices
            .map(
                (device) =>
                    `<button type="button" class="device-tag" data-action="device" data-value="${escapeHtml(device)}">${escapeHtml(device)}</button>`
            )
            .join("");
        const isLongPoem = item.content.trim().split("\n").length > 18;

        article.innerHTML = `
            <span class="corner corner-nw" aria-hidden="true"></span>
            <span class="corner corner-ne" aria-hidden="true"></span>
            <span class="corner corner-sw" aria-hidden="true"></span>
            <span class="corner corner-se" aria-hidden="true"></span>
            <span class="opus-mark" aria-hidden="true">${opusLabel(item.id)}</span>
            <header class="card-header art-head">
                <h3 class="card-title ${lang.className}" id="title-${item.id}">#${item.id}</h3>
                <div class="card-meta">
                    <span class="meta-type">${escapeHtml(item.type)}</span>
                    ${item.structure ? `<span class="meta-separator">•</span><span class="meta-structure">${escapeHtml(item.structure)}</span>` : ""}
                </div>
            </header>
            <div class="card-body ${lang.className}${isLongPoem ? " is-clamped" : ""}" lang="${lang.htmlLang}">${verseMarkup(item.content)}</div>
            ${isLongPoem ? '<p class="card-read-more">Tap to read full piece</p>' : ""}
            <footer class="card-footer">
                <div class="footer-primary">
                    ${tagButtons}
                    <span class="lang">${escapeHtml(item.language)}</span>
                </div>
                ${deviceButtons ? `<div class="footer-secondary">${deviceButtons}</div>` : ""}
            </footer>
            <div class="card-actions">
                <button type="button" class="card-action" data-action="copy">Copy Verse</button>
                <button type="button" class="card-action${saved ? " is-saved" : ""}" data-action="save" data-save-id="${item.id}" aria-pressed="${saved}">
                    <span class="heart-mark" aria-hidden="true">♥</span>
                    <span class="save-label">${saved ? "Saved" : "Save to Favorites"}</span>
                </button>
            </div>
        `;

        article.addEventListener("pointermove", (event) => {
            if (event.pointerType === "touch") return;
            const rect = article.getBoundingClientRect();
            article.style.setProperty("--mouse-x", `${event.clientX - rect.left}px`);
            article.style.setProperty("--mouse-y", `${event.clientY - rect.top}px`);
            article.classList.add("is-lit");
        });
        article.addEventListener("pointerleave", () => {
            article.classList.remove("is-lit");
        });
        return article;
    }

    const potentialFeatured = writings.filter(
        (item) =>
            (item.type.includes("Ghazal") ||
                item.type.includes("Nazm") ||
                item.type.includes("Poem")) &&
            item.content.length > 100
    );

    function renderFeatured(item) {
        if (!featuredContainer || !item) return;
        currentFeaturedId = item.id;
        const lang = languageView(item.language);
        const imagery =
            item.imagery && item.imagery !== "None"
                ? `<p class="poem-imagery"><span>Imagery</span>${escapeHtml(item.imagery)}</p>`
                : "";
        featuredContainer.innerHTML = `
            <h3 class="poem-title ${lang.className}">#${item.id}</h3>
            <p class="poem-author">— ${escapeHtml(item.type)}</p>
            <div class="poem-text ${lang.className}" lang="${lang.htmlLang}">
                ${verseMarkup(item.content)}
            </div>
            ${imagery}
        `;
        featuredContainer.classList.add("visible");
    }

    class AdvancedFilterSystem {
        constructor(data) {
            this.data = data;
            this.visible = data.slice();
            this.state = {
                mood: new Set(),
                theme: new Set(),
                type: new Set(),
                tags: new Set(),
                structure: new Set(),
                devices: new Set(),
                lang: "all",
                query: "",
                sort: "default",
                order: null,
                savedOnly: false,
                view: "grid"
            };
            this.metadata = this.extractMetadata(data);

            this.observer = new IntersectionObserver(
                (entries) => {
                    entries.forEach((entry) => {
                        if (entry.isIntersecting) {
                            entry.target.classList.add("visible");
                            this.observer.unobserve(entry.target);
                        }
                    });
                },
                { threshold: 0.01, rootMargin: "120px 0px 120px 0px" }
            );

            this.initUI();
        }

        extractMetadata(data) {
            const meta = {
                mood: new Set(),
                theme: new Set(),
                type: new Set(),
                tags: new Set(),
                structure: new Set(),
                devices: new Set()
            };

            data.forEach((item) => {
                if (item.mood) {
                    item.mood.split(",").forEach((m) => meta.mood.add(m.trim()));
                }
                if (item.theme) {
                    item.theme.split(",").forEach((t) => meta.theme.add(t.trim()));
                }
                if (item.type) {
                    meta.type.add(item.type.split(" ")[0]);
                }
                if (item.tags && Array.isArray(item.tags)) {
                    item.tags.forEach((t) => meta.tags.add(t));
                }
                if (item.structure) {
                    meta.structure.add(item.structure);
                }
                if (item.literary_devices && Array.isArray(item.literary_devices)) {
                    item.literary_devices.forEach((d) => meta.devices.add(d));
                }
            });

            return {
                mood: Array.from(meta.mood).sort(),
                theme: Array.from(meta.theme).sort(),
                type: Array.from(meta.type).sort(),
                tags: Array.from(meta.tags).sort(),
                structure: Array.from(meta.structure).sort(),
                devices: Array.from(meta.devices).sort()
            };
        }

        initUI() {
            const filterBody = document.getElementById("filterBody");
            if (!filterBody) return;

            this.createFilterSection(filterBody, "Mood", this.metadata.mood, "mood");
            this.createFilterSection(filterBody, "Structure", this.metadata.structure, "structure");
            this.createFilterSection(filterBody, "Theme", this.metadata.theme, "theme");
            this.createFilterSection(filterBody, "Type", this.metadata.type, "type");
            this.createFilterSection(
                filterBody,
                "Literary Devices",
                this.metadata.devices,
                "devices"
            );
            this.createFilterSection(filterBody, "Tags", this.metadata.tags, "tags");

            document.getElementById("toggleFilters")?.addEventListener("click", (e) => {
                const body = document.getElementById("filterBody");
                const btn = e.currentTarget;
                const isHidden = body.classList.contains("hidden");

                if (isHidden) {
                    body.classList.remove("hidden");
                    body.setAttribute("aria-hidden", "false");
                    btn.setAttribute("aria-expanded", "true");
                } else {
                    body.classList.add("hidden");
                    body.setAttribute("aria-hidden", "true");
                    btn.setAttribute("aria-expanded", "false");
                }
            });

            document.getElementById("resetFilters")?.addEventListener("click", () => {
                this.resetFilters();
            });

            document.querySelectorAll(".lang-btn").forEach((btn) => {
                btn.addEventListener("click", (e) => {
                    document.querySelectorAll(".lang-btn").forEach((b) => {
                        b.classList.remove("active");
                        b.setAttribute("aria-pressed", "false");
                    });
                    e.currentTarget.classList.add("active");
                    e.currentTarget.setAttribute("aria-pressed", "true");
                    const langByButton = {
                        devanagari: "hindi",
                        gujarati: "gujarati",
                        english: "english"
                    };
                    this.state.lang = langByButton[e.currentTarget.dataset.lang] || "all";
                    this.applyFilters();
                });
            });

            const search = document.getElementById("collectionSearch");
            search?.addEventListener("input", () => {
                this.state.query = search.value.trim();
                this.applyFilters();
            });

            const sort = document.getElementById("collectionSort");
            sort?.addEventListener("change", () => {
                this.state.sort = sort.value;
                this.state.order = null;
                this.applyFilters();
            });

            document.getElementById("shuffleCollection")?.addEventListener("click", () => {
                this.shuffle();
            });

            const savedButton = document.getElementById("savedOnly");
            savedButton?.addEventListener("click", () => {
                this.state.savedOnly = !this.state.savedOnly;
                savedButton.setAttribute("aria-pressed", String(this.state.savedOnly));
                savedButton.classList.toggle("active", this.state.savedOnly);
                this.applyFilters();
            });

            const viewButtons = document.querySelectorAll(".view-toggle button");
            viewButtons.forEach((button) => {
                button.addEventListener("click", () => {
                    this.state.view = button.dataset.view;
                    viewButtons.forEach((candidate) => {
                        const selected = candidate === button;
                        candidate.classList.toggle("active", selected);
                        candidate.setAttribute("aria-pressed", String(selected));
                    });
                    document
                        .getElementById("poemsGrid")
                        ?.classList.toggle("view-single", this.state.view === "single");
                });
            });

            document.getElementById("activeFilters")?.addEventListener("click", (event) => {
                const pill = event.target.closest("[data-remove]");
                if (!pill) return;
                this.removeFilter(pill.dataset.remove, pill.dataset.value || "");
            });
        }

        createFilterSection(container, title, items, categoryKey) {
            const section = document.createElement("fieldset");
            section.className = "filter-section";

            const header = document.createElement("legend");
            header.textContent = title;
            section.appendChild(header);

            const optionsContainer = document.createElement("div");
            optionsContainer.className = "filter-options";

            items.forEach((item) => {
                if (!item) return;
                const label = document.createElement("label");
                label.className = "checkbox-label";

                const checkbox = document.createElement("input");
                checkbox.type = "checkbox";
                checkbox.value = item;
                checkbox.dataset.category = categoryKey;
                checkbox.addEventListener("change", (e) => {
                    if (e.target.checked) {
                        this.state[categoryKey].add(item);
                    } else {
                        this.state[categoryKey].delete(item);
                    }
                    this.applyFilters();
                });

                label.appendChild(checkbox);
                label.appendChild(document.createTextNode(item));
                optionsContainer.appendChild(label);
            });

            section.appendChild(optionsContainer);
            container.appendChild(section);
        }

        resetFilters() {
            this.state = {
                mood: new Set(),
                theme: new Set(),
                type: new Set(),
                tags: new Set(),
                structure: new Set(),
                devices: new Set(),
                lang: "all",
                query: "",
                sort: "default",
                order: null,
                savedOnly: false,
                view: this.state.view
            };

            document
                .querySelectorAll('#filterBody input[type="checkbox"]')
                .forEach((cb) => (cb.checked = false));
            document.querySelectorAll(".lang-btn").forEach((b) => {
                const selected = b.dataset.lang === "all";
                b.classList.toggle("active", selected);
                b.setAttribute("aria-pressed", String(selected));
            });
            const search = document.getElementById("collectionSearch");
            if (search) search.value = "";
            const sort = document.getElementById("collectionSort");
            if (sort) sort.value = "default";
            const savedButton = document.getElementById("savedOnly");
            if (savedButton) {
                savedButton.setAttribute("aria-pressed", "false");
                savedButton.classList.remove("active");
            }

            this.applyFilters();
        }

        toggleFacet(kind, value) {
            const bucket = this.state[kind];
            if (!bucket || !value) return;
            if (bucket.has(value)) bucket.delete(value);
            else bucket.add(value);
            document
                .querySelectorAll(`#filterBody input[data-category="${kind}"]`)
                .forEach((checkbox) => {
                    if (checkbox.value === value) checkbox.checked = bucket.has(value);
                });
            this.applyFilters();
        }

        removeFilter(kind, value) {
            if (kind === "query") {
                this.state.query = "";
                const search = document.getElementById("collectionSearch");
                if (search) search.value = "";
            } else if (kind === "saved") {
                this.state.savedOnly = false;
                const savedButton = document.getElementById("savedOnly");
                if (savedButton) {
                    savedButton.setAttribute("aria-pressed", "false");
                    savedButton.classList.remove("active");
                }
            } else if (kind === "lang") {
                this.state.lang = "all";
                document.querySelectorAll(".lang-btn").forEach((button) => {
                    const selected = button.dataset.lang === "all";
                    button.classList.toggle("active", selected);
                    button.setAttribute("aria-pressed", String(selected));
                });
            } else if (this.state[kind]) {
                this.state[kind].delete(value);
                document
                    .querySelectorAll(`#filterBody input[data-category="${kind}"]`)
                    .forEach((checkbox) => {
                        if (checkbox.value === value) checkbox.checked = false;
                    });
            }
            this.applyFilters();
        }

        shuffle() {
            const ids = this.data.map((item) => item.id);
            for (let index = ids.length - 1; index > 0; index -= 1) {
                const swap = Math.floor(Math.random() * (index + 1));
                const current = ids[index];
                ids[index] = ids[swap];
                ids[swap] = current;
            }
            this.state.order = ids;
            this.state.sort = "default";
            const sort = document.getElementById("collectionSort");
            if (sort) sort.value = "default";
            this.applyFilters();
        }

        matchesQuery(item, query) {
            const tags = Array.isArray(item.tags) ? item.tags.join(" ") : "";
            const haystack = [
                item.content,
                `#${item.id}`,
                item.id,
                item.mood,
                item.theme,
                item.imagery,
                tags
            ]
                .join("\n")
                .toLowerCase();
            return haystack.includes(query);
        }

        applyFilters() {
            const query = this.state.query.toLowerCase();
            const filtered = this.data.filter((item) => {
                if (this.state.lang !== "all" && item.language.toLowerCase() !== this.state.lang) {
                    return false;
                }

                if (this.state.savedOnly && !favorites.has(item.id)) return false;
                if (query && !this.matchesQuery(item, query)) return false;

                if (this.state.mood.size > 0) {
                    const itemMoods = item.mood ? item.mood.split(",").map((m) => m.trim()) : [];
                    const hasMatch = itemMoods.some((m) => this.state.mood.has(m));
                    if (!hasMatch) return false;
                }

                if (this.state.theme.size > 0) {
                    const itemThemes = item.theme ? item.theme.split(",").map((t) => t.trim()) : [];
                    const hasMatch = itemThemes.some((t) => this.state.theme.has(t));
                    if (!hasMatch) return false;
                }

                if (this.state.type.size > 0) {
                    const typeKey = item.type.split(" ")[0];
                    if (!this.state.type.has(typeKey)) return false;
                }

                if (this.state.tags.size > 0) {
                    const itemTags = item.tags || [];
                    const hasMatch = itemTags.some((t) => this.state.tags.has(t));
                    if (!hasMatch) return false;
                }

                if (this.state.structure.size > 0) {
                    if (!this.state.structure.has(item.structure)) return false;
                }

                if (this.state.devices.size > 0) {
                    const itemDevices = item.literary_devices || [];
                    const hasMatch = itemDevices.some((d) => this.state.devices.has(d));
                    if (!hasMatch) return false;
                }

                return true;
            });

            let ordered = filtered;
            if (this.state.sort === "shortest" || this.state.sort === "longest") {
                const direction = this.state.sort === "shortest" ? 1 : -1;
                ordered = filtered
                    .slice()
                    .sort((a, b) => (a.content.length - b.content.length) * direction);
            } else if (this.state.order) {
                const rank = new Map(this.state.order.map((id, index) => [id, index]));
                ordered = filtered
                    .slice()
                    .sort((a, b) => (rank.get(a.id) ?? 0) - (rank.get(b.id) ?? 0));
            }

            this.visible = ordered;
            this.renderPills();
            this.renderResults(ordered);
        }

        renderPills() {
            const host = document.getElementById("activeFilters");
            if (!host) return;
            const pills = [];
            const push = (kind, value, label) => {
                pills.push(
                    `<button type="button" data-remove="${kind}" data-value="${escapeHtml(value)}">${escapeHtml(label)} ×</button>`
                );
            };
            if (this.state.query) push("query", "", `Search: ${this.state.query}`);
            if (this.state.savedOnly) push("saved", "", "Saved Bookmarks");
            if (this.state.lang !== "all") push("lang", "", this.state.lang);
            ["mood", "theme", "type", "tags", "structure", "devices"].forEach((kind) => {
                this.state[kind].forEach((value) => push(kind, value, value));
            });
            host.hidden = pills.length === 0;
            host.innerHTML = pills.join("");
        }

        renderResults(results) {
            const poemsGrid = document.getElementById("poemsGrid");
            const count = document.getElementById("resultCount");
            if (count) count.textContent = `Showing ${results.length} of ${this.data.length} works`;
            if (!poemsGrid) return;

            poemsGrid.classList.toggle("view-single", this.state.view === "single");
            poemsGrid.innerHTML = "";

            if (results.length === 0) {
                poemsGrid.innerHTML =
                    '<div class="no-results">No writings found matching your criteria.</div>';
                return;
            }

            results.forEach((item) => poemsGrid.appendChild(createPoemCard(item)));

            poemsGrid.querySelectorAll(".poem-card.fade-in").forEach((el) => {
                if (!el.classList.contains("visible")) this.observer.observe(el);
            });
        }
    }

    filterSystem = new AdvancedFilterSystem(writings);
    filterSystem.applyFilters();

    const openingFeatured =
        potentialFeatured.length > 0
            ? potentialFeatured[Math.floor(Math.random() * potentialFeatured.length)]
            : writings[0];
    renderFeatured(openingFeatured);

    document.getElementById("unveilGem")?.addEventListener("click", () => {
        const pool = potentialFeatured.filter((item) => item.id !== currentFeaturedId);
        if (pool.length === 0) {
            showToast("No other gem to unveil");
            return;
        }
        renderFeatured(pool[Math.floor(Math.random() * pool.length)]);
    });

    const poemsGrid = document.getElementById("poemsGrid");
    poemsGrid?.addEventListener("click", (event) => {
        const card = event.target.closest(".poem-card");
        if (!card) return;
        const item = writings.find((entry) => entry.id === Number(card.dataset.id));
        if (!item) return;
        const action = event.target.closest("[data-action]");
        if (action) {
            if (action.dataset.action === "copy") copyVerse(item.content);
            else if (action.dataset.action === "save") toggleFavorite(item.id);
            else if (action.dataset.action === "tag")
                filterSystem.toggleFacet("tags", action.dataset.value);
            else if (action.dataset.action === "device")
                filterSystem.toggleFacet("devices", action.dataset.value);
            return;
        }
        openReading(item.id);
    });
    poemsGrid?.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        if (event.target.closest("button")) return;
        const card = event.target.closest(".poem-card");
        if (!card || event.target !== card) return;
        event.preventDefault();
        openReading(Number(card.dataset.id));
    });

    function readingIndex() {
        return filterSystem.visible.findIndex((item) => item.id === readingId);
    }

    function openReading(id) {
        const item = writings.find((entry) => entry.id === id);
        const modal = document.getElementById("readingModal");
        if (!item || !modal) return;
        readingId = id;
        const lang = languageView(item.language);
        document.getElementById("modalKicker").textContent = `${item.type} · ${item.language}`;
        document.getElementById("modalTitle").textContent = `#${item.id}`;
        const verse = document.getElementById("modalVerse");
        verse.lang = lang.htmlLang;
        verse.className = `reading-verse ${lang.className}`;
        verse.innerHTML = verseMarkup(item.content);
        const rows = [
            ["Theme", item.theme],
            ["Mood", item.mood],
            ["Imagery", item.imagery && item.imagery !== "None" ? item.imagery : ""],
            ["Structure", item.structure],
            [
                "Devices",
                Array.isArray(item.literary_devices) ? item.literary_devices.join(", ") : ""
            ]
        ].filter((row) => row[1]);
        document.getElementById("modalMeta").innerHTML = rows
            .map(([label, value]) => `<dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd>`)
            .join("");
        const save = document.getElementById("modalSave");
        save.dataset.saveId = String(item.id);
        paintFavorite(item.id);
        const index = readingIndex();
        document.getElementById("modalPrev").disabled = index <= 0;
        document.getElementById("modalNext").disabled =
            index < 0 || index >= filterSystem.visible.length - 1;
        if (!modal.open) modal.showModal();
    }

    function stepReading(direction) {
        const next = filterSystem.visible[readingIndex() + direction];
        if (next) openReading(next.id);
    }

    document.getElementById("readingClose")?.addEventListener("click", () => {
        document.getElementById("readingModal")?.close();
    });
    document.getElementById("modalCopy")?.addEventListener("click", () => {
        const item = writings.find((entry) => entry.id === readingId);
        if (item) copyVerse(item.content);
    });
    document.getElementById("modalSave")?.addEventListener("click", () => {
        if (readingId !== null) toggleFavorite(readingId);
    });
    document.getElementById("modalPrev")?.addEventListener("click", () => stepReading(-1));
    document.getElementById("modalNext")?.addEventListener("click", () => stepReading(1));
    document.addEventListener("keydown", (event) => {
        const modal = document.getElementById("readingModal");
        if (!modal?.open) return;
        if (event.key === "ArrowRight") {
            event.preventDefault();
            stepReading(1);
        } else if (event.key === "ArrowLeft") {
            event.preventDefault();
            stepReading(-1);
        }
    });

    function wireHero() {
        const quote = document.getElementById("heroQuote");
        const attribution = document.getElementById("heroAttribution");
        const button = document.getElementById("shuffleVerse");
        if (!quote || !attribution || !button) return;
        const opening = {
            html: quote.innerHTML,
            lang: "hi",
            attribution: attribution.textContent
        };
        const fromWorks = writings.slice(0, 18).map((item) => {
            const stanza = item.content.trim().split(/\n{2,}/)[0];
            const lines = stanza.split("\n").filter(Boolean).slice(0, 4);
            return {
                html: escapeHtml(lines.join("\n")).replaceAll("\n", "<br>"),
                lang: languageView(item.language).htmlLang,
                attribution: `~  ${opusLabel(item.id)}`
            };
        });
        const verses = [opening, ...fromWorks];
        let index = 0;
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        button.addEventListener("click", () => {
            let next = Math.floor(Math.random() * verses.length);
            if (verses.length > 1 && next === index) next = (next + 1) % verses.length;
            const apply = () => {
                index = next;
                quote.innerHTML = verses[index].html;
                quote.lang = verses[index].lang;
                attribution.textContent = verses[index].attribution;
                quote.classList.remove("is-fading");
            };
            if (reduced) {
                apply();
                return;
            }
            quote.classList.add("is-fading");
            window.setTimeout(apply, 280);
        });
    }

    function wireDust() {
        const canvas = document.getElementById("dustCanvas");
        const hero = document.querySelector(".hero");
        if (!canvas || !hero) return;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const context = canvas.getContext("2d");
        if (!context) return;
        const motes = Array.from({ length: 42 }, () => ({
            x: Math.random(),
            y: Math.random(),
            r: Math.random() * 1.4 + 0.4,
            s: Math.random() * 0.15 + 0.04,
            a: Math.random() * 0.35 + 0.15
        }));
        let frame = 0;
        let running = true;
        const draw = () => {
            if (!running) return;
            const width = hero.clientWidth;
            const height = hero.clientHeight;
            if (canvas.width !== width) canvas.width = width;
            if (canvas.height !== height) canvas.height = height;
            context.clearRect(0, 0, width, height);
            motes.forEach((mote) => {
                mote.y -= mote.s / Math.max(height, 1);
                if (mote.y < 0) mote.y = 1;
                context.beginPath();
                context.fillStyle = `rgba(232, 196, 140, ${mote.a})`;
                context.arc(mote.x * width, mote.y * height, mote.r, 0, Math.PI * 2);
                context.fill();
            });
            frame = window.requestAnimationFrame(draw);
        };
        frame = window.requestAnimationFrame(draw);
        document.addEventListener("visibilitychange", () => {
            running = !document.hidden;
            if (running) frame = window.requestAnimationFrame(draw);
            else window.cancelAnimationFrame(frame);
        });
    }

    function wireProgress() {
        const bar = document.getElementById("readingProgress");
        const host = bar ? bar.parentElement : null;
        if (!bar || !host) return;
        const update = () => {
            const max = document.documentElement.scrollHeight - window.innerHeight;
            const ratio = max > 0 ? Math.min(1, window.scrollY / max) : 0;
            bar.style.transform = `scaleX(${ratio})`;
            host.setAttribute("aria-valuenow", String(Math.round(ratio * 100)));
        };
        update();
        document.addEventListener("scroll", update, { passive: true });
        window.addEventListener("resize", update);
    }

    wireHero();
    wireDust();
    wireProgress();

    function setActiveNav(id) {
        document.querySelectorAll(".nav-links a").forEach((link) => {
            const matches = link.getAttribute("href") === id;
            link.classList.toggle("active", matches);
            if (matches) link.setAttribute("aria-current", "true");
            else link.removeAttribute("aria-current");
        });
    }

    function wireScrollSpy() {
        const sections = ["#home", "#collection", "#about"]
            .map((selector) => document.querySelector(selector))
            .filter(Boolean);
        if (sections.length === 0) return;

        const updateActiveFromScroll = () => {
            const offset = (document.querySelector("header")?.offsetHeight || 88) + 48;
            const nearBottom =
                window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40;
            if (nearBottom) {
                setActiveNav(`#${sections[sections.length - 1].id}`);
                return;
            }
            let currentId = `#${sections[0].id}`;
            for (const section of sections) {
                if (section.getBoundingClientRect().top <= offset) {
                    currentId = `#${section.id}`;
                }
            }
            setActiveNav(currentId);
        };

        document.addEventListener("scroll", updateActiveFromScroll, { passive: true });
        window.addEventListener("resize", updateActiveFromScroll);
        updateActiveFromScroll();
    }

    wireScrollSpy();

    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
        anchor.addEventListener("click", function (e) {
            const id = this.getAttribute("href");
            if (!id || id === "#") return;
            const target = document.querySelector(id);
            if (!target) return;
            e.preventDefault();
            const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
            if (id === "#main-content") target.focus({ preventScroll: true });
            const navLink = this.closest(".nav-links")
                ? this
                : document.querySelector(`.nav-links a[href="${id}"]`);
            if (navLink) setActiveNav(id);
        });
    });

    const menuToggle = document.querySelector(".menu-toggle");
    const nav = document.querySelector("nav");

    let backdrop = document.querySelector(".mobile-menu-backdrop");
    if (!backdrop) {
        backdrop = document.createElement("div");
        backdrop.className = "mobile-menu-backdrop";
        document.body.appendChild(backdrop);
    }

    let mobileNavHeader = nav.querySelector(".mobile-nav-header");
    if (!mobileNavHeader && nav) {
        mobileNavHeader = document.createElement("div");
        mobileNavHeader.className = "mobile-nav-header";
        mobileNavHeader.innerHTML = `
            <span class="mobile-nav-brand">Alfaaz.</span>
            <button class="mobile-nav-close" aria-label="Close menu"><span>‹</span></button>
        `;
        nav.insertBefore(mobileNavHeader, nav.firstChild);
    }

    const mobileNavClose = nav.querySelector(".mobile-nav-close");

    function setMenuInert(locked) {
        document.querySelectorAll("main, footer, .brand").forEach((el) => {
            el.inert = locked;
        });
    }

    function openMobileMenu() {
        nav.scrollTop = 0;
        nav.classList.add("mobile-open");
        menuToggle.classList.add("active");
        menuToggle.setAttribute("aria-expanded", "true");
        menuToggle.setAttribute("aria-label", "Close menu");
        backdrop.classList.add("active");
        document.documentElement.classList.add("menu-open");
        document.body.classList.add("menu-open");
        setMenuInert(true);
        mobileNavClose?.focus();
    }

    function closeMobileMenu(restoreFocus = true) {
        const wasOpen = nav.classList.contains("mobile-open");
        nav.classList.remove("mobile-open");
        menuToggle.classList.remove("active");
        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.setAttribute("aria-label", "Open menu");
        backdrop.classList.remove("active");
        document.documentElement.classList.remove("menu-open");
        document.body.classList.remove("menu-open");
        setMenuInert(false);
        if (wasOpen && restoreFocus) menuToggle.focus();
    }

    if (menuToggle && nav) {
        menuToggle.addEventListener("click", () => {
            if (!nav.classList.contains("mobile-open")) {
                openMobileMenu();
            }
        });

        if (mobileNavClose) {
            mobileNavClose.addEventListener("click", closeMobileMenu);
        }

        backdrop.addEventListener("click", closeMobileMenu);

        nav.querySelectorAll(".nav-links a").forEach((link) => {
            link.addEventListener("click", () => closeMobileMenu(false));
        });

        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape" && nav.classList.contains("mobile-open")) {
                closeMobileMenu();
            }
        });
    }
});
