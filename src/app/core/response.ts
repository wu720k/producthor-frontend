import { Category, Order, Product, User } from "./model";

export interface BaseResponse {
  code: string;
  message: string;
}

export interface LoginResponse {
  token: string | null;
  username: string | null;
  isAdmin: boolean;
  baseResponse: BaseResponse;
}

export interface UserResponse {
  user: User | null;
  baseResponse: BaseResponse;
}

export interface ProductsResponse {
  products: Product[];
  baseResponse: BaseResponse;
}

export interface CategoriesResponse {
  categories: Category[];
  baseResponse: BaseResponse;
}

export interface ProductResponse {
  product: Product | null;
  baseResponse: BaseResponse;
}

export interface OrderResponse {
  order: Order;
  baseResponse: BaseResponse;
}