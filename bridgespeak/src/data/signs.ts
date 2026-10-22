/** Facts taken from the BridgeSpeak project proposal. */
export const DATASETS = {
  video: {
    name: "FSL-105",
    source: "Mendeley Data",
    signs: 105,
    clips: 2130,
    clipSeconds: 4,
  },
  letter: {
    name: "FSL Dataset (Porton, 2023)",
    source: "Kaggle",
    letters: 24,
    images: 11700,
    imagesPerLetter: 450,
  },
} as const;

/** The 24 static FSL letters (J and Z need motion, so they are excluded). */
export const LETTERS = [
  "A", "B", "C", "D", "E", "F", "G", "H", "I", "K", "L", "M",
  "N", "O", "P", "Q", "R", "S", "T", "U", "V", "W", "X", "Y",
];

/**
 * TODO: PLACEHOLDER LIST.
 * These sign names/categories came from the original design mock-up and are NOT
 * the real FSL-105 labels. Replace them with the contents of `labels.csv` from the
 * FSL-105 dataset (https://data.mendeley.com/datasets/48y2y99mb9/2), which maps each
 * class ID to its sign label and category. The proposal names these categories:
 * greetings, survival phrases, numbers and calendar terms.
 */
export const SIGNS_BY_CATEGORY: Record<string, string[]> = {
  Greetings: ["Kamusta", "Hello", "Goodbye", "Good Morning", "Good Afternoon", "Good Evening", "Thank You", "Welcome", "Sorry", "Please"],
  Numbers: ["Isa", "Dalawa", "Tatlo", "Apat", "Lima", "Anim", "Pito", "Walo", "Siyam", "Sampu"],
  Calendar: ["Lunes", "Martes", "Miyerkules", "Huwebes", "Biyernes", "Sabado", "Linggo", "Enero", "Pebrero", "Marso", "Abril", "Mayo"],
  Colors: ["Pula", "Asul", "Berde", "Dilaw", "Puti", "Itim", "Kulay-rosas", "Kahel"],
  Family: ["Nanay", "Tatay", "Kuya", "Ate", "Kapatid", "Lolo", "Lola", "Pamilya"],
  Actions: ["Kain", "Inom", "Tulog", "Lakad", "Takbo", "Sulat", "Basa", "Sabing", "Mahal", "Gusto"],
  Places: ["Bahay", "Eskwela", "Ospital", "Simbahan", "Palengke", "Tanggapan"],
  "Common Words": ["Oo", "Hindi", "Pwede", "Salamat", "Ako", "Ikaw", "Siya", "Tayo", "Saan", "Ano", "Kailan", "Bakit", "Paano", "Magkano", "Mabuti", "Masama", "Bata", "Matanda", "Malaki", "Maliit", "Mainit", "Malamig", "Mabilis", "Mabagal", "Masaya", "Malungkot", "Gutom", "Uhaw", "May", "Wala"],
};

export const CATEGORY_COLORS: Record<string, string> = {
  Greetings: "#EEF3FF",
  Numbers: "#FFF9E5",
  Calendar: "#F0FDF4",
  Colors: "#FFF0F0",
  Family: "#F5F0FF",
  Actions: "#E5F8FF",
  Places: "#FFF5E5",
  "Common Words": "#F5F5F5",
};

/**
 * Evaluation metrics shown on the About page. Fill these in (as strings such as
 * "96.4%") once both models have been tested on their dataset's test split.
 */
export const METRICS = {
  video: { accuracy: null, precision: null, recall: null, f1: null },
  letter: { accuracy: null, precision: null, recall: null, f1: null },
} as Record<"video" | "letter", Record<"accuracy" | "precision" | "recall" | "f1", string | null>>;
