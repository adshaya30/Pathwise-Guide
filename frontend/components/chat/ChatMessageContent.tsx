'use client';

import { useId, useState, type ReactNode } from 'react';
import { cleanAdvisorReply } from '@/utils/cleanAdvisorReply';
import { useTranslation } from 'react-i18next';

interface ChatMessageContentProps {
  content: string;
  className?: string;
}

// Only split at a complete block. Never clip a score, condition or inline citation.
function splitReply(content: string) {
  const lines = content.trim().split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const marker = lines.indexOf('---');
  if (marker > 0 && marker < lines.length - 1) {
    return [lines.slice(0, marker), lines.slice(marker + 1)];
  }
  // Older conversations and models that skip the optional separator.
  if (lines.length > 6 && content.length > 550) {
    const boundary = lines.findIndex((line, i) => i >= 4 && /^(?:#{1,6}|[-*•]|\d+\.)\s+/.test(line));
    if (boundary > 0) return [lines.slice(0, boundary), lines.slice(boundary)];
  }
  return [lines, []];
}

export function ChatMessageContent({ content, className = '' }: ChatMessageContentProps) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const detailsId = useId();
  if (!content) return null;
  const [summary, details] = splitReply(cleanAdvisorReply(content));

  return (
    <div className={`space-y-2 text-sm leading-relaxed wrap-anywhere ${className}`}>
      <ReplyBlocks lines={summary} />
      {details.length > 0 && (
        <>
          <div id={detailsId} hidden={!expanded} className="space-y-2">
            <ReplyBlocks lines={details} />
          </div>
          <button
            type="button"
            className="rounded py-1 font-semibold text-(--pine) underline underline-offset-4"
            aria-controls={detailsId}
            aria-expanded={expanded}
            onClick={() => setExpanded(value => !value)}
          >
            {expanded ? t('advisorReply.less', 'Show less') : t('advisorReply.more', 'Show more')}
          </button>
        </>
      )}
    </div>
  );
}

function ReplyBlocks({ lines }: { lines: string[] }) {
  const blocks: ReactNode[] = [];
  const bullet = /^[-*•·]\s+/;
  for (let i = 0; i < lines.length;) {
    const line = lines[i];
    if (bullet.test(line)) {
      const start = i;
      while (i < lines.length && bullet.test(lines[i])) i++;
      blocks.push(
        <ul key={start} className="list-disc space-y-1 pl-5 marker:text-(--pine)">
          {lines.slice(start, i).map((item, n) => (
            <li key={n}>{renderInline(item.replace(bullet, ''))}</li>
          ))}
        </ul>
      );
    } else {
      const heading = /^#{1,6}\s+/;
      blocks.push(
        <p key={i} className={heading.test(line) ? 'font-bold text-(--pine)' : undefined}>
          {renderInline(line.replace(heading, ''))}
        </p>
      );
      i++;
    }
  }
  return <>{blocks}</>;
}

function renderInline(text: string): ReactNode {
  const nodes: ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|\*[^*\n]+\*)/g;
  let last = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > last) {
      nodes.push(text.slice(last, match.index));
    }
    const token = match[0];
    const inner = token.startsWith('**') ? token.slice(2, -2) : token.slice(1, -1);
    nodes.push(
      <strong key={nodes.length} className="font-bold text-(--ink)">
        {renderInline(inner)}
      </strong>,
    );
    last = regex.lastIndex;
  }

  if (last < text.length) {
    nodes.push(text.slice(last));
  }

  return <>{nodes}</>;
}