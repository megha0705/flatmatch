import { clsx } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      rounded: [{ rounded: ['control', 'inset', 'card', 'modal', 'chip'] }],
      shadow: [{ shadow: ['elevation', 'elevation-hover', 'modal'] }],
    },
  },
});

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}
