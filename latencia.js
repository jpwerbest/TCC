export async function medirLatencia(url) {
  const start = performance.now();
  await fetch(url);
  const end = performance.now();
  return (end - start).toFixed(2);
}
