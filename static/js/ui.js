// Scroll reveal
const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('show'); io.unobserve(e.target); }
}), { threshold: .15 });
document.querySelectorAll('.reveal').forEach(el => io.observe(el));

// Number count-up
document.querySelectorAll('[data-count]').forEach(el => {
  const target = +el.dataset.count || 0; let n = 0;
  const step = Math.max(1, Math.ceil(target / 60));
  const t = setInterval(() => {
    n = Math.min(target, n + step); el.textContent = n.toLocaleString();
    if (n >= target) clearInterval(t);
  }, 25);
});