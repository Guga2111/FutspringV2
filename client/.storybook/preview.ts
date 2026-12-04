import type { Preview } from "@storybook/react-vite"
import "@fontsource-variable/geist/wght.css"
import "@fontsource/barlow-condensed/latin-700.css"
import "@fontsource/barlow-condensed/latin-800.css"
import "@/index.css"

const preview: Preview = {
  parameters: {
    viewport: {
      options: {
        mobile: { name: "Celular · 375 px", styles: { width: "375px", height: "812px" }, type: "mobile" },
        desktop: { name: "Desktop · 1280 px", styles: { width: "1280px", height: "800px" }, type: "desktop" },
      },
    },
  },
}

export default preview
