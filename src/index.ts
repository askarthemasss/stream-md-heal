import { createDefaultHealers } from './healers/registry.js';
import type { MarkdownHealer } from './healers/types.js';

export interface StreamHealer {
  push(chunk: string): string;
  current(): string;
  raw(): string;
  reset(): void;
}

export function healMarkdown(input: string, healers: readonly MarkdownHealer[] = createDefaultHealers()): string {
  if (!input) return '';
  let output = input;
  for (const healer of healers) output = healer.heal(output);
  return output;
}

export function createStreamHealer(healers: readonly MarkdownHealer[] = createDefaultHealers()): StreamHealer {
  let buffer = '';
  return {
    push(chunk: string): string {
      buffer += chunk;
      return healMarkdown(buffer, healers);
    },
    current(): string {
      return healMarkdown(buffer, healers);
    },
    raw(): string {
      return buffer;
    },
    reset(): void {
      buffer = '';
    },
  };
}

/**
 * Converts text chunks into cumulative healed Markdown previews.
 * Replace the previous preview with each output instead of appending it.
 */
export function createMarkdownHealStream(healers: readonly MarkdownHealer[] = createDefaultHealers()): TransformStream<string, string> {
  const stream = createStreamHealer(healers);
  return new TransformStream<string, string>({
    transform(chunk, controller) {
      controller.enqueue(stream.push(chunk));
    },
  });
}

export {
  codeFenceHealer, createDefaultHealers, emphasisHealer, inlineCodeHealer, linksImagesHealer, mathBlockHealer, tablesHealer,
} from './healers/registry.js';
export type { MarkdownHealer } from './healers/types.js';
