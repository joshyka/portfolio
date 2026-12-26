/**
 * Sets `name` on an element when it reaches the middle part of the window, however small the
 * window is, and takes it off once the element has left. So its animation plays on every visit.
 */
export function whenSeen(el: Element, name = 'data-go') {
  new IntersectionObserver(([entry]) => entry!.isIntersecting && el.setAttribute(name, ''), { rootMargin: '-22% 0px' }).observe(el);
  new IntersectionObserver(([entry]) => !entry!.isIntersecting && el.removeAttribute(name)).observe(el);
}
