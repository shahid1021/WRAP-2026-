import React from 'react';
import {
  Code2,
  Globe,
  PlayCircle,
  MessageSquare,
  Sparkles,
  Folder,
  Shield,
  Terminal,
  Wrench,
  Archive,
  Gamepad2,
  AppWindow,
} from 'lucide-react';

interface AppBadgeProps {
  name: string;
  category: string;
  size?: 'sm' | 'md' | 'lg';
}

export const AppBadge: React.FC<AppBadgeProps> = ({ name, category, size = 'md' }) => {
  const lower = name.toLowerCase();
  const dim =
    size === 'lg'
      ? 'w-24 h-24 rounded-3xl'
      : size === 'sm'
      ? 'w-8 h-8 rounded-lg'
      : 'w-11 h-11 rounded-xl';
  const iconSize = size === 'lg' ? 46 : size === 'sm' ? 16 : 21;

  let bg = 'linear-gradient(135deg, #1E293B, #0F172A)';
  let fg = '#ffffff';
  let Icon = AppWindow;

  if (lower.includes('brave') && !lower.includes('youtube')) {
    bg = 'linear-gradient(135deg, #FF5500, #B91C1C)';
    Icon = Globe;
  } else if (lower.includes('youtube')) {
    bg = 'linear-gradient(135deg, #FF0033, #991B1B)';
    Icon = PlayCircle;
  } else if (lower.includes('chatgpt') || lower.includes('claude') || lower.includes('gemini')) {
    bg = 'linear-gradient(135deg, #10A37F, #047857)';
    Icon = Sparkles;
  } else if (lower.includes('visual studio code') || lower.includes('vscode') || lower.includes('antigravity')) {
    bg = 'linear-gradient(135deg, #0078FF, #0047AB)';
    Icon = Code2;
  } else if (lower.includes('whatsapp')) {
    bg = 'linear-gradient(135deg, #25D366, #128C7E)';
    Icon = MessageSquare;
  } else if (lower.includes('chrome') || lower.includes('edge') || lower.includes('firefox')) {
    bg = 'linear-gradient(135deg, #00E5FF, #0078FF)';
    fg = '#08090D';
    Icon = Globe;
  } else if (lower.includes('security')) {
    bg = 'linear-gradient(135deg, #0EA5E9, #1D4ED8)';
    Icon = Shield;
  } else if (lower.includes('explorer')) {
    bg = 'linear-gradient(135deg, #F59E0B, #B45309)';
    fg = '#08090D';
    Icon = Folder;
  } else if (lower.includes('7-zip') || lower.includes('winrar')) {
    bg = 'linear-gradient(135deg, #64748B, #334155)';
    Icon = Archive;
  } else if (lower.includes('terminal') || lower.includes('powershell') || lower.includes('cmd')) {
    bg = 'linear-gradient(135deg, #334155, #0F172A)';
    fg = '#00E5FF';
    Icon = Terminal;
  } else if (category === 'Gaming') {
    bg = 'linear-gradient(135deg, #8B5CF6, #4C1D95)';
    Icon = Gamepad2;
  } else if (category === 'Utilities') {
    bg = 'linear-gradient(135deg, #475569, #1E293B)';
    Icon = Wrench;
  }

  return (
    <div
      className={`${dim} flex items-center justify-center shrink-0 shadow-lg border border-white/15`}
      style={{ background: bg, color: fg }}
    >
      <Icon size={iconSize} strokeWidth={2} />
    </div>
  );
};
