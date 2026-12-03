import fs from "fs";
import path from "path";
import dotenv from "dotenv";

const isTest = process.env.NODE_ENV === "test";

if (isTest) {
  // Search candidate paths for .env.test depending on execution directory
  const testPaths = [
    path.resolve(process.cwd(), ".env.test"),
    path.resolve(process.cwd(), "backend/.env.test"),
    path.resolve(process.cwd(), "../backend/.env.test"),
  ];
  let loaded = false;
  for (const p of testPaths) {
    if (fs.existsSync(p)) {
      dotenv.config({ path: p });
      loaded = true;
      break;
    }
  }
  if (!loaded) {
    dotenv.config();
  }
} else {
  dotenv.config();
}

// Safety Guard: Refuse to start if SUPABASE_URL contains production ref in test mode
const PROD_REF = "hbjgwpogebzgosqldshy";
const currentUrl = process.env.SUPABASE_URL || "";

if (isTest && currentUrl.includes(PROD_REF)) {
  console.error(
    `FATAL: Backend refused to start in test mode! SUPABASE_URL matches production project ref ('${PROD_REF}'). Please configure a Supabase branch in backend/.env.test.`
  );
  process.exit(1);
}

export const ENV = {
  NODE_ENV: process.env.NODE_ENV || "development",
  PORT: process.env.PORT || "5000",
  SUPABASE_URL: process.env.SUPABASE_URL || "",
  SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY || "",
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY || "",
  DATABASE_URL: process.env.DATABASE_URL || "",
  CORS_ORIGIN: process.env.CORS_ORIGIN || "http://localhost:3000",
};
