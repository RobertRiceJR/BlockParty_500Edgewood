// Popsicle-palette confetti. Dynamically imported so the board's first
// paint never pays for it; silent no-op under prefers-reduced-motion.
const PALETTE = ['#FF5D5D', '#FF9F1C', '#FFD23F', '#2EC4B6', '#9B5DE5', '#4CC9F0'];

let confettiModule;

export function celebrate() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  confettiModule = confettiModule || import('canvas-confetti');
  confettiModule
    .then(({ default: confetti }) => {
      confetti({
        particleCount: 80,
        spread: 75,
        startVelocity: 38,
        scalar: 1.1,
        origin: { y: 0.7 },
        colors: PALETTE,
        disableForReducedMotion: true,
      });
    })
    .catch(() => {
      // confetti is decoration — never let it break a claim
    });
}
