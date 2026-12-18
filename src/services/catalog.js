
const API_URL = "https://api.mercadolibre.com/sites/MCO/search";

export async function searchProducts(query) {
  const term = query.trim();

  if (term.length < 2) {
    return [];
  }

  const url = `${API_URL}?q=${encodeURIComponent(term)}&limit=30&sort=price_asc`;

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(
      `Mercado Libre respondió con error ${response.status}`
    );
  }

  const data = await response.json();

  return (data.results || [])
    .filter((item) => item.price > 0)
    .map((item) => ({
      id: item.id,
      name: item.title,
      brand: "",
      category: "Todos",
      price: item.price,
      store: "Mercado Libre",
      emoji: "📦",
      image: item.thumbnail,
      url: item.permalink,
      condition: item.condition,
      freeShipping: item.shipping?.free_shipping || false,
    }));
}

// Compatibilidad temporal con la versión anterior.
export async function getProducts() {
  return [];
}
