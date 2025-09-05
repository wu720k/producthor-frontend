
export interface User {
    id: number;
    username: string;
    name: string;
    shippingData: ShippingData;
    orderHistory: Order[];
}

export interface ShippingData {
    id: number;
    postalCode: string;
    city: string;
    street: string;
    houseNumber: string;
    additionalInfo: string;
}

export interface Order {
    id: number;
    items: OrderItem[];
    username: string;
    totalGross: number;
    shippingData: ShippingData;
    createdAt: string;     
}

export interface OrderItem {
    id: number;
    product: Product;
    quantity: number;
    unitPriceAtPurchase: number;
}

export interface Product {
    id: number;
    name: string;
    description: string;
    price: number;
    imageUrl: string;
    specifications: Record<string, string>;
    available?: boolean;
    categoryId?: number | null;
}

export interface Category {
  id: number;
  name: string;
  description: string;
}

export interface CartItem { productId: number; quantity: number; }
export interface Cart { items: CartItem[]; }