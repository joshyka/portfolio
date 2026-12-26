/** Each logo does one jump when it can be seen, in a wave from left to right. */
const SPRING = 'linear(0, 0.35 12%, 0.9 26%, 1.09 38%, 1.05 50%, 0.985 66%, 1)';
/** Milliseconds without scrolling before the logos jump, and how long they wait at most. */
const STILL = 110, PATIENCE = 420;

export function startSkills() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const logos = [...document.querySelectorAll<HTMLElement>('[data-skills] .icon')];
  /** Logos that may jump, and the ones in view that wait for the page to stand still. */
  const ready = new Set<Element>(logos);
  const waiting = new Map<Element, number>();
  let scrolled = 0, timer = 0;

  const jump = (el: Element) =>
    el.animate([{ transform: 'none' }, { transform: 'translateY(-10px)', offset: 0.32, easing: SPRING }, { transform: 'none' }], {
      duration: 950,
      delay: (el.getBoundingClientRect().left / innerWidth) * 420,
      easing: 'cubic-bezier(.3,.7,.3,1)',
    });
  const check = () => {
    const now = performance.now(), still = now - scrolled > STILL;
    for (const [el, since] of waiting) {
      if (!still && now - since < PATIENCE) continue;
      waiting.delete(el);
      jump(el);
    }
    timer = waiting.size ? window.setTimeout(check, 40) : 0;
  };
  addEventListener('scroll', () => (scrolled = performance.now()), { passive: true });

  // A logo counts as seen once it is a little inside the window, below the bar at the top.
  const seen = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) if (isIntersecting && ready.delete(target)) waiting.set(target, performance.now());
    if (waiting.size && !timer) check();
  }, { threshold: 1, rootMargin: '-64px 0px -8% 0px' });
  // It has to leave the window before it can jump again.
  const gone = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) if (!isIntersecting) {
      waiting.delete(target);
      ready.add(target);
    }
  });
  for (const el of logos) {
    seen.observe(el);
    gone.observe(el);
  }
}
