export type Category = {
  id: string;
  name: string;
  slug: string;
};

export type Product = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  compare_at_price: number | null;
  category_id: string | null;
  image_url: string | null;
  gallery: string[] | null;
  sizes: string[] | null;
  colors: string[] | null;
  in_stock: boolean;
  is_new: boolean;
  is_bestseller: boolean;
  rating: number;
  created_at: string;
};

export type Review = {
  id: string;
  product_id: string | null;
  author: string;
  content: string;
  rating: number;
  created_at: string;
};

export type CartItem = {
  product: Product;
  size: string;
  color: string;
  quantity: number;
};

export type OrderInput = {
  order_number: string;
  customer_name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  payment_method: string;
  subtotal: number;
  shipping: number;
  total: number;
  status: string;
};

export type OrderItemInput = {
  order_id: string;
  product_id: string | null;
  product_name: string;
  size: string;
  color: string;
  quantity: number;
  price: number;
};
