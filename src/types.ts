export type Category = 'Electronics' | 'Furniture' | 'Office' | 'Food' | 'Other';

export interface Product {
  id: string;
  name: string;
  sku: string;
  category: Category;
  quantity: number;
  minStock: number;
  price: number;
  supplier: string;
  lastUpdated: string;
}

export interface Transaction {
  id: string;
  productId: string;
  productName: string;
  type: 'IN' | 'OUT';
  quantity: number;
  date: string;
  note?: string;
  user: string;
}

export interface Supplier {
  id: string;
  name: string;
  contact: string;
  email: string;
  phone: string;
}
