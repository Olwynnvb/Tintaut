// --- SZÓKÉSZLET ---
const WORD_POOL = [
  "pergamen", "tintatartó", "lúdtoll", "krónikás", "varázskönyv",
  "csillagkép", "ősi tekercs", "kardforgató", "bölcsesség", "labirintus",
  "sárkánytűz", "ezüstpénz", "titkosírás", "kalandor", "kristálygömb",
  "lovagvár", "árnyékjáró", "főnixmadár", "alkimista", "kovácsműhely"
];

function drawRandomWords(count = 5) {
  const shuffled = [...WORD_POOL].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}