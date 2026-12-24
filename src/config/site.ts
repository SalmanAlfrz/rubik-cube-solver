import starter from "../../starter.config.json";

// Name, description, and landing page used across the app.
export const siteConfig = {
  id: starter.id,
  name: starter.name,
  description: starter.description,
  homePath: "/",
} as const;
