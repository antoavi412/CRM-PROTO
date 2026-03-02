// dbService.ts
export type Customer = {
  id: number;
  name: string;
  phone: string;
  email: string;
  total_value: number;
  purchase_count: number;
  avg_order_value: number;
  days_since_last_purchase: number;
};

// Replace with your real DB queries
export async function getAllCustomers(): Promise<Customer[]> {
  return [
    { id: 1, name: "Alice", phone: "+911234567890", email: "alice@mail.com", total_value: 5000, purchase_count: 10, avg_order_value: 500, days_since_last_purchase: 5 },
    { id: 2, name: "Bob", phone: "+919876543210", email: "bob@mail.com", total_value: 3000, purchase_count: 8, avg_order_value: 375, days_since_last_purchase: 10 },
    // Add more sample customers or fetch from your database
  ];
}