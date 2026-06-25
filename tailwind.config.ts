import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: "#17211b",
        forest: "#153c2e",
        sage: "#dce8df",
        cream: "#f6f4ed",
        orange: "#e46f3f",
      },
      boxShadow: {
        card: "0 16px 50px rgba(27, 49, 37, 0.08)",
      },
    },
  },
  plugins: [],
};

export default config;
