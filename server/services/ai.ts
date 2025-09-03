import type { FileRecord } from "./store";

async function callOpenAI(prompt: string, apiKey: string): Promise<string> {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      messages: [
        { role: "system", content: "You are a concise assistant." },
        { role: "user", content: prompt },
      ],
      temperature: 0.2,
      max_tokens: 300,
    }),
  });
  if (!res.ok) throw new Error(`OpenAI error: ${res.status} ${await res.text()}`);
  const data = (await res.json()) as any;
  return data.choices?.[0]?.message?.content?.trim() ?? "";
}

export async function generateSummaryAndTags(input: {
  text?: string;
  filename: string;
  mimetype: string;
}): Promise<{ summary?: string; tags?: string[] }> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return {};
  const base = `Filename: ${input.filename}\nType: ${input.mimetype}`;
  let summary: string | undefined;
  let tags: string[] | undefined;
  if (input.text && input.text.length > 0) {
    summary = await callOpenAI(
      `${base}\nSummarize the following document in 2-3 sentences:\n\n${input.text.slice(0, 4000)}`,
      apiKey,
    );
  } else {
    summary = await callOpenAI(
      `${base}\nProvide a 1-2 sentence description of this file content based on its name and type when content is unavailable.`,
      apiKey,
    );
  }
  const tagStr = await callOpenAI(
    `${base}\nSuggest 3-5 smart tags like single or double-word topics (comma separated). Only return the comma separated tags.`,
    apiKey,
  );
  tags = tagStr
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 6);
  return { summary, tags };
}

export async function describeImageWithVision(imageBase64: string): Promise<string | undefined> {
  const apiKey = process.env.GOOGLE_VISION_API_KEY;
  if (!apiKey) return undefined;
  const body = {
    requests: [
      {
        image: { content: imageBase64 },
        features: [{ type: "LABEL_DETECTION", maxResults: 5 }, { type: "OBJECT_LOCALIZATION", maxResults: 5 }],
      },
    ],
  };
  const res = await fetch(`https://vision.googleapis.com/v1/images:annotate?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) return undefined;
  const data = (await res.json()) as any;
  const labels: string[] = data?.responses?.[0]?.labelAnnotations?.map((l: any) => l.description) ?? [];
  if (labels.length === 0) return undefined;
  return `Image may contain: ${labels.slice(0, 5).join(", ")}`;
}
