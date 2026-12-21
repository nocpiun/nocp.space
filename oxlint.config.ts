import nocpiun from "oxlint-plugin-nocpiun/config";

export default nocpiun({
  typescript: true,
  stylistic: true,
  react: true,
  nextjs: true,
  tailwind: true,
  tailwindEntrypoint: "app/globals.css",
  env: {
    browser: true,
    builtin: true,
    commonjs: true,
    node: true
  },
  settings: {
    react: {
      version: "19.2.6"
    }
  },
  ignorePatterns: [
    ".cloudflare/**",
    ".netlify/**",
    ".output/**",
    "packages/*/dist/**",
    "packages/*/node_modules/**",
    "components/animations/**",
    "public/using/**"
  ],
  rules: {
    // Keep existing rules that are not included in the preset.
    "react-js/jsx-uses-react": "error"
  },
  overrides: [
    {
      files: ["lib/services/user/**/*", "lib/services/comment/**/*"],
      rules: {
        "no-restricted-imports": [
          "error",
          {
            patterns: [
              {
                regex: "(^|/)auth(/|$|\\.)",
                message:
                  "Keep authentication in the caller. Pass the authenticated user to the service."
              }
            ]
          }
        ]
      }
    },
    {
      files: ["**/*.ts", "**/*.tsx", "**/*.mts", "**/*.cts"],
      rules: {
        "constructor-super": "off",
        "getter-return": "off",
        "no-class-assign": "off",
        "no-const-assign": "off",
        "no-dupe-class-members": "off",
        "no-dupe-keys": "off",
        "no-func-assign": "off",
        "no-import-assign": "off",
        "no-new-native-nonconstructor": "off",
        "no-obj-calls": "off",
        "no-redeclare": "off",
        "no-setter-return": "off",
        "no-this-before-super": "off",
        "no-unreachable": "off",
        "no-unsafe-negation": "off",
        "no-with": "off"
      }
    }
  ]
});
