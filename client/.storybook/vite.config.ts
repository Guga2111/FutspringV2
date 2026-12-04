import { fileURLToPath } from "node:url"
import autoprefixer from "autoprefixer"
import tailwindcss from "tailwindcss"
import loadTailwindConfig from "tailwindcss/loadConfig.js"
import { defineConfig } from "vite"

const appTailwindConfig = loadTailwindConfig(
  fileURLToPath(new URL("../tailwind.config.js", import.meta.url)),
)

export default defineConfig({
  publicDir: false,
  envDir: false,
  resolve: {
    alias: { "@": fileURLToPath(new URL("../src", import.meta.url)) },
  },
  css: {
    postcss: {
      plugins: [
        tailwindcss({
          presets: [appTailwindConfig],
          content: ["./src/**/*.{ts,tsx}", "./.storybook/stories/**/*.tsx"],
        }),
        autoprefixer(),
      ],
    },
  },
})
