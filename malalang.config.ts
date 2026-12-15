import { defineConfig } from "@malalang/platform-cli/config";

export default defineConfig({
  name: "malalang",
  packageScope: "@malalang",
  templateDefaults: {
    application: "nextjs-landing-page",
  },
});
