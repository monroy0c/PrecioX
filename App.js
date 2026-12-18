import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator, FlatList, Pressable, SafeAreaView, StatusBar,
  StyleSheet, Text, TextInput, View
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getProducts } from "./src/services/catalog";

const CATEGORIES = ["Todos", "Gaming", "Tecnología", "Accesorios"];
const FAVORITES_KEY = "@preciox/favorites/v1";
const money = (value) => new Intl.NumberFormat("es-CO", {
  style: "currency", currency: "COP", maximumFractionDigits: 0
}).format(value);

export default function App() {
  const [products, setProducts] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Todos");
  const [sort, setSort] = useState("low");
  const [tab, setTab] = useState("search");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [items, saved] = await Promise.all([
          getProducts(),
          AsyncStorage.getItem(FAVORITES_KEY)
        ]);
        if (!active) return;
        setProducts(items);
        setFavorites(saved ? JSON.parse(saved) : []);
      } catch (error) {
        console.warn("PrecioX initialization error:", error);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  const toggleFavorite = async (id) => {
    const next = favorites.includes(id)
      ? favorites.filter((item) => item !== id)
      : [...favorites, id];
    setFavorites(next);
    try {
      await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
    } catch (error) {
      console.warn("Could not save favorites:", error);
    }
  };

  const visibleProducts = useMemo(() => {
    let result = products.filter((product) => {
      const matchesText = `${product.name} ${product.brand || ""}`.toLowerCase()
        .includes(query.trim().toLowerCase());
      const matchesCategory = category === "Todos" || product.category === category;
      const matchesTab = tab !== "favorites" || favorites.includes(product.id);
      return matchesText && matchesCategory && matchesTab;
    });
    result = [...result].sort((a, b) =>
      sort === "low" ? a.price - b.price : b.price - a.price
    );
    return result;
  }, [products, query, category, sort, tab, favorites]);

  const renderProduct = ({ item }) => {
    const saved = favorites.includes(item.id);
    return (
      <View style={styles.productCard}>
        <View style={styles.productIcon}>
          <Text style={styles.productEmoji}>{item.emoji || "📦"}</Text>
        </View>
        <View style={styles.productInfo}>
          <Text style={styles.productName}>{item.name}</Text>
          <Text style={styles.muted}>{item.brand} · {item.category}</Text>
          <Text style={styles.price}>{money(item.price)}</Text>
          <Text style={styles.muted}>Precio de demostración · {item.store}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={saved ? "Quitar de favoritos" : "Guardar en favoritos"}
          onPress={() => toggleFavorite(item.id)}
          style={styles.favoriteButton}
        >
          <Text style={{ fontSize: 22 }}>{saved ? "♥" : "♡"}</Text>
        </Pressable>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor="#101827" />
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <View style={styles.logo}><Text style={styles.logoText}>PX</Text></View>
          <Text style={styles.brand}>PRECIO<Text style={styles.brandAccent}>X</Text></Text>
          <View style={styles.demoBadge}><Text style={styles.demoText}>BETA</Text></View>
        </View>
        <Text style={styles.headline}>Compra mejor.</Text>
        <Text style={styles.subtitle}>Compara antes de gastar.</Text>
      </View>

      <View style={styles.content}>
        <View style={styles.tabs}>
          <Pressable onPress={() => setTab("search")} style={[styles.tab, tab === "search" && styles.activeTab]}>
            <Text style={[styles.tabText, tab === "search" && styles.activeTabText]}>Buscar</Text>
          </Pressable>
          <Pressable onPress={() => setTab("favorites")} style={[styles.tab, tab === "favorites" && styles.activeTab]}>
            <Text style={[styles.tabText, tab === "favorites" && styles.activeTabText]}>♥ Guardados ({favorites.length})</Text>
          </Pressable>
        </View>

        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Busca un producto o marca..."
          placeholderTextColor="#8993A4"
          style={styles.search}
          returnKeyType="search"
          accessibilityLabel="Buscar productos"
        />

        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={CATEGORIES}
          keyExtractor={(item) => item}
          contentContainerStyle={styles.categoryList}
          renderItem={({ item }) => (
            <Pressable onPress={() => setCategory(item)} style={[styles.category, category === item && styles.categoryActive]}>
              <Text style={[styles.categoryText, category === item && styles.categoryTextActive]}>{item}</Text>
            </Pressable>
          )}
        />

        <View style={styles.resultsRow}>
          <Text style={styles.sectionTitle}>{tab === "favorites" ? "Tus favoritos" : "Productos"} ({visibleProducts.length})</Text>
          <Pressable onPress={() => setSort(sort === "low" ? "high" : "low")}>
            <Text style={styles.sortText}>{sort === "low" ? "Menor precio ↑" : "Mayor precio ↓"}</Text>
          </Pressable>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color="#2563EB" style={{ marginTop: 40 }} />
        ) : (
          <FlatList
            data={visibleProducts}
            renderItem={renderProduct}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            ListEmptyComponent={
              <View style={styles.empty}>
                <Text style={{ fontSize: 34 }}>🔎</Text>
                <Text style={styles.emptyTitle}>No encontramos productos</Text>
                <Text style={styles.muted}>Prueba otra búsqueda o categoría.</Text>
              </View>
            }
          />
        )}
        <Text style={styles.disclaimer}>
          Prototipo: los precios son ficticios y no representan ofertas reales.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F4F6FA" },
  header: { backgroundColor: "#101827", paddingHorizontal: 22, paddingTop: 18, paddingBottom: 24 },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 9 },
  logo: { width: 34, height: 34, borderRadius: 10, backgroundColor: "#2563EB", alignItems: "center", justifyContent: "center" },
  logoText: { color: "white", fontWeight: "900" },
  brand: { color: "white", fontWeight: "900", fontSize: 18, letterSpacing: 1 },
  brandAccent: { color: "#60A5FA" },
  demoBadge: { marginLeft: "auto", borderRadius: 20, backgroundColor: "#164E3B", paddingHorizontal: 10, paddingVertical: 5 },
  demoText: { color: "#86EFAC", fontSize: 10, fontWeight: "800" },
  headline: { color: "white", fontSize: 29, fontWeight: "900", marginTop: 22 },
  subtitle: { color: "#B9C4D5", marginTop: 4, fontSize: 14 },
  content: { flex: 1, paddingHorizontal: 16, paddingTop: 14 },
  tabs: { flexDirection: "row", backgroundColor: "#E7EBF2", borderRadius: 12, padding: 4, marginBottom: 12 },
  tab: { flex: 1, paddingVertical: 10, alignItems: "center", borderRadius: 9 },
  activeTab: { backgroundColor: "white" },
  tabText: { color: "#667085", fontWeight: "700", fontSize: 13 },
  activeTabText: { color: "#1D4ED8" },
  search: { height: 49, backgroundColor: "white", borderRadius: 12, paddingHorizontal: 15, fontSize: 15, borderWidth: 1, borderColor: "#E2E7EF", color: "#172033" },
  categoryList: { paddingVertical: 13, gap: 8 },
  category: { borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: "#E8ECF3" },
  categoryActive: { backgroundColor: "#1D4ED8" },
  categoryText: { color: "#475467", fontSize: 12, fontWeight: "700" },
  categoryTextActive: { color: "white" },
  resultsRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10 },
  sectionTitle: { fontSize: 16, fontWeight: "800", color: "#172033" },
  sortText: { color: "#1D4ED8", fontWeight: "700", fontSize: 12 },
  listContent: { paddingBottom: 12, gap: 10 },
  productCard: { backgroundColor: "white", borderRadius: 15, padding: 12, flexDirection: "row", alignItems: "center", gap: 11, borderWidth: 1, borderColor: "#E9EDF3" },
  productIcon: { width: 53, height: 53, borderRadius: 13, backgroundColor: "#F0F3F8", alignItems: "center", justifyContent: "center" },
  productEmoji: { fontSize: 26 },
  productInfo: { flex: 1 },
  productName: { color: "#172033", fontWeight: "800", fontSize: 14 },
  muted: { color: "#7A8495", fontSize: 11, marginTop: 3 },
  price: { color: "#15803D", fontWeight: "900", fontSize: 17, marginTop: 5 },
  favoriteButton: { width: 38, height: 38, borderRadius: 12, backgroundColor: "#F3F5F9", alignItems: "center", justifyContent: "center" },
  empty: { alignItems: "center", paddingVertical: 42, gap: 8 },
  emptyTitle: { color: "#172033", fontSize: 16, fontWeight: "800" },
  disclaimer: { color: "#8993A4", fontSize: 10, textAlign: "center", paddingVertical: 8 }
});
