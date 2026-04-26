const nextJest = require("next/jest.js");

const createJestConfig = nextJest({
  dir: "./",
});

module.exports = createJestConfig({
  coverageProvider: "v8",
  testEnvironment: "jsdom",
  setupFilesAfterEnv: ["<rootDir>/jest.setup.ts"],
});
