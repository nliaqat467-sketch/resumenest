const path = require("path");
const esbuild = require(process.env.TOOLS_NODE_MODULES ? require("path").join(process.env.TOOLS_NODE_MODULES, "esbuild") : "esbuild");
const F = (f) => path.join(__dirname, "fake", f);
const configured = process.argv[2] !== "unconfigured";
esbuild.build({
  entryPoints: [path.join(__dirname, configured ? "test.ts" : "test-unconfigured.ts")],
  bundle: true, platform: "node", format: "cjs", target: "node20",
  outfile: path.join(__dirname, configured ? "dist/test.cjs" : "dist/test-unconfigured.cjs"),
  tsconfig: path.resolve(__dirname, "../../tsconfig.json"),
  alias: {
    "next/headers": F("next-headers.ts"), "next/navigation": F("next-navigation.ts"), "next/cache": F("next-cache.ts"),
    "next/server": F("next-server.ts"), "server-only": F("server-only.ts"), "react": F("react.ts"),
    "@supabase/ssr": F("supabase.ts"), "@supabase/supabase-js": F("supabase.ts"),
  },
  define: configured ? {
    "process.env.NEXT_PUBLIC_SUPABASE_URL": '"https://test.supabase.co"',
    "process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY": '"anon-test-key"',
    "process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED": '"false"',
  } : { "process.env.NEXT_PUBLIC_SUPABASE_URL": '""', "process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY": '""' },
  logLevel: "warning",
}).catch(() => process.exit(1));
