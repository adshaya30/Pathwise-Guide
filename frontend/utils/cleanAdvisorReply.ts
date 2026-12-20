// Clean the complete reply on each render, including history and partially streamed text.
// Preserve the standalone --- details marker, Markdown emphasis and ordinary operators.
const decoration = /[═─━╌╍┄┅┈┉≡≣＝]{3,}|[=_—–-]{5,}/gu;

export function cleanAdvisorReply(content: string): string {
  return content.replace(decoration, (run: string, offset: number) => {
    const left = content[offset - 1];
    const right = content[offset + run.length];
    // Keep words apart without inserting whitespace next to parentheses or punctuation.
    return left && right && !/[\s([{]/u.test(left) && !/[\s)\]},.!?;:]/u.test(right) ? ' ' : '';
  });
}
