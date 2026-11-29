/** Collect text chunks while allowing provider failures to propagate to the controller. */
export async function collectAiText(chunks: AsyncIterable<{ text?: string }>): Promise<string> {
  let text = ''
  for await (const chunk of chunks) {
    if (chunk.text) text += chunk.text
  }
  return text.trim()
}
