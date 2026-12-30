export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  errors?: Record<string, string>;
}

export interface Page<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export interface Summary {
  categories: { mainCategories: number; subCategories: number };
  plants: { total: number; lowStock: number };
  sales: { total: number; revenue: number };
  users: { total: number; active: number; inactive: number };
}

export interface Category {
  id: number;
  name: string;
  parentId: number | null;
  parentName: string | null;
}

export interface Plant {
  id: number;
  name: string;
  categoryId: number;
  categoryName: string;
  price: number;
  quantity: number;
  lowStock: boolean;
}

export interface Sale {
  id: number;
  plantId: number;
  plantName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  customer?: string;
  customerType?: "ADMIN" | "CLIENT";
}

export interface User {
  id: number;
  username: string;
  fullName: string;
  email: string;
  role: "ADMIN" | "CLIENT";
  status: "ACTIVE" | "INACTIVE";
  registeredAt: string;
}

export interface LoginData {
  token: string;
  tokenType: string;
  expiresAt: string;
  user: User;
}
