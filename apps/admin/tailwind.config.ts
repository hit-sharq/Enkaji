import type { Config } from "tailwindcss"
import rootConfig from "../../tailwind.config"

const config: Config = {
  ...rootConfig,
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "../../components/**/*.{js,ts,jsx,tsx,mdx}",
    "../../hooks/**/*.{js,ts,jsx,tsx,mdx}",
    "../../lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
}

export default config
