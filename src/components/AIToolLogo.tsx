'use client';

import React from 'react';
import { AIToolType } from '@/lib/types';
import { Bot } from 'lucide-react';

interface AIToolLogoProps {
  tool: AIToolType;
  className?: string;
}

export default function AIToolLogo({ tool, className = 'size-10' }: AIToolLogoProps) {
  const getToolConfig = () => {
    switch (tool) {
      case 'ChatGPT':
        return { src: '/logos/chatgpt.svg', alt: 'OpenAI ChatGPT 로고' };
      case 'Claude':
        return { src: '/logos/claude.svg', alt: 'Anthropic Claude 로고' };
      case 'Gemini':
        return { src: '/logos/gemini.svg', alt: 'Google Gemini 로고' };
      case 'Perplexity':
        return { src: '/logos/perplexity.svg', alt: 'Perplexity 로고' };
      default:
        return null;
    }
  };

  const config = getToolConfig();

  if (config) {
    return (
      <div
        className={`${className} flex shrink-0 items-center justify-center rounded-[10px] border border-line bg-paper p-2`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={config.src}
          alt={config.alt}
          className="pointer-events-none size-full select-none object-contain"
          loading="lazy"
        />
      </div>
    );
  }

  return (
    <div
      className={`${className} flex shrink-0 items-center justify-center rounded-[10px] border border-line bg-[#f4f4f4] text-muted`}
    >
      <Bot className="size-5" aria-hidden="true" />
    </div>
  );
}
