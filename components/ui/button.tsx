'use client';

import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';
import { focusRing, primaryFill } from './_shared';

const buttonVariants = cva(
  [
    'inline-flex max-w-full shrink-0 select-none items-center justify-center gap-2 whitespace-normal',
    'rounded-md font-medium',
    'transition-[background-color,color,border-color] duration-fast ease-out',
    focusRing,
    'disabled:pointer-events-none disabled:border-transparent disabled:bg-muted disabled:text-(--foreground-disabled)',
    'data-[disabled]:pointer-events-none data-[disabled]:border-transparent data-[disabled]:bg-muted data-[disabled]:text-(--foreground-disabled)',
    '[&_svg]:pointer-events-none [&_svg]:shrink-0',
  ].join(' '),
  {
    variants: {
      variant: {
        default: primaryFill,
        primary: primaryFill,
        // Warm ink block, for a strong action that is not the terracotta one.
        solid: 'bg-foreground text-background hover:bg-foreground/85',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-muted',
        outline: 'border border-(--line-strong) bg-background text-foreground hover:bg-secondary',
        ghost:
          'bg-transparent text-(--foreground-secondary) hover:bg-secondary hover:text-foreground',
        destructive: 'bg-destructive text-destructive-foreground hover:bg-destructive/90',
        link: 'h-auto rounded-sm px-0 text-(--primary-text) underline-offset-4 hover:underline',
      },
      size: {
        sm: 'min-h-8 px-3 py-1.5 text-sm',
        default: 'min-h-9 px-4 py-2 text-[0.9375rem]',
        lg: 'min-h-11 px-5 py-2.5 text-base',
        icon: 'size-9 px-0',
        'icon-sm': 'size-8 px-0',
        'icon-lg': 'size-11 px-0',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, type = 'button', ...props }, ref) => {
    const classes = cn(buttonVariants({ variant, size, className }));

    return (
      <button ref={ref} type={type} data-slot="button" className={classes} {...props} />
    );
  },
);
Button.displayName = 'Button';

export { Button, buttonVariants };
