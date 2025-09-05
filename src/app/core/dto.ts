export interface AuthenticationDto {
  username: string;
  password: string;
}

export interface UserDto {
    name: string;
    shippingData: ShippingDataDto;
}

export interface ShippingDataDto {
  postalCode: string;
  city: string;
  street: string;
  houseNumber: string;
  additionalInfo: string;
}

export interface CategoryDto {
  name: string;
  description: string;
}

export interface ProductDto {
  name: string;
  description: string;
  price: number;
  imageUrl: string | null;
  categoryId: number | null;
  available: boolean;
  specifications: Record<string,string>;
}

export interface OrderItemDto {
  productId: number;
  quantity: number;
}

export interface OrderDto {
  items: OrderItemDto[];
  shippingDataId: number | undefined;
  shippingData: ShippingDataDto | undefined;
}