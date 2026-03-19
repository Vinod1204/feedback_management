export const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:4000/api";

export type AppUser = {
  _id: string;
  name: string;
  email: string;
  role: "staff" | "secretariat" | "case_manager" | "admin";
  department?: string;
};

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  token?: string,
  isFormData = false
): Promise<T> {
  const headers: HeadersInit = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(options.headers || {})
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.message || "Request failed");
  }

  return data as T;
}
