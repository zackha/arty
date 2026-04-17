export default defineNuxtPlugin((nuxtApp) => {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const seen = new WeakSet<Element>();
  const delayOf = (el: HTMLElement) => {
    const siblings = [...(el.parentElement?.children || [])].filter(
      (node): node is HTMLElement => node instanceof HTMLElement && (node.matches("[data-reveal]") || node.classList.contains("landing-reveal")),
    );
    return `${Math.min(Math.max(siblings.indexOf(el), 0) * 70, 240)}ms`;
  };

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        io.unobserve(entry.target);
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -8% 0px" },
  );

  const scan = (root: ParentNode = document) => {
    root.querySelectorAll<HTMLElement>("[data-reveal], .landing-reveal").forEach((el) => {
      if (seen.has(el)) return;
      seen.add(el);
      if (!el.style.transitionDelay) el.style.transitionDelay = el.dataset.revealDelay || delayOf(el);
      io.observe(el);
    });
  };

  nuxtApp.hook("app:mounted", () => {
    scan();
    new MutationObserver((mutations) => mutations.forEach((m) => m.addedNodes.forEach((n) => n instanceof HTMLElement && scan(n)))).observe(document.body, {
      childList: true,
      subtree: true,
    });
  });
});
