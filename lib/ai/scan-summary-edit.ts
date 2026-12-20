import { readFile } from "fs/promises";
import path from "path";
import OpenAI from "openai";
import { normalizeAiScopeItems } from "@/lib/ai/normalize-scope-items";
import { sortByConstructionOrder } from "@/lib/scope/construction-order";
import { SCOPE_CATEGORIES, type AiScopeItem } from "@/types";

const PROMPT_VERSION =
  process.env.SUMMARY_SCAN_PROMPT_VERSION ?? "summary-edit-scan-v1";
const MODEL = process.env.OPENAI_MODEL ?? "gpt-4o";
const MAX_ITEMS = 8;

const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    scope_items: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          category: { type: "string", enum: [...SCOPE_CATEGORIES] },
          text: { type: "string" },
          priority: {
            type: "string",
            enum: ["required", "recommended", "optional"],
          },
          needs_verification: { type: "boolean" },
        },
        required: ["category", "text", "priority", "needs_verification"],
      },
    },
  },
  required: ["scope_items"],
} as const;

function getOpenAIClient() {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("Missing OPENAI_API_KEY");
  return new OpenAI({ apiKey });
}

async function loadSystemPrompt(): Promise<string> {
  const promptPath = path.join(process.cwd(), "prompts", `${PROMPT_VERSION}.md`);
  return readFile(promptPath, "utf8");
}

function normalizeText(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

/**
 * Compares a project summary before and after the homeowner edited it and
 * returns scope items for the work the edit adds that the current list does
 * not cover. Nothing is saved: the homeowner reviews the suggestions first.
 */
export async function scanSummaryEditForScope({
  projectTitle,
  previousSummary,
  updatedSummary,
  currentItems,
}: {
  projectTitle: string;
  previousSummary: string;
  updatedSummary: string;
  currentItems: { category: string; text: string }[];
}): Promise<AiScopeItem[]> {
  const openai = getOpenAIClient();
  const systemPrompt = await loadSystemPrompt();

  const itemLines =
    currentItems.length > 0
      ? currentItems.map((item) => `- [${item.category}] ${item.text}`).join("\n")
      : "(none)";

  const response = await openai.chat.completions.create({
    model: MODEL,
    messages: [
      { role: "system", content: systemPrompt },
      {
        role: "user",
        content: [
          `Project: ${projectTitle}`,
          "",
          "Summary before the edit:",
          previousSummary,
          "",
          "Summary after the edit:",
          updatedSummary,
          "",
          "Current scope items:",
          itemLines,
        ].join("\n"),
      },
    ],
    response_format: {
      type: "json_schema",
      json_schema: {
        name: "summary_edit_scope_scan",
        strict: true,
        schema: responseSchema,
      },
    },
  });

  const content = response.choices[0]?.message?.content;
  if (!content) throw new Error("Could not check your edit for new scope.");

  const parsed = JSON.parse(content) as { scope_items: AiScopeItem[] };
  const existing = new Set(currentItems.map((item) => normalizeText(item.text)));
  const seen = new Set<string>();

  const items = normalizeAiScopeItems(parsed.scope_items).filter((item) => {
    const key = normalizeText(item.text);
    if (!key || existing.has(key) || seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  return sortByConstructionOrder(items).slice(0, MAX_ITEMS);
}
