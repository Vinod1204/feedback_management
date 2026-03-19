declare module "react" {
  export as namespace React;

  export type ReactNode = any;

  export interface HTMLAttributes<T = any> {
    [key: string]: any;
  }

  export interface InputHTMLAttributes<T = any> extends HTMLAttributes<T> {
    onChange?: (event: any) => void;
  }

  export interface TextareaHTMLAttributes<T = any> extends HTMLAttributes<T> {
    onChange?: (event: any) => void;
  }

  export interface ButtonHTMLAttributes<T = any> extends HTMLAttributes<T> {
    onClick?: (event: any) => void;
  }

  export interface FormEvent<T = any> {
    preventDefault(): void;
    currentTarget: T;
  }

  export function useState<S>(
    initialState: S | (() => S)
  ): [S, (value: S | ((prevState: S) => S)) => void];
  export function useEffect(effect: () => void | (() => void), deps?: any[]): void;
  export function useMemo<T>(factory: () => T, deps: any[]): T;

  const React: any;
  export default React;
}

declare module "react/jsx-runtime" {
  export const jsx: any;
  export const jsxs: any;
  export const Fragment: any;
}

declare module "framer-motion" {
  export const motion: any;
}

declare module "recharts" {
  export const Bar: any;
  export const BarChart: any;
  export const CartesianGrid: any;
  export const Cell: any;
  export const Pie: any;
  export const PieChart: any;
  export const ResponsiveContainer: any;
  export const Tooltip: any;
  export const XAxis: any;
  export const YAxis: any;
}

declare module "next";
declare module "next/image";
declare module "next/link";

declare module "clsx" {
  export type ClassValue = any;
  export function clsx(...inputs: any[]): string;
}

declare module "tailwind-merge" {
  export function twMerge(...classLists: any[]): string;
}

declare namespace JSX {
  interface IntrinsicElements {
    [elemName: string]: any;
  }
}
