export async function askClaude(prompt: string): Promise<string | null> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return null;
  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": key,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-5-5",
        max_tokens: 400,
        messages: [{ role: "user", content: prompt }],
      }),
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) return null;
    const json = await response.json();
    if (json.usage) console.info("dispatch.tokens", json.usage.input_tokens, json.usage.output_tokens);
    return json.content?.find((block: { type: string }) => block.type === "text")?.text?.trim() || null;
  } catch {
    return null;
  }
}
