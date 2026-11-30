"use client";
// ADDED: page.tsx imports useGenUiInterruptSuggestions from ./suggestions, which the page never shows.

import { useConfigureSuggestions } from "@copilotkit/react-core/v2";

export function useGenUiInterruptSuggestions() {
  useConfigureSuggestions({
    suggestions: [
      { title: "Book a call", message: "Book an intro call with the sales team to discuss pricing." },
      { title: "Schedule a 1:1", message: "Schedule a 1:1 with Alice next week to review Q2 goals." },
    ],
    available: "always",
  });
}
