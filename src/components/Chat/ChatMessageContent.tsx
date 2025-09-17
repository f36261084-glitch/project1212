import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { motion } from 'framer-motion';
import { AiChart } from '../../types/argo';
import { AiChartRenderer } from './AiChartRenderer';

interface ChatMessageContentProps {
  content: string;
}

const chartJsonRegex = /```json-chart\s*([\s\S]*?)\s*```/;

export const ChatMessageContent: React.FC<ChatMessageContentProps> = ({ content }) => {
  const match = content.match(chartJsonRegex);
  let chart: AiChart | null = null;
  let textContent = content;

  if (match && match[1]) {
    try {
      chart = JSON.parse(match[1]);
      // Remove the chart JSON block from the content that will be rendered as markdown
      textContent = content.replace(chartJsonRegex, '').trim();
    } catch (error) {
      console.error("Failed to parse chart JSON:", error);
      // If parsing fails, render the original content as is
      chart = null;
      textContent = content;
    }
  }

  return (
    <div>
      <ReactMarkdown remarkPlugins={[remarkGfm]}>
        {textContent}
      </ReactMarkdown>
      {chart && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          transition={{ duration: 0.5, ease: 'easeInOut' }}
          className="mt-4 -mr-1"
        >
          <AiChartRenderer chart={chart} />
        </motion.div>
      )}
    </div>
  );
};
