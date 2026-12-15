import { defineConfig } from "@malalang/platform-cli/config";

export default defineConfig({
  name: "malalang",
  applications: [
    { name: "client", path: "apps/client" },
    { name: "admin", path: "apps/admin" },
  ],
});
