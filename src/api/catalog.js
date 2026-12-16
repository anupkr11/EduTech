import API from "./api";
import initialCards from "../data/courseCards.json";

const source = API.defaults.baseURL;
const key = "edulearn:cards:v1:" + source;
const refreshAfter = 60_000;
let pending;
let latest;

function readCards() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key));
    if (Array.isArray(saved?.cards) && Date.now() - saved.time < 86400000) {
      return saved;
    }
  } catch {
    // Storage may be disabled on the device.
  }
  const useSnapshot = source === "https://edutech-backend-qmxf.onrender.com/api"
    || import.meta.env.VITE_CATALOG_SNAPSHOT === "true";
  return { cards: useSnapshot ? initialCards : null, time: 0 };
}

export function currentCards() {
  latest ??= readCards();
  return latest.cards;
}

export function loadCards() {
  if (pending) return pending;
  if (latest && Date.now() - latest.time < refreshAfter) {
    return Promise.resolve(latest.cards);
  }
  pending = API.get("/courses?view=cards", { timeout: 60000 })
    .then(({ data }) => {
      if (!Array.isArray(data)) throw new Error("Invalid course list");
      // Older servers include lessons and enrollment data. Cache only card fields.
      const cards = data.map((course) => ({
        _id: course._id, title: course.title, description: course.description,
        category: course.category, instructor: course.instructor,
        level: course.level, duration: course.duration,
        thumbnail: course.thumbnail || course.image, rating: course.rating,
        students: course.students, price: course.price, originalPrice: course.originalPrice,
      }));
      latest = { cards, time: Date.now() };
      try {
        sessionStorage.setItem(key, JSON.stringify(latest));
      } catch {
        // The in-memory copy is still available.
      }
      return cards;
    })
    .finally(() => { pending = undefined; });
  return pending;
}
